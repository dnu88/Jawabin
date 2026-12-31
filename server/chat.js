import { HttpError } from './http.js'
import { db, check } from './db.js'
import { chatHistory, writeReply } from './aireply.js'
import { matchRule } from './autoreply.js'
import { followsAccount, participantUsername, sendMessage } from './instagram.js'
import { linkAddress, trackedUrl } from './links.js'
import { sentByUs } from './sent.js'
import { enqueue } from './queue.js'
import { limitReached, logAction } from './automationlog.js'
import { knows, noteDmChoice, readAnswer, saveDetails, stoppedDms } from './contacts.js'
import { renderTemplate } from './template.js'

export const WINDOW_MS = 24 * 60 * 60 * 1000
// Meta: "Message text must be UTF-8 and be a 1000 bytes or less" — bytes, not characters.
export const MAX_TEXT_BYTES = 1000

export function textBytes(text) {
  return Buffer.byteLength(String(text || ''), 'utf8')
}

const ROLE = 'You answer direct messages sent to a business account on Instagram. Write one short, friendly reply in the same language as the message.'

// How long automatic answers stay away from a chat the owner is handling.
const TAKEOVER_MS = 60 * 60 * 1000
export const isPaused = (chat, now = Date.now()) => new Date(chat?.paused_until || 0).getTime() > now
export async function takeOver(chatId, now = Date.now()) {
  const until = new Date(now + TAKEOVER_MS).toISOString()
  await bumpChat(chatId, { paused_until: until })
  return until
}

// Meta closes the reply window 24 hours after the person's last message, so a
// manual or automatic answer outside it would be rejected by the API anyway.
export function windowOpen(chat, now = Date.now()) {
  if (!chat?.last_inbound_at) return false
  return now - new Date(chat.last_inbound_at).getTime() < WINDOW_MS
}

async function insertMessage(row) {
  const { data, error } = await db().from('messages').insert(row).select().single()
  if (error) {
    // Instagram retries deliveries; the same message id may arrive twice.
    if (error.code == '23505') return null
    throw new HttpError(500, error.message)
  }
  return data
}

async function bumpChat(chatId, values) {
  check(await db().from('chats').update(values).eq('id', chatId))
}

// Fills in the sender's username once. Purely cosmetic, so a failed lookup is
// logged and the conversation keeps showing the id until the next try.
export async function nameChat(account, chat) {
  if (chat.participant_username) return chat
  try {
    const username = await participantUsername(account, chat.participant_id || chat.platform_chat_id)
    if (!username) return chat
    await bumpChat(chat.id, { participant_username: username })
    return { ...chat, participant_username: username }
  } catch (error) {
    console.warn('participant lookup failed', error.message)
    return chat
  }
}

// The conversation row for a person, with the 24-hour window counted from `at`.
async function openChat(account, sender, at, text) {
  return check(
    await db()
      .from('chats')
      .upsert(
        {
          user_id: account.user_id, account_id: account.id, platform: 'instagram', platform_chat_id: sender,
          participant_id: sender, last_inbound_at: at, last_message_at: at, last_message_text: text,
        },
        { onConflict: 'account_id,platform_chat_id' },
      )
      .select()
      .single(),
  )
}

// Only a clear "no" holds the link back. When Meta cannot tell, a follower must
// not be locked out of what they were promised.
async function mayReceive(account, personId) {
  try {
    return (await followsAccount(account, personId)) !== false
  } catch (error) {
    console.warn('follow status unreadable', error.message)
    return true
  }
}

// Someone tapped the button of a rule's first DM: the tap counts as their
// answer, so the link may be sent now. Same storage rules as receiveMessage.
export async function receivePostback(account, value) {
  const sender = String(value?.sender?.id || '')
  const [, kind, targetId] = /^(rule|starter):([0-9a-f-]{36})$/.exec(value?.postback?.payload || '') || []
  if (!sender || !targetId || !value.postback.mid || sender == String(account.platform_user_id)) return { ignored: true }
  const at = value.timestamp ? new Date(Number(value.timestamp)).toISOString() : new Date().toISOString()
  const title = String(value.postback.title || '')
  let chat = await openChat(account, sender, at, title)
  const stored = await insertMessage({ user_id: account.user_id, chat_id: chat.id, direction: 'in', text: title, platform_message_id: String(value.postback.mid) })
  if (!stored) return { chat, duplicate: true }
  try {
    if (kind == 'starter') return { chat, replied: await answerStarter(account, chat, targetId, title) }
    const rule = check(await db().from('rules').select('*').eq('user_id', account.user_id).eq('id', targetId).maybeSingle())
    if (!rule?.is_active || !rule.link_url) return { chat, replied: false }
    chat = await nameChat(account, chat)
    const name = chat.participant_username ? `@${chat.participant_username}` : ''
    const base = { channel: 'chat', incoming: title, repliedBy: 'rule', step: true }
    if (rule.require_follow && !(await mayReceive(account, sender))) {
      // The same button again: after following, one more tap sends the link.
      const replied = await deliver(account, chat, rule, {
        ...base, button: { type: 'postback', title: rule.button_text, payload: `rule:${rule.id}` }, compose: async () => renderTemplate(rule.follow_text, { name }),
      })
      return { chat, replied, needsFollow: true }
    }
    const replied = rule.ask_for && !(await knows(account, sender, rule.ask_for)) ? await ask(account, chat, rule, base) : await sendLink(account, chat, rule, base)
    return { chat, replied }
  } catch (error) {
    console.error('button reply failed', error.message)
    return { chat, replied: false }
  }
}

// Someone tapped a question in an empty chat. One that no longer exists stays unanswered, so it shows up on Home.
async function answerStarter(account, chat, id, incoming) {
  const starter = check(await db().from('conversation_starters').select('*').eq('user_id', account.user_id).eq('account_id', account.id).eq('id', id).maybeSingle())
  if (!starter || isPaused(chat)) return false
  const person = await nameChat(account, chat)
  return deliver(account, person, { id: null, name: starter.question }, {
    channel: 'chat', incoming, repliedBy: 'rule', compose: async () => renderTemplate(starter.answer, { name: nameOf(person) }),
  })
}

const nameOf = (chat) => (chat.participant_username ? `@${chat.participant_username}` : '')
const MINUTE = 60 * 1000
const ASK_TRIES = 3

async function sendLink(account, chat, rule, base) {
  const url = await trackedUrl(account, rule, chat.participant_id)
  const replied = await deliver(account, chat, rule, {
    ...base, link: rule.link_url, button: { type: 'web_url', title: rule.link_title, url }, compose: async () => renderTemplate(rule.link_text, { name: nameOf(chat) }),
  })
  // Without a link of its own nobody can tell whether it was opened.
  if (replied && rule.remind_minutes && url != rule.link_url) await enqueue(account, rule, { chat_id: chat.id, link_id: url.split('/').pop() }, rule.remind_minutes * 60)
  return replied
}

async function ask(account, chat, rule, base) {
  const replied = await deliver(account, chat, rule, { ...base, compose: async () => renderTemplate(rule.ask_text, { name: nameOf(chat) }) })
  if (replied) await bumpChat(chat.id, { ask_rule_id: rule.id, ask_until: new Date(Date.now() + 60 * MINUTE).toISOString(), ask_tries: 0 })
  return replied
}

// Handles the message after a question. After three unusable answers the link
// goes out anyway, so nobody gets stuck. Returns false when nothing was asked.
async function takeAnswer(account, chat, text) {
  if (!chat.ask_rule_id || !(new Date(chat.ask_until) > new Date()) || isPaused(chat)) return false
  const rule = check(await db().from('rules').select('*').eq('user_id', account.user_id).eq('id', chat.ask_rule_id).maybeSingle())
  if (!rule?.is_active || !rule.ask_for || !rule.link_url) return false
  const answer = readAnswer(rule.ask_for, text)
  const tries = (chat.ask_tries || 0) + 1
  const finished = answer || tries >= ASK_TRIES
  // Two messages can arrive together; only the one that moves the count may answer.
  const won = check(await db().from('chats').update(finished ? { ask_rule_id: null, ask_tries: 0 } : { ask_tries: tries }).eq('id', chat.id).eq('ask_rule_id', rule.id).eq('ask_tries', chat.ask_tries || 0).select('id'))
  if (!won.length) return true
  // The answer also stays in the conversation, so a failed save must not cost the link.
  if (answer) await saveDetails(account, chat.participant_id, { [rule.ask_for]: answer }).catch((error) => console.error('contact not saved', error.message))
  const base = { channel: 'chat', incoming: text, repliedBy: 'rule', step: true }
  if (finished) await sendLink(account, chat, rule, base)
  else await deliver(account, chat, rule, { ...base, compose: async () => renderTemplate(rule.ask_retry || rule.ask_text, { name: nameOf(chat) }) })
  return true
}

// One nudge for a link that was not opened. Skipped once the person got a newer
// link, because that one has its own reminder.
export async function remind(account, chat, rule, linkId) {
  if (!rule.remind_minutes || isPaused(chat)) return false
  const [newest] = check(await db().from('tracked_links').select('id, clicks').eq('rule_id', rule.id).eq('person_id', chat.participant_id).order('created_at', { ascending: false }).limit(1))
  if (newest?.id != linkId || newest.clicks) return false
  return deliver(account, chat, rule, {
    channel: 'chat', incoming: '', repliedBy: 'rule', step: true, link: rule.link_url, button: { type: 'web_url', title: rule.link_title, url: linkAddress(linkId) },
    compose: async () => renderTemplate(rule.remind_text, { name: nameOf(chat) }),
  })
}

// A DM this account sent. Ours is already stored; anything else was typed by the
// owner in Instagram, so it joins the thread and the bot steps back for a while.
async function receiveEcho(account, value, mid, text) {
  const person = String(value.recipient?.id || '')
  if (!person || person == String(account.platform_user_id)) return { ignored: true }
  if (value.message.is_deleted) {
    check(await db().from('messages').delete().eq('user_id', account.user_id).eq('platform_message_id', mid))
    return { deleted: true }
  }
  if (await sentByUs(mid)) return { ignored: true }
  const at = value.timestamp ? new Date(Number(value.timestamp)).toISOString() : new Date().toISOString()
  const chat = check(
    await db().from('chats').upsert(
      { user_id: account.user_id, account_id: account.id, platform: 'instagram', platform_chat_id: person, participant_id: person, last_message_at: at, last_message_text: text, unread: 0 },
      { onConflict: 'account_id,platform_chat_id' },
    ).select().single(),
  )
  const stored = await insertMessage({ user_id: account.user_id, chat_id: chat.id, direction: 'out', text, platform_message_id: mid, replied_by: 'manual', created_at: at })
  if (!stored) return { chat, duplicate: true }
  await takeOver(chat.id)
  return { chat, takenOver: true }
}

// Stores an inbound DM and lets the chat rules answer it. Storage errors are
// thrown so the webhook answers 500 and Meta retries; anything after the
// message is stored is only logged, so a retry can never send a second reply.
// The returned object is only used by tests.
export async function receiveMessage(account, value) {
  const message = value?.message || {}
  const sender = String(value?.sender?.id || '')
  const mid = String(message.mid || '')
  const text = String(message.text || '').trim()
  // Handoff notices carry no mid/text, and our own sends come back as echoes.
  if (!sender || !mid) return { ignored: true }
  if (message.is_self) return { ignored: true }
  if (message.is_echo) return receiveEcho(account, value, mid, text)
  if (sender == String(account.platform_user_id)) return { ignored: true }
  if (message.is_deleted) {
    // Meta sends a tombstone when the person deletes; drop what we stored.
    check(await db().from('messages').delete().eq('user_id', account.user_id).eq('platform_message_id', mid))
    return { deleted: true }
  }
  // Attachments-only messages arrive without text; store them so the thread is
  // complete, but never hand an empty string to the rule engine.
  if (message.is_unsupported && !text) return { ignored: true }
  const at = value.timestamp ? new Date(Number(value.timestamp)).toISOString() : new Date().toISOString()

  // Before storing: if this fails, Meta delivers the message again.
  await noteDmChoice(account, sender, text)
  const chat = await openChat(account, sender, at, text)
  const stored = await insertMessage({
    user_id: account.user_id,
    chat_id: chat.id,
    direction: 'in',
    text,
    platform_message_id: mid,
  })
  if (!stored) return { chat, duplicate: true }
  try {
    // Read-modify-write on purpose: one writer per chat in practice, and a counter
    // is enough for the badge. A wrong count is cosmetic, a lost message is not.
    await bumpChat(chat.id, { unread: (chat.unread || 0) + 1 })
    // A mention of the account in someone's story arrives as a DM without text.
    const mention = (message.attachments || []).some((item) => item.type == 'story_mention')
    const replied = text && (await takeAnswer(account, chat, text)) ? true : text || mention ? await autoReplyChat(account, chat, { text, mid, mention, story: Boolean(message.reply_to?.story) }) : false
    return { chat: await nameChat(account, chat), replied } // after the reply, so it is never delayed
  } catch (error) {
    console.error('message reply failed', error.message)
    return { chat, replied: false }
  }
}

async function autoReplyChat(account, chat, message) {
  if (isPaused(chat)) return false
  const rules = check(await db().from('rules').select('*').eq('user_id', account.user_id).order('created_at'))
  const target = { text: message.text, account_id: account.id }
  // A reply to a story is a DM too, so DM rules answer it when no story rule does.
  const storyRule = message.story ? matchRule(rules, target, 'story') : undefined
  const rule = message.mention ? matchRule(rules, target, 'mention') : storyRule || matchRule(rules, target, 'chat')
  if (!rule) return false
  if (rule.delay_seconds) {
    await enqueue(account, rule, { chat_id: chat.id, incoming: message.text, story: Boolean(storyRule) })
    return false
  }
  return runChatRule(account, chat, rule, { text: message.text, story: Boolean(storyRule) })
}

export async function runChatRule(account, chat, rule, message) {
  if (isPaused(chat) || (await limitReached(rule, chat.participant_id))) return false
  // The name costs an extra Graph call, so only look it up first when it is used.
  if (rule.type != 'ai' && rule.reply.includes('{name}')) chat = await nameChat(account, chat)
  const name = chat.participant_username ? `@${chat.participant_username}` : ''
  return deliver(account, chat, rule, {
    channel: rule.channel == 'mention' ? 'mention' : message.story ? 'story' : 'chat', incoming: message.text, repliedBy: rule.type == 'ai' ? 'ai' : 'rule',
    compose: async () => {
      if (rule.type != 'ai') return renderTemplate(rule.reply, { name })
      return writeReply(account, rule, { role: ROLE, type: 'chat', text: message.text || '(The customer mentioned the business in their Instagram story.)', history: await chatHistory(chat.id, message.text) })
    },
  })
}

// Sends one automatic DM and records it in the report and the conversation.
async function deliver(account, chat, rule, { channel, incoming, repliedBy, button, link, step = false, compose }) {
  if (await stoppedDms(account, chat.participant_id)) return false
  const entry = { channel, action: 'dm', step, person_id: chat.participant_id, person_name: chat.participant_username || '', incoming }
  const row = { user_id: account.user_id, chat_id: chat.id, direction: 'out', replied_by: repliedBy }
  let shown = ''
  try {
    const reply = await compose()
    if (!reply) throw new Error('reply is empty')
    shown = button ? `${reply}\n${link || `[${button.title}]`}` : reply
    await (button ? sendMessage(account, chat.participant_id, reply, button) : sendMessage(account, chat.participant_id, reply))
  } catch (error) {
    // Keep the failure visible in the thread instead of only in the logs.
    const reason = String(error.message || error).slice(0, 500)
    await logAction(account, rule, { ...entry, outgoing: shown, error: reason })
    await insertMessage({ ...row, text: shown, error: reason })
    return false
  }
  await logAction(account, rule, { ...entry, outgoing: shown })
  await insertMessage({ ...row, text: shown })
  await bumpChat(chat.id, { last_message_at: new Date().toISOString(), last_message_text: shown })
  return true
}

import { HttpError } from './http.js'
import { db, check } from './db.js'
import { generate, loadSettings, logUsage } from './ai.js'
import { matchRule } from './autoreply.js'
import { followsAccount, participantUsername, sendMessage } from './instagram.js'
import { trackedUrl } from './links.js'
import { enqueue } from './queue.js'
import { answeredToday, logAction } from './automationlog.js'
import { renderTemplate } from './template.js'

export const WINDOW_MS = 24 * 60 * 60 * 1000
// Meta: "Message text must be UTF-8 and be a 1000 bytes or less" — bytes, not characters.
export const MAX_TEXT_BYTES = 1000

export function textBytes(text) {
  return Buffer.byteLength(String(text || ''), 'utf8')
}

const SYSTEM = [
  'You answer direct messages sent to a business account on Instagram.',
  'Write one short, friendly reply in the same language as the message.',
  'Follow the owner instructions. Never invent prices, stock or policies that the instructions do not give.',
  'Return only the reply text.',
].join(' ')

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
  const ruleId = /^rule:([0-9a-f-]{36})$/.exec(value?.postback?.payload || '')?.[1]
  if (!sender || !ruleId || !value.postback.mid || sender == String(account.platform_user_id)) return { ignored: true }
  const at = value.timestamp ? new Date(Number(value.timestamp)).toISOString() : new Date().toISOString()
  const title = String(value.postback.title || '')
  let chat = await openChat(account, sender, at, title)
  const stored = await insertMessage({ user_id: account.user_id, chat_id: chat.id, direction: 'in', text: title, platform_message_id: String(value.postback.mid) })
  if (!stored) return { chat, duplicate: true }
  try {
    const rule = check(await db().from('rules').select('*').eq('user_id', account.user_id).eq('id', ruleId).maybeSingle())
    if (!rule?.is_active || !rule.link_url) return { chat, replied: false }
    chat = await nameChat(account, chat)
    const name = chat.participant_username ? `@${chat.participant_username}` : ''
    const base = { channel: 'chat', incoming: title, repliedBy: 'rule' }
    if (rule.require_follow && !(await mayReceive(account, sender))) {
      // The same button again: after following, one more tap sends the link.
      const replied = await deliver(account, chat, rule, {
        ...base, button: { type: 'postback', title: rule.button_text, payload: `rule:${rule.id}` }, compose: async () => renderTemplate(rule.follow_text, { name }),
      })
      return { chat, replied, needsFollow: true }
    }
    const replied = await deliver(account, chat, rule, {
      ...base, link: rule.link_url, button: { type: 'web_url', title: rule.link_title, url: await trackedUrl(account, rule, sender) },
      compose: async () => renderTemplate(rule.link_text, { name }),
    })
    return { chat, replied }
  } catch (error) {
    console.error('button reply failed', error.message)
    return { chat, replied: false }
  }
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
  if (message.is_echo || message.is_self || sender == String(account.platform_user_id)) return { ignored: true }
  if (message.is_deleted) {
    // Meta sends a tombstone when the person deletes; drop what we stored.
    check(await db().from('messages').delete().eq('user_id', account.user_id).eq('platform_message_id', mid))
    return { deleted: true }
  }
  // Attachments-only messages arrive without text; store them so the thread is
  // complete, but never hand an empty string to the rule engine.
  if (message.is_unsupported && !text) return { ignored: true }
  const at = value.timestamp ? new Date(Number(value.timestamp)).toISOString() : new Date().toISOString()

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
    const replied = text ? await autoReplyChat(account, chat, { text, mid, story: Boolean(message.reply_to?.story) }) : false
    return { chat: await nameChat(account, chat), replied } // after the reply, so it is never delayed
  } catch (error) {
    console.error('message reply failed', error.message)
    return { chat, replied: false }
  }
}

async function autoReplyChat(account, chat, message) {
  const rules = check(await db().from('rules').select('*').eq('user_id', account.user_id).order('created_at'))
  const target = { text: message.text, account_id: account.id }
  // A reply to a story is a DM too, so DM rules answer it when no story rule does.
  const storyRule = message.story ? matchRule(rules, target, 'story') : undefined
  const rule = storyRule || matchRule(rules, target, 'chat')
  if (!rule) return false
  if (rule.delay_seconds) {
    await enqueue(account, rule, { chat_id: chat.id, incoming: message.text, story: Boolean(storyRule) })
    return false
  }
  return runChatRule(account, chat, rule, { text: message.text, story: Boolean(storyRule) })
}

export async function runChatRule(account, chat, rule, message) {
  if (await answeredToday(rule, chat.participant_id)) return false
  // The name costs an extra Graph call, so only look it up first when it is used.
  if (rule.type != 'ai' && rule.reply.includes('{name}')) chat = await nameChat(account, chat)
  const name = chat.participant_username ? `@${chat.participant_username}` : ''
  return deliver(account, chat, rule, {
    channel: message.story ? 'story' : 'chat', incoming: message.text, repliedBy: rule.type == 'ai' ? 'ai' : 'rule',
    compose: async () => {
      if (rule.type != 'ai') return renderTemplate(rule.reply, { name })
      const settings = await loadSettings(account.user_id)
      if (!settings) throw new Error('AI is not set up yet')
      const result = await generate(settings, { system: `${SYSTEM}\n\nOwner instructions:\n${rule.prompt}`, user: message.text })
      await logUsage(account.user_id, 'chat', result)
      return result.text
    },
  })
}

// Sends one automatic DM and records it in the report and the conversation.
async function deliver(account, chat, rule, { channel, incoming, repliedBy, button, link, compose }) {
  const entry = { channel, action: 'dm', person_id: chat.participant_id, person_name: chat.participant_username || '', incoming }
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

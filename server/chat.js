import { HttpError } from './http.js'
import { db, check } from './db.js'
import { generate, loadSettings, logUsage } from './ai.js'
import { matchRule } from './autoreply.js'
import { participantUsername, sendMessage } from './instagram.js'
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

  const chat = check(
    await db()
      .from('chats')
      .upsert(
        {
          user_id: account.user_id,
          account_id: account.id,
          platform: 'instagram',
          platform_chat_id: sender,
          participant_id: sender,
          last_inbound_at: at,
          last_message_at: at,
          last_message_text: text,
        },
        { onConflict: 'account_id,platform_chat_id' },
      )
      .select()
      .single(),
  )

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
  if (!rule || (await answeredToday(rule, chat.participant_id))) return false
  // The name costs an extra Graph call, so only look it up first when it is used.
  if (rule.type != 'ai' && rule.reply.includes('{name}')) chat = await nameChat(account, chat)
  const name = chat.participant_username ? `@${chat.participant_username}` : ''
  const entry = { channel: storyRule ? 'story' : 'chat', action: 'dm', person_id: chat.participant_id, person_name: chat.participant_username || '', incoming: message.text }
  let reply = renderTemplate(rule.reply, { name })
  let repliedBy = rule.type == 'ai' ? 'ai' : 'rule'
  try {
    if (rule.type == 'ai') {
      const settings = await loadSettings(account.user_id)
      if (!settings) throw new Error('AI is not set up yet')
      const result = await generate(settings, { system: `${SYSTEM}\n\nOwner instructions:\n${rule.prompt}`, user: message.text })
      await logUsage(account.user_id, 'chat', result)
      reply = result.text
    }
    if (!reply) throw new Error('reply is empty')
    await sendMessage(account, chat.participant_id, reply)
    await logAction(account, rule, { ...entry, outgoing: reply })
    await insertMessage({ user_id: account.user_id, chat_id: chat.id, direction: 'out', text: reply, replied_by: repliedBy })
    await bumpChat(chat.id, { last_message_at: new Date().toISOString(), last_message_text: reply })
    return true
  } catch (error) {
    // Keep the failure visible in the thread instead of only in the logs.
    const reason = String(error.message || error).slice(0, 500)
    await logAction(account, rule, { ...entry, outgoing: reply || '', error: reason })
    await insertMessage({ user_id: account.user_id, chat_id: chat.id, direction: 'out', text: reply, replied_by: repliedBy, error: reason })
    return false
  }
}

import { HttpError, json, pageParams, paged } from '../http.js'
import { db, check } from '../db.js'
import { sendMessage } from '../instagram.js'
import { contactDoc } from './contacts.js'
import { MAX_TEXT_BYTES, WINDOW_MS, isPaused, nameChat, takeOver, textBytes, windowOpen } from '../chat.js'

const chatDoc = (row) => ({
  _id: row.id,
  accountId: row.account_id,
  participant: row.participant_username || row.platform_chat_id,
  lastMessageText: row.last_message_text,
  lastMessageAt: row.last_message_at,
  unread: row.unread || 0,
  canReply: windowOpen(row),
  pausedUntil: isPaused(row) ? row.paused_until : '',
  account: row.accounts
    ? { username: row.accounts.username, picture: row.accounts.picture || '', platform: row.accounts.platform }
    : null,
})

const messageDoc = (row) => ({
  _id: row.id,
  chatId: row.chat_id,
  direction: row.direction,
  text: row.text,
  repliedBy: row.replied_by,
  error: row.error,
  createdAt: row.created_at,
})

async function ownChat(user, id) {
  const row = check(await db().from('chats').select('*, accounts(*)').eq('user_id', user.id).eq('id', id).maybeSingle())
  if (!row) throw new HttpError(404, 'conversation not found')
  return row
}

export async function listChats(user, _body, url) {
  const params = pageParams(url)
  let query = db().from('chats').select('*, accounts(username, picture, platform)', { count: 'exact' }).eq('user_id', user.id)
  const filter = url.searchParams.get('filter')
  if (filter == 'unread') query = query.gt('unread', 0)
  if (filter == 'waiting') query = query.eq('waiting', true).gte('last_inbound_at', new Date(Date.now() - WINDOW_MS).toISOString())
  const { data, count } = check(await query.order('last_message_at', { ascending: false }).range(params.from, params.to))
  return json(paged(data, count, params, chatDoc))
}

// The thread plus the conversation header. Reading it clears the unread badge.
export async function getChat(user, _body, _url, id) {
  const row = await ownChat(user, id)
  const chat = await nameChat(row.accounts, row)
  const rows = check(
    await db().from('messages').select('*').eq('user_id', user.id).eq('chat_id', id).order('created_at', { ascending: false }).limit(100),
  )
  const contact = check(await db().from('contacts').select('*').eq('user_id', user.id).eq('account_id', row.account_id).eq('person_id', row.participant_id).maybeSingle())
  if (chat.unread) check(await db().from('chats').update({ unread: 0 }).eq('id', id))
  return json({ chat: chatDoc({ ...chat, unread: 0 }), messages: (rows || []).slice().reverse().map(messageDoc), contact: contact && contactDoc(contact, row.accounts) })
}

// Manual reply. Meta rejects anything outside the 24-hour window, so refuse it
// here with a message the UI can show instead of a provider error.
export async function sendChatMessage(user, body, _url, id) {
  const text = String(body.text || '').trim()
  if (!text) throw new HttpError(400, 'message is required')
  if (textBytes(text) > MAX_TEXT_BYTES) throw new HttpError(400, 'message is too long (1000 bytes max)')
  const chat = await ownChat(user, id)
  if (!windowOpen(chat)) throw new HttpError(400, 'the 24-hour reply window has closed')
  await sendMessage(chat.accounts, chat.participant_id || chat.platform_chat_id, text)
  const row = check(
    await db().from('messages').insert({ user_id: user.id, chat_id: id, direction: 'out', text, replied_by: 'manual' }).select().single(),
  )
  check(await db().from('chats').update({ last_message_at: new Date().toISOString(), last_message_text: text, unread: 0 }).eq('id', id))
  return json({ ...messageDoc(row), pausedUntil: await takeOver(id) })
}

// The owner takes a chat over, or hands it back to the rules.
export async function pauseChat(user, body, _url, id) {
  await ownChat(user, id)
  if (body.paused !== false) return json({ pausedUntil: await takeOver(id) })
  check(await db().from('chats').update({ paused_until: null }).eq('user_id', user.id).eq('id', id))
  return json({ pausedUntil: '' })
}

// Takes a chat out of the work queue. `at` is the message the owner saw, so one
// that arrives in the meantime brings the chat back.
export async function finishChat(user, body, _url, id) {
  if (Number.isNaN(Date.parse(body.at))) throw new HttpError(400, 'unknown message')
  await ownChat(user, id)
  check(await db().from('chats').update({ done_at: body.at }).eq('user_id', user.id).eq('id', id))
  return json({ ok: true })
}

import { HttpError, json } from '../http.js'
import { db, check } from '../db.js'
import { MAX_TEXT_BYTES, textBytes } from '../chat.js'
import { readStarters, writeStarters } from '../instagram.js'

const MAX = 4 // Meta shows four questions at most
const payloadOf = (row) => `starter:${row.id}`

async function ownAccount(user, id) {
  const account = check(await db().from('accounts').select('*').eq('user_id', user.id).eq('id', id).maybeSingle())
  if (!account) throw new HttpError(404, 'account not found')
  if (account.platform != 'instagram') throw new HttpError(400, 'only Instagram shows opening questions')
  return account
}
const stored = async (account) => check(await db().from('conversation_starters').select('*').eq('user_id', account.user_id).eq('account_id', account.id).order('position')) || []

// `others` are questions set outside Sosmio; saving here replaces them.
export async function getStarters(user, _body, _url, id) {
  const account = await ownAccount(user, id)
  const rows = await stored(account)
  const live = await readStarters(account)
  const ours = rows.map(payloadOf)
  return json({ items: rows.map(({ question, answer }) => ({ question, answer })), others: live.filter((item) => !ours.includes(item.payload)).map((item) => item.question) })
}

export async function putStarters(user, body, _url, id) {
  const account = await ownAccount(user, id)
  const items = (Array.isArray(body.items) ? body.items : []).map((item) => ({ question: String(item?.question || '').trim(), answer: String(item?.answer || '').trim() }))
  if (items.length > MAX) throw new HttpError(400, `${MAX} questions at most`)
  if (items.some((item) => !item.question || !item.answer)) throw new HttpError(400, 'every question needs an answer')
  if (items.some((item) => [...item.question].length > 80)) throw new HttpError(400, 'a question is too long (80 characters max)')
  if (items.some((item) => textBytes(item.answer) > MAX_TEXT_BYTES)) throw new HttpError(400, 'message is too long (1000 bytes max)')
  const old = (await stored(account)).map((row) => row.id)
  const rows = items.length ? check(await db().from('conversation_starters').insert(items.map((item, position) => ({ ...item, position, user_id: user.id, account_id: account.id }))).select()) : []
  const drop = async (ids) => ids.length && check(await db().from('conversation_starters').delete().eq('user_id', user.id).in('id', ids))
  try {
    await writeStarters(account, [...rows].sort((a, b) => a.position - b.position).map((row) => ({ question: row.question, payload: payloadOf(row) })))
  } catch (error) {
    // Instagram still shows the old questions, so their answers must stay.
    await drop(rows.map((row) => row.id))
    throw error
  }
  await drop(old)
  return json({ items, others: [] })
}

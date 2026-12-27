import { HttpError, json } from '../http.js'
import { db, check } from '../db.js'

const MAX_ENTRIES = 100
const doc = (row) => ({ _id: row.id, accountId: row.account_id || '', topic: row.topic, content: row.content })

async function clean(user, body) {
  const values = { topic: String(body.topic || '').trim(), content: String(body.content || '').trim(), account_id: body.accountId || null }
  if (!values.topic || !values.content) throw new HttpError(400, 'fill in the topic and what the AI should know')
  if ([...values.topic].length > 200 || [...values.content].length > 4000) throw new HttpError(400, 'this note is too long (4000 characters max)')
  if (values.account_id && !check(await db().from('accounts').select('id').eq('user_id', user.id).eq('id', values.account_id).maybeSingle())) throw new HttpError(400, 'account not found')
  return values
}

export async function listKnowledge(user) {
  return json(check(await db().from('knowledge').select('*').eq('user_id', user.id).order('created_at')).map(doc))
}

export async function createKnowledge(user, body) {
  const values = await clean(user, body)
  const { count } = check(await db().from('knowledge').select('id', { count: 'exact', head: true }).eq('user_id', user.id))
  if (count >= MAX_ENTRIES) throw new HttpError(400, `${MAX_ENTRIES} notes at most`)
  return json(doc(check(await db().from('knowledge').insert({ ...values, user_id: user.id }).select().single())))
}

export async function updateKnowledge(user, body, _url, id) {
  const row = check(await db().from('knowledge').update(await clean(user, body)).eq('user_id', user.id).eq('id', id).select().maybeSingle())
  if (!row) throw new HttpError(404, 'note not found')
  return json(doc(row))
}

export async function deleteKnowledge(user, _body, _url, id) {
  check(await db().from('knowledge').delete().eq('user_id', user.id).eq('id', id))
  return json({ ok: true })
}

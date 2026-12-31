import { HttpError, json, pageParams, paged } from '../http.js'
import { db, check } from '../db.js'
import { STAGES, readAnswer, saveDetails } from '../contacts.js'

export const contactDoc = (row, account) => ({
  _id: `${row.account_id}:${row.person_id}`, accountId: row.account_id, personId: row.person_id, name: row.username || row.person_id,
  comments: row.comments, chatId: row.chat_id || '', lastAt: row.last_at, account: account?.username || '', platform: account?.platform || '',
  stage: row.stage, tags: row.tags, email: row.email, phone: row.phone, note: row.note, followUpAt: row.follow_up_at || '', followUpNote: row.follow_up_note, dmStopped: !!row.dm_stopped_at,
})

// Everyone who commented on or messaged a connected account.
export async function listContacts(user, _body, url) {
  const params = pageParams(url)
  const filter = (name) => url.searchParams.get(name) || ''
  let query = db().from('contacts').select('*', { count: 'exact' }).eq('user_id', user.id)
  // Letters, digits and the signs of an email or phone number; anything else could alter the pattern.
  const search = filter('search').toLowerCase().replace(/[^\p{L}\p{N}@.+_ -]/gu, '').trim().replaceAll('_', '\\_').slice(0, 60)
  if (search) query = query.ilike('search', `%${search}%`)
  if (STAGES.includes(filter('stage'))) query = query.eq('stage', filter('stage'))
  const due = filter('due') == '1'
  if (due) query = query.lte('follow_up_at', new Date().toISOString())
  const { data, count } = check(await query.order(due ? 'follow_up_at' : 'last_at', { ascending: due }).range(params.from, params.to))
  const accounts = check(await db().from('accounts').select('id, username, platform').eq('user_id', user.id))
  return json(paged(data, count, params, (row) => contactDoc(row, accounts.find((account) => account.id == row.account_id))))
}

const text = (value, max) => String(value || '').trim().slice(0, max)

// Only the fields that were sent change, so an open form never wipes an email the bot just received.
export async function saveContact(user, body) {
  const values = {}
  if ('stage' in body) {
    if (!STAGES.includes(body.stage)) throw new HttpError(400, 'unknown stage')
    values.stage = body.stage
  }
  if ('tags' in body) values.tags = [...new Set((Array.isArray(body.tags) ? body.tags : []).map((tag) => text(tag, 30).toLowerCase()).filter(Boolean))].slice(0, 20)
  for (const kind of ['email', 'phone']) {
    if (!(kind in body)) continue
    const typed = text(body[kind], 200)
    values[kind] = readAnswer(kind, typed)
    if (typed && !values[kind]) throw new HttpError(400, kind == 'email' ? 'this is not an email address' : 'this is not a phone number (8 to 15 digits)')
  }
  if ('note' in body) values.note = text(body.note, 2000)
  if ('followUpNote' in body) values.follow_up_note = text(body.followUpNote, 500)
  if ('followUpAt' in body) {
    if (body.followUpAt && Number.isNaN(Date.parse(body.followUpAt))) throw new HttpError(400, 'unknown date')
    values.follow_up_at = body.followUpAt ? new Date(body.followUpAt).toISOString() : null
  }
  const accounts = check(await db().from('accounts').select('id, user_id, username, platform').eq('user_id', user.id))
  const account = accounts.find((item) => item.id == body.accountId)
  const find = async () => account && check(await db().from('contacts').select('*').eq('user_id', user.id).eq('account_id', account.id).eq('person_id', String(body.personId || '')).maybeSingle())
  const row = await find()
  if (!row) throw new HttpError(404, 'contact not found')
  await saveDetails(account, row.person_id, values)
  return json(contactDoc(await find(), account))
}

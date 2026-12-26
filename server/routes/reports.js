import { json, pageParams, paged } from '../http.js'
import { db, check } from '../db.js'

const accountOf = (row) => (row.accounts ? { username: row.accounts.username, platform: row.accounts.platform } : null)
const reportDoc = (row) => ({
  _id: row.id, rule: row.rule_name, channel: row.channel, action: row.action, person: row.person_name || row.person_id,
  incoming: row.incoming, outgoing: row.outgoing, status: row.status, error: row.error, createdAt: row.created_at, account: accountOf(row),
})

// Every automated action, newest first.
export async function listReports(user, _body, url) {
  const params = pageParams(url)
  let query = db().from('automation_logs').select('*, accounts(username, platform)', { count: 'exact' }).eq('user_id', user.id)
  const status = url.searchParams.get('status')
  if (['success', 'failed'].includes(status)) query = query.eq('status', status)
  const { data, count } = check(await query.order('created_at', { ascending: false }).range(params.from, params.to))
  return json(paged(data, count, params, reportDoc))
}

// Everyone who commented on or messaged a connected account.
export async function listContacts(user, _body, url) {
  const params = pageParams(url)
  let query = db().from('contacts').select('*', { count: 'exact' }).eq('user_id', user.id)
  // Usernames only hold these characters; anything else could alter the filter pattern.
  const search = (url.searchParams.get('search') || '').replace(/[^\w.]/g, '').replaceAll('_', '\\_').slice(0, 40)
  if (search) query = query.ilike('username', `%${search}%`)
  const { data, count } = check(await query.order('last_at', { ascending: false }).range(params.from, params.to))
  const accounts = check(await db().from('accounts').select('id, username').eq('user_id', user.id))
  return json(paged(data, count, params, (row) => ({
    _id: `${row.account_id}:${row.person_id}`, name: row.username || row.person_id, comments: row.comments, chatId: row.chat_id || '', lastAt: row.last_at,
    account: accounts.find((account) => account.id == row.account_id)?.username || '',
  })))
}

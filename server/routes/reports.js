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

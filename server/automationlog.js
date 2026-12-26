import { db, check } from './db.js'

// Writes one line for the Report page. Never throws: the action has already
// happened on Instagram, and a missing log line must not look like a failure.
export async function logAction(account, rule, entry) {
  try {
    const { error } = await db().from('automation_logs').insert({
      user_id: account.user_id, account_id: account.id, rule_id: rule.id, rule_name: rule.name || '',
      status: entry.error ? 'failed' : 'success', ...entry,
      error: String(entry.error || '').slice(0, 500),
    })
    if (error) throw new Error(error.message)
  } catch (error) {
    console.error('automation log failed', error.message)
  }
}

// True when this rule already answered this person in the last 24 hours.
export async function answeredToday(rule, personId, now = Date.now()) {
  if (!rule.once_per_day || !personId) return false
  const since = new Date(now - 24 * 60 * 60 * 1000).toISOString()
  const rows = check(await db().from('automation_logs').select('id').eq('rule_id', rule.id).eq('person_id', personId).eq('status', 'success').gte('created_at', since).limit(1))
  return rows.length > 0
}

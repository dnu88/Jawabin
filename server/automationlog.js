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

// True when this rule used up its answers to this person for the period. One
// answer can log several actions, so the busiest action is what counts.
export async function limitReached(rule, personId, now = Date.now()) {
  if (!rule.limit_hours || !personId) return false
  const since = new Date(now - rule.limit_hours * 60 * 60 * 1000).toISOString()
  const rows = check(await db().from('automation_logs').select('action').eq('rule_id', rule.id).eq('person_id', personId).eq('status', 'success').eq('step', false).gte('created_at', since).limit(100))
  const counts = {}
  for (const { action } of rows) counts[action] = (counts[action] || 0) + 1
  return Math.max(0, ...Object.values(counts)) >= (rule.limit_count || 1)
}

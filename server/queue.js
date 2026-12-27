import { db, check } from './db.js'

// Stores an answer for later; server/jobs.js sends it once run_at has passed.
export async function enqueue(account, rule, target, seconds = rule.delay_seconds) {
  check(await db().from('automation_jobs').insert({
    user_id: account.user_id, account_id: account.id, rule_id: rule.id, ...target,
    run_at: new Date(Date.now() + seconds * 1000).toISOString(),
  }))
}

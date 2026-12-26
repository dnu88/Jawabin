import { db, check } from './db.js'

// Stores an answer for later; server/jobs.js sends it once run_at has passed.
export async function enqueue(account, rule, target) {
  check(await db().from('automation_jobs').insert({
    user_id: account.user_id, account_id: account.id, rule_id: rule.id, ...target,
    run_at: new Date(Date.now() + rule.delay_seconds * 1000).toISOString(),
  }))
}

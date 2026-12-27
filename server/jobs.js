import { db, check } from './db.js'
import { json } from './http.js'
import { runCommentRule } from './autoreply.js'
import { remind, runChatRule, windowOpen } from './chat.js'
import { runDuePosts } from './posts.js'

const BUDGET_MS = 40000 // leaves room for the last job inside the 60 s function limit
const one = async (table, id) => check(await db().from(table).select('*').eq('id', id).maybeSingle())

// Everything is read again, because the owner may have answered by hand, or
// switched the rule off, while the answer was waiting.
export async function runJob(job) {
  const [account, rule] = [await one('accounts', job.account_id), await one('rules', job.rule_id)]
  if (!account || !rule?.is_active) return 'skipped'
  if (job.comment_id) {
    const comment = await one('comments', job.comment_id)
    if (comment?.status != 'pending') return 'skipped'
    await runCommentRule(account, comment, rule)
    return 'done'
  }
  const chat = await one('chats', job.chat_id)
  if (!windowOpen(chat)) return 'skipped'
  if (job.link_id) return (await remind(account, chat, rule, job.link_id)) ? 'done' : 'skipped'
  const answered = check(await db().from('messages').select('id').eq('chat_id', chat.id).eq('direction', 'out').gte('created_at', job.created_at).limit(1))
  if (answered.length) return 'skipped'
  await runChatRule(account, chat, rule, { text: job.incoming, story: job.story })
  return 'done'
}

// Called by the database scheduler. Claiming is atomic, so overlapping calls
// never work on the same job.
export async function runDueJobs(started = Date.now()) {
  const counts = { done: 0, skipped: 0, failed: 0 }
  while (Date.now() - started < BUDGET_MS) {
    const [job] = check(await db().rpc('claim_automation_jobs', { p_limit: 1 })) || []
    if (!job) break
    let status = 'failed'
    let error = ''
    try {
      status = await runJob(job)
    } catch (failure) {
      error = String(failure.message || failure).slice(0, 500)
      console.error('automation job failed', error)
    }
    counts[status]++
    check(await db().from('automation_jobs').update({ status, error }).eq('id', job.id))
  }
  const posts = await runDuePosts(started + BUDGET_MS)
  return json({ ...counts, posts })
}

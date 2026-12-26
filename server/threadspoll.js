import { db, check } from './db.js'
import { json } from './http.js'
import { autoReply } from './autoreply.js'
import { listReplies, listThreads } from './threads.js'

const BUDGET_MS = 40000
const POSTS = 10

// Stores one reply and lets the rules answer it. The unique id makes repeated
// and overlapping passes harmless.
async function receive(account, postId, reply) {
  const { data: comment, error } = await db().from('comments').insert({
    user_id: account.user_id, account_id: account.id, platform_comment_id: String(reply.id), media_id: String(postId),
    text: String(reply.text), from_id: String(reply.username || ''), from_username: String(reply.username || ''),
  }).select().single()
  if (error?.code == '23505') return false
  if (error) throw new Error(error.message)
  await autoReply(account, comment).catch((failure) => console.error('threads reply failed', failure.message))
  return true
}

// Meta only pushes Threads replies to reviewed apps, so until then they are
// fetched. Replies from before the account was connected are never answered.
export async function pollThreads(started = Date.now()) {
  const counts = { accounts: 0, replies: 0, failed: 0 }
  for (const account of check(await db().from('accounts').select('*').eq('platform', 'threads').order('created_at'))) {
    if (Date.now() - started > BUDGET_MS) break
    counts.accounts++
    try {
      for (const post of await listThreads(account, POSTS)) {
        if (Date.now() - started > BUDGET_MS) break
        for (const reply of await listReplies(account, post.id)) {
          if (!reply.text || !(new Date(reply.timestamp) > new Date(account.created_at))) continue
          if (await receive(account, post.id, reply)) counts.replies++
        }
      }
    } catch (error) {
      counts.failed++
      console.error('threads poll failed', error.message)
    }
  }
  return json(counts)
}

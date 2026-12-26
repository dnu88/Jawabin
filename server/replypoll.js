import { db, check } from './db.js'
import { json } from './http.js'
import { autoReply } from './autoreply.js'
import { listReplies, listThreads } from './threads.js'
import { listComments } from './youtube.js'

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
  await autoReply(account, comment).catch((failure) => console.error('comment reply failed', failure.message))
  return true
}

// One request covers a whole YouTube channel; Threads needs one per post.
async function* incoming(account) {
  if (account.platform == 'youtube') return yield* (await listComments(account))
  for (const post of await listThreads(account, POSTS)) for (const reply of await listReplies(account, post.id)) yield { ...reply, postId: post.id }
}

// Meta only pushes Threads replies to reviewed apps, and YouTube pushes no
// comments at all, so both are fetched. Anything older than the connection is
// never answered.
export async function pollReplies(started = Date.now()) {
  const counts = { accounts: 0, replies: 0, failed: 0 }
  for (const account of check(await db().from('accounts').select('*').in('platform', ['threads', 'youtube']).order('created_at'))) {
    if (Date.now() - started > BUDGET_MS) break
    counts.accounts++
    try {
      for await (const reply of incoming(account)) {
        if (Date.now() - started > BUDGET_MS) break
        if (!reply.text || !(new Date(reply.timestamp) > new Date(account.created_at))) continue
        if (await receive(account, reply.postId, reply)) counts.replies++
      }
    } catch (error) {
      counts.failed++
      console.error(`${account.platform} poll failed`, error.message)
    }
  }
  return json(counts)
}

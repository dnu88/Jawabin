import { HttpError, json } from '../http.js'
import { db, check } from '../db.js'
import { matchRule } from '../autoreply.js'
import { unansweredComments } from '../instagram.js'
import { enqueue } from '../queue.js'

const MINUTE = 60 * 1000
const GAP = 90 // seconds between answers; a burst of replies looks like spam to Meta
const DM_LIMIT = 6.9 * 24 * 60 * MINUTE // Meta refuses a DM seven days after the comment

// Comments on one post that never reached Sosmio, each with the rule that would answer it.
async function find(user, accountId, postId) {
  if (!/^\d+$/.test(postId)) throw new HttpError(400, 'choose a post')
  const account = check(await db().from('accounts').select('*').eq('user_id', user.id).eq('id', accountId).maybeSingle())
  if (!account) throw new HttpError(404, 'account not found')
  if (account.platform != 'instagram') throw new HttpError(400, 'older comments can only be read on Instagram')
  // The newest minute belongs to the webhook.
  const open = (await unansweredComments(account, postId)).filter((item) => Date.now() - new Date(item.timestamp) > MINUTE)
  const known = open.length ? check(await db().from('comments').select('platform_comment_id').eq('account_id', account.id).in('platform_comment_id', open.map((item) => String(item.id)))).map((row) => row.platform_comment_id) : []
  const rules = check(await db().from('rules').select('*').eq('user_id', user.id).order('created_at'))
  const comments = open.filter((item) => !known.includes(String(item.id))).map((item) => {
    const rule = matchRule(rules, { text: item.text, account_id: account.id, media_id: postId })
    // A public "check your DM" without the DM would be worse than silence.
    const late = rule?.dm_reply && Date.now() - new Date(item.timestamp) > DM_LIMIT
    return { item, rule: late ? undefined : rule }
  })
  return { account, comments }
}

export async function previewMissed(user, _body, url, id) {
  const { comments } = await find(user, id, url.searchParams.get('post') || '')
  return json({ found: comments.length, items: comments.filter((entry) => entry.rule).map(({ item, rule }) => ({ person: item.username, text: item.text, at: item.timestamp, rule: rule.name })) })
}

// Only comments a rule answers are taken in, oldest first and one at a time.
export async function answerMissed(user, body, _url, id) {
  const postId = String(body.postId || '')
  const { account, comments } = await find(user, id, postId)
  const [last] = check(await db().from('automation_jobs').select('run_at').eq('account_id', account.id).eq('status', 'pending').not('comment_id', 'is', null).order('run_at', { ascending: false }).limit(1))
  let wait = Math.max(0, Math.ceil((new Date(last?.run_at || 0) - Date.now()) / 1000))
  let queued = 0
  for (const { item, rule } of comments.filter((entry) => entry.rule).reverse()) {
    const { data: comment, error } = await db().from('comments').insert({
      user_id: user.id, account_id: account.id, platform_comment_id: String(item.id), media_id: postId, text: String(item.text),
      from_id: String(item.from?.id || ''), from_username: item.username, created_at: new Date(item.timestamp).toISOString(),
    }).select().single()
    if (error?.code == '23505') continue // a second click, or the webhook was faster
    if (error) throw new HttpError(500, error.message)
    wait += GAP
    await enqueue(account, rule, { comment_id: comment.id, incoming: comment.text }, wait)
    queued++
  }
  return json({ queued, minutes: queued ? Math.ceil(wait / 60) : 0 })
}

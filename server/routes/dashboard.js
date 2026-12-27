import { json } from '../http.js'
import { db, check } from '../db.js'
import { WINDOW_MS } from '../chat.js'
import { finishReacted } from '../reactions.js'

const DAY = 86400000

function startOfToday(now) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  return start
}

async function count(query) {
  const result = check(await query)
  return (result && result.count) || 0
}

async function sumTokens(query) {
  const rows = check(await query)
  return (rows || []).reduce((total, row) => total + (row.token || 0), 0)
}

// Numbers for the dashboard. Every query carries .eq('user_id', …) because the
// service-role client bypasses RLS, and the comments count is the one thing the
// console asks about first, so it is read with head:true and no rows returned.
export async function getDashboard(user) {
  const now = new Date()
  const today = startOfToday(now).toISOString()
  const week = new Date(startOfToday(now).getTime() - 6 * DAY).toISOString()
  const table = (name) => db().from(name).select('id', { count: 'exact', head: true }).eq('user_id', user.id)
  const tokens = (since) => {
    let query = db().from('ai_usage').select('token').eq('user_id', user.id).limit(10000)
    if (since) query = query.gte('created_at', since)
    return sumTokens(query)
  }

  const [commentsToday, commentsWeek, pending, replied, autoReplied, accounts, tokensWeek, tokensTotal] = await Promise.all([
    count(table('comments').gte('created_at', today)),
    count(table('comments').gte('created_at', week)),
    count(table('comments').eq('status', 'pending')),
    count(table('comments').eq('status', 'resolved')),
    count(table('comments').in('replied_by', ['rule', 'ai'])),
    count(table('accounts')),
    tokens(week),
    tokens(null),
  ])

  return json({
    range: { from: week, to: now.toISOString(), days: 7 },
    commentsToday,
    commentsWeek,
    pending,
    replied,
    autoReplied,
    autoRate: replied ? Math.round((autoReplied / replied) * 1000) / 1000 : 0,
    tokensWeek,
    tokensTotal,
    accounts,
  })
}

// shortcut: 200 comments and 200 chats at most, page through them once someone's queue is longer.
const QUEUE_LIMIT = 200

// Everything still waiting for the owner, from all accounts, newest first. Chats
// leave after 24 hours because Meta refuses an answer by then.
export async function getQueue(user) {
  const since = new Date(Date.now() - WINDOW_MS).toISOString()
  const mine = (table, columns, options) => db().from(table).select(columns, options).eq('user_id', user.id)
  const [comments, chats, answered, followUps, posts] = await Promise.all([
    mine('comments', '*, accounts(username, platform)').eq('status', 'pending').order('created_at', { ascending: false }).limit(QUEUE_LIMIT),
    mine('chats', '*, accounts(username, platform)').eq('waiting', true).gte('last_inbound_at', since).order('last_inbound_at', { ascending: false }).limit(QUEUE_LIMIT),
    count(mine('automation_logs', 'id', { count: 'exact', head: true }).eq('status', 'success').in('action', ['reply', 'dm']).gte('created_at', since)),
    count(mine('contact_details', 'person_id', { count: 'exact', head: true }).lte('follow_up_at', new Date().toISOString())),
    mine('scheduled_posts', 'publish_at').in('status', ['scheduled', 'preparing', 'ready']).order('publish_at').limit(20),
  ])
  const item = (kind, row, rest) => ({ _id: row.id, kind, accountId: row.account_id, account: row.accounts, ...rest })
  const items = [
    ...check(comments).map((row) => item('comment', row, { person: row.from_username, text: row.text, at: row.created_at, error: row.error })),
    ...check(chats).map((row) => item('chat', row, { person: row.participant_username || row.platform_chat_id, text: row.last_message_text, at: row.last_inbound_at, error: '' })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at))
  const next = check(posts)
  return json({ items, answered, followUps, next: next.length ? { at: next[0].publish_at, posts: next.filter((post) => post.publish_at == next[0].publish_at).length } : null })
}

// Asked for after the queue is on screen, because Meta takes seconds to answer.
export async function getReacted(user) {
  const since = new Date(Date.now() - WINDOW_MS).toISOString()
  const chats = check(await db().from('chats').select('*').eq('user_id', user.id).eq('waiting', true).gte('last_inbound_at', since).order('last_inbound_at', { ascending: false }).limit(QUEUE_LIMIT))
  return json({ ids: await finishReacted(user, chats) })
}

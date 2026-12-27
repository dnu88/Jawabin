import { HttpError, json } from '../server/http.js'
import { requireUser } from '../server/db.js'
import { getAi, getUsage, getUsageSummary, putAi } from '../server/routes/ai.js'
import { accountPosts, accountsHealth, allAccountsHealth, deleteAccount, instagramAuthorize, instagramCallback, listAccounts } from '../server/routes/accounts.js'
import { getDashboard, getQueue, getReacted } from '../server/routes/dashboard.js'
import { finishChat, getChat, listChats, pauseChat, sendChatMessage } from '../server/routes/chats.js'
import { listComments, replyComment, updateComment } from '../server/routes/comments.js'
import { createRule, deleteRule, listRules, updateRule } from '../server/routes/rules.js'
import { createKnowledge, deleteKnowledge, listKnowledge, updateKnowledge } from '../server/routes/knowledge.js'
import { listContacts, saveContact } from '../server/routes/contacts.js'
import { answerMissed, previewMissed } from '../server/routes/missed.js'
import { getStarters, putStarters } from '../server/routes/starters.js'
import { listReports } from '../server/routes/reports.js'
import { runDueJobs } from '../server/jobs.js'
import { openLink } from '../server/links.js'
import { pollReplies } from '../server/replypoll.js'
import { threadsAuthorize, threadsCallback } from '../server/routes/threads.js'
import { facebookAuthorize, facebookCallback } from '../server/routes/facebook.js'
import { youtubeAuthorize, youtubeCallback } from '../server/routes/youtube.js'
import { cleanUploads } from '../server/posts.js'
import { createPost, createUpload, deletePost, listPosts, updatePost } from '../server/routes/posts.js'
import { receiveWebhook, verifyWebhook } from '../server/routes/webhook.js'
import { siteVerification } from '../server/routes/siteverify.js'
import { deleteProfile, getProfile, putNotification } from '../server/routes/profile.js'
import { listActivities, logActivity } from '../server/activity.js'
import { safeEqual } from '../server/crypto.js'
import { CALLBACK_LIMIT, LIMITS, clientIp, rateLimit } from '../server/ratelimit.js'

// Routes that need a signed-in user: handler(user, body, url, id).
// The optional fourth entry [module, action] records the call in the activity log.
const routes = [
  ['GET', 'dashboard', getDashboard],
  ['GET', 'queue', getQueue],
  ['POST', 'queue/reactions', getReacted],
  ['GET', 'profile', getProfile],
  ['PUT', 'profile/notification', putNotification, ['setting', 'update_notification']],
  ['POST', 'profile/delete', deleteProfile],
  ['GET', 'activities', listActivities],
  ['GET', 'ai', getAi],
  ['PUT', 'ai', putAi, ['setting', 'update_ai']],
  ['GET', 'ai/usage', getUsage],
  ['GET', 'ai/usage/summary', getUsageSummary],
  ['GET', 'accounts', listAccounts],
  ['GET', 'accounts/health', accountsHealth],
  ['GET', 'accounts/:id/posts', accountPosts],
  ['GET', 'accounts/:id/missed', previewMissed],
  ['POST', 'accounts/:id/missed', answerMissed, ['comment', 'answer_missed']],
  ['GET', 'accounts/:id/starters', getStarters],
  ['PUT', 'accounts/:id/starters', putStarters, ['automation', 'update_starters']],
  ['DELETE', 'accounts/:id', deleteAccount, ['account', 'delete']],
  ['GET', 'instagram/authorize', instagramAuthorize],
  ['GET', 'threads/authorize', threadsAuthorize],
  ['GET', 'facebook/authorize', facebookAuthorize],
  ['GET', 'youtube/authorize', youtubeAuthorize],
  ['GET', 'comments', listComments],
  ['PUT', 'comments/:id', updateComment, ['comment', 'update_status']],
  ['POST', 'comments/:id/reply', replyComment, ['comment', 'reply']],
  ['GET', 'chats', listChats],
  ['GET', 'chats/:id', getChat],
  ['POST', 'chats/:id/messages', sendChatMessage, ['chat', 'send_message']],
  ['PUT', 'chats/:id/pause', pauseChat, ['chat', 'pause']],
  ['PUT', 'chats/:id/done', finishChat, ['chat', 'done']],
  ['GET', 'reports', listReports],
  ['GET', 'contacts', listContacts],
  ['PUT', 'contacts', saveContact, ['contact', 'update']],
  ['GET', 'posts', listPosts],
  ['POST', 'posts', createPost, ['schedule', 'create']],
  ['POST', 'posts/upload', createUpload],
  ['PUT', 'posts/:id', updatePost, ['schedule', 'update']],
  ['DELETE', 'posts/:id', deletePost, ['schedule', 'delete']],
  ['GET', 'rules', listRules],
  ['POST', 'rules', createRule, ['automation', 'create']],
  ['PUT', 'rules/:id', updateRule, ['automation', 'update']],
  ['DELETE', 'rules/:id', deleteRule, ['automation', 'delete']],
  ['GET', 'knowledge', listKnowledge],
  ['POST', 'knowledge', createKnowledge, ['automation', 'add_fact']],
  ['PUT', 'knowledge/:id', updateKnowledge, ['automation', 'edit_fact']],
  ['DELETE', 'knowledge/:id', deleteKnowledge, ['automation', 'delete_fact']],
]

function match(pattern, path) {
  const want = pattern.split('/')
  const have = path.split('/')
  if (want.length != have.length) return null
  let id = ''
  for (let i = 0; i < want.length; i++) {
    if (want[i] == ':id') id = have[i]
    else if (want[i] != have[i]) return null
  }
  return { id }
}

async function handle(request) {
  const url = new URL(request.url)
  const path = (url.searchParams.get('__path') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/+|\/+$/g, '')
  // A HEAD probe must not answer 405: crawlers and verification services ask for
  // the headers first, and a 405 reads like a broken route.
  const method = request.method == 'HEAD' ? 'GET' : request.method

  if (path == 'health') return json({ ok: true })
  // Search Console ownership check: answered from the token in the URL itself.
  if (path == 'siteverify' && method == 'GET') return siteVerification(url.searchParams.get('file'))
  // Short links inside automatic DMs (server/links.js).
  if (path.startsWith('l/') && method == 'GET') return openLink(request, path.slice(2))
  if (path == 'webhook/meta') return method == 'GET' ? verifyWebhook(url) : receiveWebhook(request)
  // Vercel cron: verifies and repairs the webhook subscription on every account
  // without anyone opening the app. Vercel sends `authorization: Bearer $CRON_SECRET`.
  if (path == 'cron/accounts' && method == 'GET') {
    const secret = process.env.CRON_SECRET
    if (!secret || (request.headers.get('authorization') || '') != `Bearer ${secret}`) throw new HttpError(401, 'unauthorized')
    await cleanUploads()
    return allAccountsHealth()
  }
  // Database scheduler (supabase/scheduler.sql): sends the delayed answers that are due.
  if (['cron/jobs', 'cron/threads'].includes(path) && method == 'POST') {
    const secret = process.env.JOB_RUNNER_SECRET
    if (!secret || !safeEqual(request.headers.get('authorization') || '', `Bearer ${secret}`)) throw new HttpError(401, 'unauthorized')
    return path == 'cron/threads' ? pollReplies() : runDueJobs()
  }
  if (path == 'instagram/callback' && method == 'GET') {
    await rateLimit(`ip:${clientIp(request)}:callback`, CALLBACK_LIMIT)
    return instagramCallback(url)
  }
  if (path == 'threads/callback' && method == 'GET') {
    await rateLimit(`ip:${clientIp(request)}:callback`, CALLBACK_LIMIT)
    return threadsCallback(url)
  }
  if (path == 'facebook/callback' && method == 'GET') {
    await rateLimit(`ip:${clientIp(request)}:callback`, CALLBACK_LIMIT)
    return facebookCallback(url)
  }
  if (path == 'youtube/callback' && method == 'GET') {
    await rateLimit(`ip:${clientIp(request)}:callback`, CALLBACK_LIMIT)
    return youtubeCallback(url)
  }

  for (const [routeMethod, pattern, handler, activity] of routes) {
    const found = routeMethod == method && match(pattern, path)
    if (!found) continue
    const user = await requireUser(request)
    const bucket = `${routeMethod} ${pattern}`
    await rateLimit(`user:${user.id}:${LIMITS[bucket] ? bucket : 'default'}`, LIMITS[bucket] || LIMITS.default)
    const body = ['POST', 'PUT'].includes(method) ? await request.json().catch(() => ({})) : {}
    if (!activity) return handler(user, body, url, found.id)
    const [module, action] = activity
    try {
      const response = await handler(user, body, url, found.id)
      await logActivity(user.id, request, { module, action })
      return response
    } catch (error) {
      await logActivity(user.id, request, { module, action, status: 'failed', error: error.message })
      throw error
    }
  }
  throw new HttpError(404, 'not found')
}

async function entry(request) {
  try {
    return await handle(request)
  } catch (error) {
    if (!(error instanceof HttpError)) console.error(error)
    return json({ error: error instanceof HttpError ? error.message : 'something went wrong' }, error.status || 500)
  }
}

export const GET = entry
export const HEAD = entry
export const POST = entry
export const PUT = entry
export const DELETE = entry

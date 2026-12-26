import { HttpError, env } from './http.js'
import { db } from './db.js'
import { decrypt, encrypt } from './crypto.js'

const HOST = 'https://graph.threads.com'
const API = `${HOST}/v1.0`
const DAY = 86400000
export const SCOPES = 'threads_basic,threads_content_publish,threads_read_replies,threads_manage_replies'
export const MAX_TEXT = 500

const bearer = (token) => ({ authorization: `Bearer ${token}` })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Threads counts an emoji as its UTF-8 bytes and everything else as one character.
export const textLength = (text) => [...String(text)].reduce((sum, char) => sum + (/\p{Extended_Pictographic}/u.test(char) ? Buffer.byteLength(char) : 1), 0)

async function call(url, { timeout = 15000, secrets = [], ...options } = {}) {
  let response
  try {
    response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeout) })
  } catch {
    // The original error may contain the full URL, including credentials.
    throw new HttpError(502, 'Threads did not answer')
  }
  const data = await response.json().catch(() => ({}))
  if (response.ok) return data
  const error = data.error || {}
  let message = String(error.message || data.error_message || response.status)
  for (const value of [...secrets, options.headers?.authorization?.slice(7)].filter(Boolean)) message = message.replaceAll(value, '[redacted]')
  message = message.replace(/https?:\/\/\S+/g, '[redacted URL]')
  throw new HttpError(400, `Threads error${error.code ? ` ${error.code}` : ''}: ${message}${error.code === 190 ? '; please connect again' : ''}`)
}

export function authorizeUrl(redirectUri, state) {
  return `https://threads.com/oauth/authorize?${new URLSearchParams({ client_id: env('THREADS_APP_ID'), redirect_uri: redirectUri, scope: SCOPES, response_type: 'code', state })}`
}

const expiry = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) throw new HttpError(502, 'invalid Threads token response')
  return new Date(Date.now() + seconds * 1000).toISOString()
}

export async function connect(code, redirectUri) {
  const secret = env('THREADS_APP_SECRET')
  const secrets = [secret, code]
  const short = await call(`${HOST}/oauth/access_token`, {
    method: 'POST', secrets,
    body: new URLSearchParams({ client_id: env('THREADS_APP_ID'), client_secret: secret, grant_type: 'authorization_code', redirect_uri: redirectUri, code }),
  })
  if (!short.access_token) throw new HttpError(502, 'invalid Threads token response')
  const long = await call(`${HOST}/access_token?${new URLSearchParams({ grant_type: 'th_exchange_token', client_secret: secret, access_token: short.access_token })}`, { secrets: [...secrets, short.access_token] })
  if (!long.access_token) throw new HttpError(502, 'invalid Threads token response')
  // The token response gives the id as a number too large for JavaScript; the profile gives it as text.
  const me = await call(`${API}/me?fields=id,username,name,threads_profile_picture_url`, { headers: bearer(long.access_token) })
  if (typeof me.id !== 'string' || !/^\d+$/.test(me.id) || !me.username) throw new HttpError(502, 'invalid Threads profile response')
  return {
    platform_user_id: me.id, username: me.username, name: me.name || '', picture: me.threads_profile_picture_url || '',
    access_token_encrypted: encrypt(long.access_token), token_expires_at: expiry(long.expires_in),
  }
}

// Tokens last 60 days and are renewed in their last 30. The update only lands on
// the token it started from, so a reconnect in the meantime always wins.
export async function accountToken(account) {
  const left = new Date(account.token_expires_at).getTime() - Date.now()
  if (!(left > 0)) throw new HttpError(400, 'Threads access expired; please connect again')
  const token = decrypt(account.access_token_encrypted)
  if (left > 30 * DAY) return token
  try {
    const fresh = await call(`${HOST}/refresh_access_token?${new URLSearchParams({ grant_type: 'th_refresh_token', access_token: token })}`, { secrets: [token] })
    if (!fresh.access_token) return token
    const changes = { access_token_encrypted: encrypt(fresh.access_token), token_expires_at: expiry(fresh.expires_in) }
    const { data, error } = await db().from('accounts').update(changes).eq('id', account.id).eq('access_token_encrypted', account.access_token_encrypted).select('id')
    if (error || !data?.length) return token
    Object.assign(account, changes)
    return fresh.access_token
  } catch (error) {
    console.warn('Threads token not renewed', error.message)
    return token
  }
}

const post = async (account, path, body) =>
  call(`${API}/${path}`, { method: 'POST', headers: bearer(await accountToken(account)), body: new URLSearchParams(body) })

// Same steps as Instagram: a container, wait for processing, then publish.
export async function createContainer(account, fields) {
  if (textLength(fields.text || '') > MAX_TEXT) throw new HttpError(400, 'a Threads post holds 500 characters at most')
  const { id } = await post(account, `${account.platform_user_id}/threads`, fields)
  if (!/^\d+$/.test(String(id || ''))) throw new HttpError(502, 'Threads did not accept the post')
  return String(id)
}

export async function containerStatus(account, id) {
  const result = await call(`${API}/${encodeURIComponent(id)}?fields=status,error_message`, { headers: bearer(await accountToken(account)) })
  return { code: String(result.status || ''), detail: String(result.error_message || '') }
}

export async function publishContainer(account, id) {
  return String((await post(account, `${account.platform_user_id}/threads_publish`, { creation_id: id })).id || '')
}

export async function mediaPermalink(account, id) {
  return String((await call(`${API}/${encodeURIComponent(id)}?fields=permalink`, { headers: bearer(await accountToken(account)), timeout: 5000 })).permalink || '')
}

// Answers a post or a reply. Text is ready within seconds, so waiting here is fine.
export async function replyTo(account, id, text, { wait = 1500 } = {}) {
  const container = await createContainer(account, { media_type: 'TEXT', text, reply_to_id: String(id) })
  for (let attempt = 0; attempt < 8; attempt++) {
    const { code, detail } = await containerStatus(account, container)
    if (code === 'FINISHED') return publishContainer(account, container)
    if (code === 'ERROR' || code === 'EXPIRED') throw new HttpError(400, `Threads could not send the reply${detail ? `: ${detail}` : ''}`)
    await sleep(wait)
  }
  throw new HttpError(502, 'Threads took too long to prepare the reply')
}

export async function hideReply(account, id) {
  return post(account, `${encodeURIComponent(id)}/manage_reply`, { hide: 'true' })
}

export async function listThreads(account, limit = 25) {
  const { data } = await call(`${API}/${account.platform_user_id}/threads?fields=id,text,media_type,timestamp&limit=${limit}`, { headers: bearer(await accountToken(account)) })
  return Array.isArray(data) ? data : []
}

export async function postText(account, id) {
  return String((await call(`${API}/${encodeURIComponent(id)}?fields=text`, { headers: bearer(await accountToken(account)), timeout: 4000 })).text || '')
}

// Newest top-level replies of one post, without the ones the account wrote itself.
export async function listReplies(account, id) {
  const { data } = await call(`${API}/${encodeURIComponent(id)}/replies?fields=id,text,username,timestamp,is_reply_owned_by_me&reverse=true`, { headers: bearer(await accountToken(account)) })
  return (Array.isArray(data) ? data : []).filter((item) => !item.is_reply_owned_by_me && item.username !== account.username)
}

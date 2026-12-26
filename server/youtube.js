import { HttpError, env } from './http.js'
import { decrypt, encrypt } from './crypto.js'

const API = 'https://www.googleapis.com/youtube/v3'
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3/videos'
const TOKEN = 'https://oauth2.googleapis.com/token'
// Covers uploading, reading comments and answering them.
export const SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl'
const CHUNK = 16 * 1024 * 1024 // YouTube wants multiples of 256 KB
export const MAX_TITLE = 100

// Errors keep Google's own text, but never a token or an address that carries one.
async function send(url, { timeout = 15000, secrets = [], ok = [], ...options } = {}) {
  let response
  try {
    response = await fetch(url, { redirect: 'manual', ...options, signal: AbortSignal.timeout(timeout) })
  } catch {
    throw new HttpError(502, 'YouTube did not answer')
  }
  if (response.ok || ok.includes(response.status)) return response
  const { error, error_description: detail } = await response.json().catch(() => ({}))
  if (error === 'invalid_grant' || response.status === 401) throw new HttpError(400, 'YouTube access expired; please connect again')
  let message = String(error?.message || detail || error || response.status).replace(/<[^>]*>/g, '')
  for (const value of [...secrets, options.headers?.authorization?.slice(7)].filter(Boolean)) message = message.replaceAll(value, '[redacted]')
  throw new HttpError(response.status >= 500 ? 502 : 400, `YouTube error: ${message.replace(/https?:\/\/\S+/g, '[redacted URL]')}`)
}

export function authorizeUrl(redirectUri, state) {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: env('YOUTUBE_CLIENT_ID'), redirect_uri: redirectUri, response_type: 'code', scope: SCOPE, state,
    // Only this pair always returns a refresh token, also on a second connection.
    access_type: 'offline', prompt: 'consent',
  })}`
}

async function grant(fields) {
  const secret = env('YOUTUBE_CLIENT_SECRET')
  const response = await send(TOKEN, { method: 'POST', secrets: [secret, fields.code, fields.refresh_token], body: new URLSearchParams({ client_id: env('YOUTUBE_CLIENT_ID'), client_secret: secret, ...fields }) })
  const data = await response.json().catch(() => ({}))
  if (!data.access_token) throw new HttpError(502, 'invalid YouTube token response')
  return data
}

export async function connect(code, redirectUri) {
  const data = await grant({ grant_type: 'authorization_code', code, redirect_uri: redirectUri })
  if (!String(data.scope || '').split(' ').includes(SCOPE)) throw new HttpError(400, 'YouTube access was not granted; please connect again and tick the permission')
  if (!data.refresh_token) throw new HttpError(400, 'YouTube did not allow lasting access; please connect again')
  const response = await send(`${API}/channels?part=snippet&mine=true`, { headers: { authorization: `Bearer ${data.access_token}` } })
  const channel = (await response.json()).items?.[0]
  if (!/^UC[\w-]{22}$/.test(channel?.id || '')) throw new HttpError(400, 'this Google account has no YouTube channel')
  const { title = '', customUrl = '', thumbnails } = channel.snippet || {}
  return {
    platform_user_id: channel.id, username: customUrl.replace(/^@/, '') || title, name: title, picture: thumbnails?.default?.url || '',
    access_token_encrypted: encrypt(data.refresh_token),
    // Only set while the Google app is in testing: access then ends after seven days.
    token_expires_at: data.refresh_token_expires_in > 0 ? new Date(Date.now() + data.refresh_token_expires_in * 1000).toISOString() : null,
  }
}

// The stored token only buys access tokens, which last an hour and stay in memory.
const cache = new Map()
export async function accountToken(account) {
  if (account.token_expires_at && !(new Date(account.token_expires_at) > new Date())) throw new HttpError(400, 'YouTube access expired; please connect again')
  const stored = account.access_token_encrypted
  const known = cache.get(stored)
  if (known?.until > Date.now()) return known.token
  const data = await grant({ grant_type: 'refresh_token', refresh_token: decrypt(stored) })
  cache.set(stored, { token: data.access_token, until: Date.now() + ((data.expires_in || 3600) - 300) * 1000 })
  return data.access_token
}

async function api(account, method, path, query, body, options = {}) {
  const headers = { authorization: `Bearer ${await accountToken(account)}`, ...(body && { 'content-type': 'application/json' }) }
  const response = await send(`${API}/${path}?${new URLSearchParams(query)}`, { method, headers, ...(body && { body: JSON.stringify(body) }), ...options })
  return response.status === 204 ? {} : response.json().catch(() => ({}))
}

export const titleOf = (caption) => caption.trim().split('\n')[0].trim()

// Opens an upload for a private video. Its address allows writing to the
// channel, so it is stored encrypted. Without a file sent, no video exists yet.
export async function startUpload(account, caption) {
  const response = await send(`${UPLOAD}?uploadType=resumable&part=snippet,status`, {
    method: 'POST',
    headers: { authorization: `Bearer ${await accountToken(account)}`, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'video/*' },
    body: JSON.stringify({ snippet: { title: titleOf(caption), description: caption }, status: { privacyStatus: 'private' } }),
  })
  const address = response.headers.get('location') || ''
  if (!address.startsWith('https://www.googleapis.com/upload/')) throw new HttpError(502, 'YouTube did not open the upload')
  return encrypt(address)
}

async function range(source, from, to) {
  let response
  try {
    response = await fetch(source, { headers: { range: `bytes=${from}-${to}` }, signal: AbortSignal.timeout(20000) })
    if (response.status !== 206) throw new Error(String(response.status))
    return { bytes: await response.arrayBuffer(), total: Number(response.headers.get('content-range')?.split('/')[1]) }
  } catch {
    throw new HttpError(502, 'the stored video could not be read')
  }
}

// Sends as much of the file as fits before `until`. YouTube itself knows how far
// it got, so a later call simply goes on. Returns the video id once complete.
export async function continueUpload(account, upload, source, until) {
  const address = decrypt(upload)
  const authorization = `Bearer ${await accountToken(account)}`
  const { total } = await range(source, 0, 0)
  if (!(total > 0)) throw new HttpError(502, 'the stored video could not be read')
  const put = async (contentRange, body) => {
    const response = await send(address, { method: 'PUT', headers: { authorization, 'content-range': contentRange }, body, ok: [308], timeout: 30000, secrets: [address] })
    if (response.status !== 308) {
      const { id } = await response.json().catch(() => ({}))
      if (!id) throw new HttpError(502, 'YouTube did not confirm the video')
      return { id }
    }
    return { sent: Number(response.headers.get('range')?.split('-')[1] ?? -1) + 1 }
  }
  let state = await put(`bytes */${total}`)
  while (!state.id && Date.now() < until) {
    const last = Math.min(state.sent + CHUNK, total) - 1
    const { bytes } = await range(source, state.sent, last)
    state = await put(`bytes ${state.sent}-${last}/${total}`, bytes)
  }
  return state.id || ''
}

async function video(account, id, part) {
  const item = (await api(account, 'GET', 'videos', { part, id })).items?.[0]
  if (!item) throw new HttpError(400, 'the video is no longer on YouTube')
  return item
}

export async function containerStatus(account, id) {
  const { status = {} } = await video(account, id, 'status')
  if (['failed', 'rejected', 'deleted'].includes(status.uploadStatus)) return { code: 'ERROR', detail: `YouTube refused the video (${status.rejectionReason || status.failureReason || status.uploadStatus})` }
  if (status.privacyStatus === 'public') return { code: 'PUBLISHED', detail: '' }
  return { code: status.uploadStatus === 'processed' ? 'FINISHED' : 'IN_PROGRESS', detail: '' }
}

// An update replaces the whole status, so the channel's own choices are sent along.
export async function publishContainer(account, id) {
  const { status = {} } = await video(account, id, 'status')
  const keep = Object.fromEntries(['embeddable', 'license', 'publicStatsViewable', 'selfDeclaredMadeForKids', 'containsSyntheticMedia'].filter((key) => key in status).map((key) => [key, status[key]]))
  const updated = await api(account, 'PUT', 'videos', { part: 'status' }, { id, status: { ...keep, privacyStatus: 'public' } })
  if (updated.status?.privacyStatus !== 'public') throw new HttpError(502, 'YouTube did not confirm the post')
  return id
}

export const mediaPermalink = async (_account, id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`
export const commentOnMedia = (account, videoId, text) => api(account, 'POST', 'commentThreads', { part: 'snippet' }, { snippet: { videoId, topLevelComment: { snippet: { textOriginal: text } } } })
export const replyToComment = (account, parentId, text) => api(account, 'POST', 'comments', { part: 'snippet' }, { snippet: { parentId, textOriginal: text } })
export const hideComment = (account, id) => api(account, 'POST', 'comments/setModerationStatus', { id, moderationStatus: 'heldForReview' })
export const mediaCaption = async (account, id) => String((await video(account, id, 'snippet')).snippet?.description || '').slice(0, 2200)

// Every channel has a playlist of its uploads, named after the channel id.
export async function listMedia(account) {
  const { items } = await api(account, 'GET', 'playlistItems', { part: 'snippet', maxResults: 50, playlistId: `UU${account.platform_user_id.slice(2)}` })
  return (items || []).map(({ snippet }) => ({ id: snippet.resourceId.videoId, caption: snippet.title, timestamp: snippet.publishedAt }))
}

// Newest comments on all videos, without the ones the channel wrote itself.
export async function listComments(account) {
  const { items } = await api(account, 'GET', 'commentThreads', { part: 'snippet', maxResults: 50, order: 'time', textFormat: 'plainText', allThreadsRelatedToChannelId: account.platform_user_id })
  return (items || []).map((item) => item.snippet.topLevelComment)
    .filter(({ snippet }) => snippet.authorChannelId?.value !== account.platform_user_id)
    .map(({ id, snippet }) => ({ id, postId: snippet.videoId || '', text: snippet.textDisplay, username: String(snippet.authorDisplayName || '').replace(/^@/, ''), timestamp: snippet.publishedAt }))
}

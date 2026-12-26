import { HttpError, env } from './http.js'
import { decrypt, encrypt } from './crypto.js'
import { metaCall } from './metacall.js'

const API = 'https://graph.facebook.com/v27.0'
const UPLOAD = 'https://rupload.facebook.com/video-upload/v27.0'
// What a prepared post waits as: an uploaded video, or the ids of hidden photos.
const REEL = 'reel:'
const PHOTOS = 'photos:'
const call = metaCall('Facebook')
const bearer = (token) => ({ authorization: `Bearer ${token}` })
const validId = (value) => typeof value === 'string' && /^\d+$/.test(value)
const node = (id) => encodeURIComponent(id)

function app() {
  const config = { id: env('META_APP_ID'), secret: env('META_APP_SECRET'), configId: env('FACEBOOK_LOGIN_CONFIG_ID') }
  if (!validId(config.id) || !validId(config.configId)) throw new HttpError(500, 'invalid Meta app or login configuration ID')
  return config
}

export function authorizeUrl(redirectUri, state) {
  const { id, configId } = app()
  return `https://www.facebook.com/dialog/oauth?${new URLSearchParams({ client_id: id, config_id: configId, redirect_uri: redirectUri, response_type: 'code', state })}`
}

// Every Page the person shared, each with its own token.
export async function connect(code, redirectUri) {
  const { id, secret } = app()
  const secrets = [secret, code]
  const { access_token: token, expires_in: seconds } = await call(`${API}/oauth/access_token?${new URLSearchParams({ client_id: id, client_secret: secret, code, redirect_uri: redirectUri })}`, { secrets })
  if (!token) throw new HttpError(502, 'invalid Facebook token response')
  const list = async (edge) => (await call(`${API}/me/${edge}?fields=id,name,username,access_token,picture{url}&limit=100`, { headers: bearer(token) })).data || []
  let pages = await list('accounts')
  if (!pages.length) pages = await list('assigned_pages')
  if (!pages.length) throw new HttpError(400, 'no Facebook Pages were shared; please connect again')
  return pages.map((page) => {
    if (!validId(page.id) || !page.name || !page.access_token) throw new HttpError(400, 'Facebook did not give access to this Page; please connect again')
    return {
      platform_user_id: page.id, username: page.username || page.name, name: page.name, picture: page.picture?.data?.url || '',
      access_token_encrypted: encrypt(page.access_token), token_expires_at: seconds > 0 ? new Date(Date.now() + seconds * 1000).toISOString() : null,
    }
  })
}

export function accountToken(account) {
  if (account.token_expires_at && !(new Date(account.token_expires_at) > new Date())) throw new HttpError(400, 'Facebook access expired; please connect again')
  return decrypt(account.access_token_encrypted)
}

const get = (account, path, options) => call(`${API}/${path}`, { headers: bearer(accountToken(account)), ...options })
const post = (account, path, body) =>
  call(`${API}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...bearer(accountToken(account)) }, body: JSON.stringify(body) })

// Meta delivers a field only when both the app and the Page subscribe to it.
export async function subscribeApp(callbackUrl) {
  const { id, secret } = app()
  const options = { headers: bearer(`${id}|${secret}`), secrets: [secret] }
  const { data } = await call(`${API}/${id}/subscriptions`, options)
  const current = (data || []).find((item) => item.object === 'page')
  if (current?.active && current.callback_url === callbackUrl && (current.fields || []).some((field) => (field.name || field) === 'feed')) return
  const token = env('META_VERIFY_TOKEN')
  await call(`${API}/${id}/subscriptions`, {
    ...options, method: 'POST', secrets: [secret, token],
    body: new URLSearchParams({ object: 'page', callback_url: callbackUrl, fields: 'feed', include_values: 'true', verify_token: token }),
  })
}

const subscribedFields = async (account) =>
  ((await get(account, `${account.platform_user_id}/subscribed_apps`)).data || []).find((item) => String(item.id) === env('META_APP_ID'))?.subscribed_fields || []

// Subscribes the Page when needed and proves it by reading back.
export async function subscribePage(account) {
  let fields = await subscribedFields(account)
  if (fields.includes('feed')) return { fields, repaired: false }
  await post(account, `${account.platform_user_id}/subscribed_apps`, { subscribed_fields: ['feed'] })
  fields = await subscribedFields(account)
  if (!fields.includes('feed')) throw new HttpError(400, 'Facebook did not confirm the comment subscription')
  return { fields, repaired: true }
}

// Uploads the files ahead of time. The post itself is only created when it is
// due: Facebook refuses to publish a hidden post afterwards (error 10).
export async function createDraft(account, { text, images = [], video }) {
  const page = account.platform_user_id
  if (video) {
    const { video_id: id } = await post(account, `${page}/video_reels`, { upload_phase: 'start' })
    if (!validId(String(id || ''))) throw new HttpError(502, 'Facebook did not accept the video')
    // Facebook fetches the file itself. A slow answer is fine: the status tells when it is done.
    await call(`${UPLOAD}/${id}`, { method: 'POST', headers: { authorization: `OAuth ${accountToken(account)}`, file_url: video }, timeout: 30000 })
      .catch((error) => { if (error.status !== 502) throw error })
    return REEL + id
  }
  const photos = await Promise.all(images.map((url) => post(account, `${page}/photos`, { url, published: false })))
  return PHOTOS + photos.map((photo) => photo.id).join(',')
}

const done = (phase) => String(phase?.status || '').startsWith('complete')

export async function containerStatus(account, id) {
  // Nothing to look up for photos: after a lost answer the owner is asked to check the Page.
  if (id.startsWith(PHOTOS)) return { code: 'FINISHED', detail: '' }
  const { status = {} } = await get(account, `${node(id.slice(REEL.length))}?fields=status`)
  const phases = [status.uploading_phase, status.processing_phase, status.publishing_phase]
  const failure = phases.find((phase) => phase?.error || phase?.errors?.length || phase?.status === 'error')
  if (failure || ['error', 'expired', 'upload_failed'].includes(status.video_status)) return { code: 'ERROR', detail: String(failure?.error?.message || failure?.errors?.[0]?.message || 'Facebook could not process the video') }
  if (done(status.publishing_phase) || status.publishing_phase?.status === 'in_progress') return { code: 'PUBLISHED', detail: '' }
  return { code: done(status.uploading_phase) ? 'FINISHED' : 'IN_PROGRESS', detail: '' }
}

export async function publishContainer(account, id, text) {
  if (id.startsWith(PHOTOS)) {
    const photos = id.slice(PHOTOS.length).split(',').filter(Boolean)
    const created = await post(account, `${account.platform_user_id}/feed`, {
      published: true, ...(text && { message: text }), ...(photos.length && { attached_media: photos.map((photo) => ({ media_fbid: photo })) }),
    })
    if (!/^\d+_\d+$/.test(String(created.id || ''))) throw new HttpError(502, 'Facebook did not confirm the post')
    return created.id
  }
  const video = id.slice(REEL.length)
  await post(account, `${account.platform_user_id}/video_reels`, { video_id: video, upload_phase: 'finish', video_state: 'PUBLISHED', description: text || '' })
  // Comments name the post, not the video; without it only account-wide rules can match.
  const { post_id: postId } = await get(account, `${video}?fields=post_id`, { timeout: 5000 }).catch(() => ({}))
  return postId ? (String(postId).includes('_') ? String(postId) : `${account.platform_user_id}_${postId}`) : video
}

export async function mediaPermalink(account, id) {
  const link = String((await get(account, `${node(id)}?fields=permalink_url`, { timeout: 5000 })).permalink_url || '')
  return link.startsWith('/') ? `https://www.facebook.com${link}` : link
}

// Works for a post and for a comment: Facebook treats both the same way.
export const commentOn = (account, id, message) => post(account, `${node(id)}/comments`, { message })
export const hideComment = (account, id) => post(account, node(id), { is_hidden: true })
export const postText = async (account, id) => String((await get(account, `${node(id)}?fields=message`, { timeout: 4000 })).message || '').slice(0, 2200)

export async function listPosts(account) {
  const { data } = await get(account, `${account.platform_user_id}/published_posts?fields=id,message,created_time&limit=50`)
  return (data || []).map((item) => ({ id: item.id, caption: item.message, timestamp: item.created_time }))
}

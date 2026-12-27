import { db, check } from './db.js'
import { deleteFiles, fileUrls } from './storage.js'
import { commentOnMedia, containerStatus, continueUpload, createContainer, createDraft, isFacebook, isThreads, isYoutube, mediaPermalink, publishContainer, startUpload } from './platform.js'

const MINUTE = 60000
// Work starts early, so a video is already processed when its time comes.
const LEAD = 10 * MINUTE
const GIVE_UP = 60 * MINUTE
const UPLOAD_STEP = 15000 // sending a large video takes several short turns
const UNSURE = 'The platform did not confirm the result. Check your profile before trying again.'

const at = (time) => new Date(time).toISOString()
export const firstRun = (publishAt) => at(Math.max(Date.now(), new Date(publishAt).getTime() - LEAD))

// Saves only when nobody edited the post since it was claimed.
async function save(post, values) {
  return check(await db().from('scheduled_posts').update(values).eq('id', post.id).eq('revision', post.revision).eq('status', post.status).select().maybeSingle())
}
const fail = (post, error) => save(post, { status: 'failed', error: String(error.message || error).slice(0, 500) })

// Removes the given files, or all of the past days, that no waiting post uses any more.
async function removeUnused(paths = null) {
  if (paths && !paths.length) return
  const unused = (check(await db().rpc('unused_post_files', { p_paths: paths })) || []).map((row) => row.path)
  if (!unused.length) return
  await deleteFiles(unused)
  check(await db().from('post_uploads').delete().in('path', unused))
}

export async function cleanUploads() {
  try {
    await removeUnused()
  } catch (error) {
    console.error('upload cleanup failed', error.message)
  }
}

async function prepare(post, account) {
  if (isYoutube(account)) return save(post, { status: 'preparing', containers: [await startUpload(account, post.caption)], next_run_at: at(Date.now()) })
  const urls = await fileUrls(post.media.map((item) => item.path), 7200)
  if (post.media.some((item) => !urls[item.path])) throw new Error('a file of this post is missing')
  const alone = post.media.length <= 1
  if (isFacebook(account)) {
    const links = (type) => post.media.filter((item) => item.type == type).map((item) => urls[item.path])
    const draft = await createDraft(account, { text: post.caption, images: links('image'), video: links('video')[0] })
    return save(post, { status: 'preparing', containers: [draft], creation_id: draft, next_run_at: at(Date.now() + 10000) })
  }
  const threads = isThreads(account)
  const containers = !post.media.length ? [await createContainer(account, { media_type: 'TEXT', text: post.caption })] : await Promise.all(post.media.map((item) => {
    const url = urls[item.path]
    const video = item.type == 'video'
    const source = video ? { video_url: url } : { image_url: url }
    if (threads) return createContainer(account, { ...source, media_type: video ? 'VIDEO' : 'IMAGE', ...(alone ? { text: post.caption } : { is_carousel_item: true }) })
    if (!alone) return createContainer(account, { ...source, is_carousel_item: true, ...(video && { media_type: 'VIDEO' }) })
    if (post.kind == 'story') return createContainer(account, { ...source, media_type: 'STORIES', ...(post.mentions?.length && { user_tags: post.mentions.map((username) => ({ username })) }) })
    return createContainer(account, { ...source, caption: post.caption, ...(video && { media_type: 'REELS', share_to_feed: true }) })
  }))
  await save(post, { status: 'preparing', containers, creation_id: alone ? containers[0] : '', next_run_at: at(Date.now() + 10000) })
}

// YouTube cannot fetch a file by address, so it is sent from here, a part at a time.
async function sendVideo(post, account) {
  if (Date.now() > new Date(post.publish_at).getTime() + GIVE_UP) throw new Error('sending the video took too long')
  const path = post.media[0].path
  const url = (await fileUrls([path], 3600))[path]
  if (!url) throw new Error('a file of this post is missing')
  const id = await continueUpload(account, post.containers[0], url, Date.now() + UPLOAD_STEP)
  return save(post, { ...(id && { creation_id: id }), next_run_at: at(Date.now() + (id ? 10000 : 0)) })
}

async function waitForPlatform(post, account) {
  const states = await Promise.all((post.creation_id ? [post.creation_id] : post.containers).map((id) => containerStatus(account, id)))
  const broken = states.find((state) => ['ERROR', 'EXPIRED'].includes(state.code))
  if (broken) throw new Error(broken.detail || 'the platform could not process the file')
  if (states.some((state) => state.code != 'FINISHED')) {
    if (Date.now() > new Date(post.publish_at).getTime() + GIVE_UP) throw new Error('the platform took too long to process the file')
    return save(post, { next_run_at: at(Date.now() + 20000) })
  }
  if (!post.creation_id) {
    const creation = await createContainer(account, { media_type: 'CAROUSEL', children: post.containers.join(','), [isThreads(account) ? 'text' : 'caption']: post.caption })
    return save(post, { creation_id: creation, next_run_at: at(Date.now() + 5000) })
  }
  return save(post, { status: 'ready', next_run_at: at(Math.max(Date.now(), new Date(post.publish_at).getTime())) })
}

// The extras must never make a published post look failed.
async function finish(post, account, mediaId) {
  const notes = []
  const extra = async (label, work) => {
    try { return await work() } catch (error) { notes.push(`${label}: ${error.message}`) }
  }
  const permalink = mediaId ? (await extra('Link', () => mediaPermalink(account, mediaId))) || '' : ''
  const saved = await save(post, { status: 'published', media_id: mediaId, permalink, published_at: at(Date.now()), error: '' })
  if (!saved) return
  if (mediaId && post.kind == 'post') {
    if (post.first_comment) await extra('First comment', () => commentOnMedia(account, mediaId, post.first_comment))
    if (post.rule_id) await extra('Rule', () => attachRule(post, mediaId))
  } else if (post.first_comment || post.rule_id) notes.push(UNSURE)
  await removeUnused(post.media.map((item) => item.path)).catch((error) => console.error('post files not removed', error.message))
  if (notes.length) check(await db().from('scheduled_posts').update({ error: notes.join(' · ').slice(0, 500) }).eq('id', post.id))
}

// Copies the chosen rule onto the new post, leaving the original untouched.
async function attachRule(post, mediaId) {
  const rule = check(await db().from('rules').select('*').eq('user_id', post.user_id).eq('id', post.rule_id).maybeSingle())
  if (!rule) throw new Error('the rule no longer exists')
  const { id: _id, created_at: _created, ...copy } = rule
  check(await db().from('rules').insert({ ...copy, account_id: post.account_id, media_id: mediaId, media_label: post.caption.slice(0, 80), is_active: true }))
}

async function publish(post, account) {
  if (Date.now() > new Date(post.publish_at).getTime() + GIVE_UP) throw new Error('the scheduled time was missed by more than an hour')
  // Marked first: if the server stops right here, the post is checked, never sent again.
  const claimed = await save(post, { status: 'publishing', next_run_at: at(Date.now() + 3 * MINUTE) })
  if (!claimed) return
  let mediaId
  try {
    mediaId = await publishContainer(account, post.creation_id, post.caption)
  } catch (error) {
    return settle(claimed, account, error)
  }
  await finish(claimed, account, mediaId)
}

// Publishing did not end cleanly: ask the platform what happened instead of trying again.
async function settle(post, account, error) {
  const state = await containerStatus(account, post.creation_id).catch(() => null)
  if (state?.code == 'PUBLISHED') return finish(post, account, isYoutube(account) ? post.creation_id : '')
  return fail(post, error && error.status != 502 ? error : UNSURE)
}

export async function advance(post) {
  const account = check(await db().from('accounts').select('*').eq('id', post.account_id).maybeSingle())
  if (!account) return
  try {
    if (post.status == 'scheduled') await prepare(post, account)
    else if (post.status == 'preparing') await (isYoutube(account) && !post.creation_id ? sendVideo : waitForPlatform)(post, account)
    else if (post.status == 'ready') await publish(post, account)
    else await settle(post, account)
  } catch (error) {
    // Before publishing, a lost connection is safe to repeat a few times.
    if (error.status == 502 && post.attempts < 3 && ['scheduled', 'preparing'].includes(post.status)) await save(post, { attempts: post.attempts + 1, next_run_at: at(Date.now() + 30000) })
    else await fail(post, error)
  }
}

export async function runDuePosts(deadline) {
  let count = 0
  while (Date.now() < deadline) {
    const [post] = check(await db().rpc('claim_scheduled_post')) || []
    if (!post) break
    count++
    await advance(post).catch((error) => console.error('scheduled post failed', error.message))
  }
  return count
}

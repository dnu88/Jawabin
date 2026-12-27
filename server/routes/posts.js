import { randomUUID } from 'node:crypto'
import { HttpError, json } from '../http.js'
import { db, check } from '../db.js'
import { canPublish, isFacebook, isThreads, isYoutube } from '../platform.js'
import { MAX_TITLE, titleOf } from '../youtube.js'
import { MAX_TEXT, textLength } from '../threads.js'
import { firstRun } from '../posts.js'
import { fileUrls, maxFileBytes, uploadTarget } from '../storage.js'

const EXTENSIONS = { 'image/jpeg': 'jpg', 'video/mp4': 'mp4', 'video/quicktime': 'mov' }
const MB = 1024 * 1024
const STORY_BYTES = 100 * MB // Meta's limit for a story video
const USER_BYTES = 2048 * MB // files one user may have waiting
const MAX_ACCOUNTS = 10
const MAX_MENTIONS = 5
const EDITABLE = ['draft', 'scheduled', 'preparing', 'ready', 'failed']

const postDoc = (row, urls = {}) => ({
  _id: row.id, accountId: row.account_id, kind: row.kind, caption: row.caption, mentions: row.mentions || [], firstComment: row.first_comment, ruleId: row.rule_id || '',
  media: row.media.map((item) => ({ path: item.path, type: item.type, url: urls[item.path] || '' })),
  publishAt: row.publish_at, status: row.status, permalink: row.permalink, error: row.error,
})

export async function listPosts(user) {
  const rows = check(await db().from('scheduled_posts').select('*').eq('user_id', user.id).order('publish_at', { ascending: false }).limit(200))
  const paths = rows.filter((row) => row.status != 'published').flatMap((row) => row.media.map((item) => item.path))
  const urls = await fileUrls(paths, 3600)
  return json(rows.map((row) => postDoc(row, urls)))
}

// The browser sends the file straight to storage; this only hands out one address.
export async function createUpload(user, body) {
  const extension = EXTENSIONS[body.contentType]
  if (!extension) throw new HttpError(400, 'use a JPEG image or an MP4 or MOV video')
  const size = Number(body.size)
  if (!Number.isSafeInteger(size) || size < 1) throw new HttpError(400, 'the file is empty')
  if (size > maxFileBytes()) throw new HttpError(400, `the file is too large (${maxFileBytes() / MB} MB max)`)
  const waiting = check(await db().from('post_uploads').select('size_bytes').eq('user_id', user.id)) || []
  if (waiting.reduce((sum, row) => sum + row.size_bytes, size) > USER_BYTES) throw new HttpError(400, 'too many files are waiting (2 GB max), publish or delete some posts first')
  const target = await uploadTarget(`${user.id}/${randomUUID()}.${extension}`, body.contentType, size)
  check(await db().from('post_uploads').insert({ path: target.path, user_id: user.id, size_bytes: size }))
  return json(target)
}

async function clean(user, body) {
  const kind = body.kind == 'story' ? 'story' : 'post'
  const draft = body.draft === true
  const caption = kind == 'post' ? String(body.caption || '').trim() : ''
  const publishAt = new Date(body.publishAt)
  const paths = (Array.isArray(body.media) ? body.media : []).map((item) => String(item?.path || ''))
  if (caption.length > 2200) throw new HttpError(400, 'the caption is too long (2200 characters max)')
  if ((caption.match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) throw new HttpError(400, 'too many hashtags (30 max)')
  if (Number.isNaN(publishAt.getTime())) throw new HttpError(400, 'choose a date and time')
  if (!draft && publishAt.getTime() < Date.now() - 5 * 60000) throw new HttpError(400, 'choose a time in the future')
  if (paths.length > (kind == 'story' ? 1 : 10)) throw new HttpError(400, kind == 'story' ? 'a story holds one file' : 'a post holds 10 files at most')
  if (new Set(paths).size != paths.length) throw new HttpError(400, 'the same file was added twice')
  if (paths.length) {
    const known = check(await db().from('post_uploads').select('path, size_bytes').eq('user_id', user.id).in('path', paths))
    if (known.length != paths.length) throw new HttpError(400, 'a file is missing, please add it again')
    if (kind == 'story' && known.some((file) => file.size_bytes > STORY_BYTES)) throw new HttpError(400, 'a story video can be 100 MB at most')
  }
  const account = check(await db().from('accounts').select('*').eq('user_id', user.id).eq('id', body.accountId).maybeSingle())
  if (!account) throw new HttpError(400, 'account not found')
  if (isThreads(account)) {
    if (kind == 'story') throw new HttpError(400, 'Threads has no stories')
    if (textLength(caption) > MAX_TEXT) throw new HttpError(400, 'a Threads post holds 500 characters at most')
    if (!draft && !paths.length && !caption) throw new HttpError(400, 'write something or add a file')
  } else if (isFacebook(account)) {
    if (kind == 'story') throw new HttpError(400, 'stories are not supported for Facebook yet')
    if (paths.length > 1 && paths.some((path) => !path.endsWith('.jpg'))) throw new HttpError(400, 'a Facebook post holds images or one video, not both')
    if (!draft && !paths.length && !caption) throw new HttpError(400, 'write something or add a file')
  } else if (isYoutube(account)) {
    if (kind == 'story') throw new HttpError(400, 'YouTube has no stories')
    if (!draft && (paths.length != 1 || paths[0].endsWith('.jpg'))) throw new HttpError(400, 'YouTube needs exactly one video')
    if (!draft && !caption) throw new HttpError(400, 'YouTube needs a caption; its first line becomes the title')
    if ([...titleOf(caption)].length > MAX_TITLE) throw new HttpError(400, 'the first line is the YouTube title and holds 100 characters at most')
    if (/[<>]/.test(caption)) throw new HttpError(400, 'YouTube does not accept < or > in the text')
  } else if (!draft && !paths.length) throw new HttpError(400, 'add an image or a video')
  if (!draft && !canPublish(account)) throw new HttpError(400, 'reconnect this account to allow publishing')
  const mentions = kind == 'story' ? [...new Set((Array.isArray(body.mentions) ? body.mentions : []).map((name) => String(name).trim().replace(/^@/, '').toLowerCase()).filter(Boolean))] : []
  if (mentions.length > MAX_MENTIONS || mentions.some((name) => !/^[a-z0-9._]{1,30}$/.test(name))) throw new HttpError(400, `mention up to ${MAX_MENTIONS} Instagram usernames`)
  let ruleId = null
  if (kind == 'post' && body.ruleId) {
    const rule = check(await db().from('rules').select('id, channel').eq('user_id', user.id).eq('id', body.ruleId).maybeSingle())
    if (rule?.channel != 'comment') throw new HttpError(400, 'choose a rule for comments')
    ruleId = rule.id
  }
  return {
    account_id: account.id, kind, caption, mentions, rule_id: ruleId,
    first_comment: kind == 'post' ? String(body.firstComment || '').trim().slice(0, 1000) : '',
    media: paths.map((path) => ({ path, type: path.endsWith('.jpg') ? 'image' : 'video' })),
    publish_at: publishAt.toISOString(), status: draft ? 'draft' : 'scheduled', next_run_at: firstRun(publishAt),
    revision: randomUUID(), containers: [], creation_id: '', attempts: 0, error: '',
  }
}

// One post per account, saved together or not at all. Each then goes its own way,
// so a refusal by one platform never holds back the others.
export async function createPost(user, body) {
  const many = Array.isArray(body.accountIds)
  const ids = many ? [...new Set(body.accountIds.map(String))] : [body.accountId]
  if (!ids.length) throw new HttpError(400, 'choose at least one account')
  if (ids.length > MAX_ACCOUNTS) throw new HttpError(400, `choose ${MAX_ACCOUNTS} accounts at most`)
  const rows = []
  for (const accountId of ids) rows.push({ ...(await clean(user, { ...body, accountId })), user_id: user.id })
  const saved = check(await db().from('scheduled_posts').insert(rows).select())
  return json(many ? saved.map((row) => postDoc(row)) : postDoc(saved[0]))
}

export async function updatePost(user, body, _url, id) {
  const row = check(await db().from('scheduled_posts').update(await clean(user, body)).eq('user_id', user.id).eq('id', id).in('status', EDITABLE).select().maybeSingle())
  if (!row) throw new HttpError(409, 'this post is already being published')
  return json(postDoc(row))
}

// Removes it from Sosmio only; a published post stays on its platform.
export async function deletePost(user, _body, _url, id) {
  const row = check(await db().from('scheduled_posts').delete().eq('user_id', user.id).eq('id', id).neq('status', 'publishing').select().maybeSingle())
  if (!row) throw new HttpError(409, 'this post is already being published')
  return json({ ok: true })
}

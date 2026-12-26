import { createHash, createHmac } from 'node:crypto'
import { db, check } from './db.js'

// Files of scheduled posts live in Cloudflare R2, because Supabase's free plan
// stops at 50 MB per file. Paths starting with `r2/` are there; older ones, and
// projects without R2, use the private Supabase bucket.
const BUCKET = 'posts'
const MB = 1024 * 1024
const PREFIX = 'r2/'

function r2() {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: accessKey, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env
  return account && accessKey && secret && bucket ? { host: `${account}.r2.cloudflarestorage.com`, accessKey, secret, bucket, region: 'auto' } : null
}
export const maxFileBytes = () => (r2() ? 300 : 50) * MB

const hmac = (key, text) => createHmac('sha256', key).update(text).digest()
const encode = (text) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)

// AWS Signature Version 4 in the query string, which R2 understands.
export function presign({ host, accessKey, secret, region }, method, path, seconds, headers = {}, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const scope = `${stamp.slice(0, 8)}/${region}/s3/aws4_request`
  const signed = Object.entries({ host, ...headers }).sort(([a], [b]) => (a < b ? -1 : 1))
  const names = signed.map(([name]) => name).join(';')
  const query = Object.entries({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${accessKey}/${scope}`, 'X-Amz-Date': stamp, 'X-Amz-Expires': String(seconds), 'X-Amz-SignedHeaders': names,
  }).map(([name, value]) => `${name}=${encode(value)}`).join('&')
  const uri = path.split('/').map(encode).join('/')
  const request = [method, uri, query, ...signed.map(([name, value]) => `${name}:${value}`), '', names, 'UNSIGNED-PAYLOAD'].join('\n')
  const text = ['AWS4-HMAC-SHA256', stamp, scope, createHash('sha256').update(request).digest('hex')].join('\n')
  const key = [region, 's3', 'aws4_request'].reduce(hmac, hmac(`AWS4${secret}`, stamp.slice(0, 8)))
  return `https://${host}${uri}?${query}&X-Amz-Signature=${hmac(key, text).toString('hex')}`
}

function r2Url(method, path, seconds, headers) {
  const config = r2()
  if (!config) throw new Error('file storage is not configured')
  return presign(config, method, `/${config.bucket}/${path}`, seconds, headers)
}

// One address for exactly this file: type and size are part of the signature.
export async function uploadTarget(name, contentType, size) {
  if (r2()) return { path: PREFIX + name, url: r2Url('PUT', PREFIX + name, 3600, { 'content-length': String(size), 'content-type': contentType }) }
  const { token } = check(await db().storage.from(BUCKET).createSignedUploadUrl(name))
  return { path: name, token }
}

// Path to temporary address; a file Supabase no longer has gets none.
export async function fileUrls(paths, seconds) {
  const urls = Object.fromEntries(paths.filter((path) => path.startsWith(PREFIX)).map((path) => [path, r2Url('GET', path, seconds)]))
  const rest = paths.filter((path) => !path.startsWith(PREFIX))
  const files = rest.length ? check(await db().storage.from(BUCKET).createSignedUrls(rest, seconds)) : []
  for (const file of files) if (file.signedUrl) urls[file.path] = file.signedUrl
  return urls
}

export async function deleteFiles(paths) {
  const rest = paths.filter((path) => !path.startsWith(PREFIX))
  if (rest.length) {
    const { error } = await db().storage.from(BUCKET).remove(rest)
    if (error) throw new Error(error.message)
  }
  for (const path of paths.filter((item) => item.startsWith(PREFIX))) {
    const response = await fetch(r2Url('DELETE', path, 60), { method: 'DELETE', signal: AbortSignal.timeout(10000) })
    if (!response.ok && response.status != 404) throw new Error(`storage answered ${response.status}`)
  }
}

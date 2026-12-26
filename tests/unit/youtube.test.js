import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.stubEnv('ENCRYPTION_KEY', '11'.repeat(32))
const { decrypt, encrypt } = await import('../../server/crypto.js')
const youtube = await import('../../server/youtube.js')
const CHANNEL = `UC${'a'.repeat(22)}`
const TOKEN = { access_token: 'ACCESS', expires_in: 3600 }

let calls
const answers = (...list) => {
  calls = []
  vi.stubGlobal('fetch', async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', headers: options.headers, body: options.body })
    const next = list.shift()
    if (next instanceof Error) throw next
    if (next instanceof Response) return next
    return new Response(JSON.stringify(next))
  })
}
let count = 0
// A new stored token each time, so the in-memory access token never leaks between tests.
const account = (over = {}) => ({ platform: 'youtube', platform_user_id: CHANNEL, access_token_encrypted: encrypt(`REFRESH${count++}`), token_expires_at: null, ...over })
const reply = (status, headers, body = null) => new Response(body, { status, headers })

beforeEach(() => { for (const [name, value] of Object.entries({ ENCRYPTION_KEY: '11'.repeat(32), YOUTUBE_CLIENT_ID: 'ID', YOUTUBE_CLIENT_SECRET: 'SECRET' })) vi.stubEnv(name, value) })
afterEach(() => vi.unstubAllGlobals())

describe('connecting', () => {
  const channel = { items: [{ id: CHANNEL, snippet: { title: 'Toko', customUrl: '@toko', thumbnails: { default: { url: 'https://p' } } } }] }
  it('stores the refresh token and the end of a testing connection', async () => {
    answers({ ...TOKEN, refresh_token: 'KEEP', scope: youtube.SCOPE, refresh_token_expires_in: 604800 }, channel)
    const saved = await youtube.connect('CODE', 'https://x.id')
    expect(saved).toMatchObject({ platform_user_id: CHANNEL, username: 'toko', name: 'Toko' })
    expect(decrypt(saved.access_token_encrypted)).toBe('KEEP')
    expect(new Date(saved.token_expires_at) - Date.now()).toBeGreaterThan(6.9 * 86400000)
  })
  it('refuses a connection without the permission', async () => {
    answers({ ...TOKEN, refresh_token: 'KEEP', scope: 'openid' })
    await expect(youtube.connect('CODE', 'https://x.id')).rejects.toThrow(/not granted/)
  })
  it('asks to connect again once Google withdrew access, without repeating a secret', async () => {
    answers(reply(400, {}, JSON.stringify({ error: 'invalid_grant' })))
    await expect(youtube.accountToken(account())).rejects.toThrow(/connect again/)
    answers(reply(400, {}, JSON.stringify({ error: 'invalid_client', error_description: 'bad SECRET' })))
    await expect(youtube.accountToken(account())).rejects.toThrow('bad [redacted]')
  })
})

describe('uploading', () => {
  const MB = 1024 * 1024
  const part = (total) => reply(206, { 'content-range': `bytes 0-0/${total}` }, 'x')
  it('opens a private upload titled with the first line and hides its address', async () => {
    answers(TOKEN, reply(200, { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=1' }))
    const stored = await youtube.startUpload(account(), 'Judul\nIsi lengkap')
    expect(stored).not.toContain('upload_id')
    expect(JSON.parse(calls[1].body)).toEqual({ snippet: { title: 'Judul', description: 'Judul\nIsi lengkap' }, status: { privacyStatus: 'private' } })
  })
  it('goes on where YouTube stopped and returns the video', async () => {
    answers(TOKEN, part(20 * MB), reply(308, { range: `bytes=0-${16 * MB - 1}` }), part(20 * MB), reply(200, {}, JSON.stringify({ id: 'vid' })))
    expect(await youtube.continueUpload(account(), encrypt('https://up'), 'https://file', Date.now() + 5000)).toBe('vid')
    expect(calls[2].headers['content-range']).toBe(`bytes */${20 * MB}`)
    expect(calls[3].headers.range).toBe(`bytes=${16 * MB}-${20 * MB - 1}`)
    expect(calls[4].headers['content-range']).toBe(`bytes ${16 * MB}-${20 * MB - 1}/${20 * MB}`)
  })
  it('recognises a finished upload whose answer was lost', async () => {
    answers(TOKEN, part(5), reply(200, {}, JSON.stringify({ id: 'vid' })))
    expect(await youtube.continueUpload(account(), encrypt('https://up'), 'https://file', Date.now() + 5000)).toBe('vid')
    expect(calls).toHaveLength(3)
  })
  it('stops in time and leaves the rest for the next turn', async () => {
    answers(TOKEN, part(5), reply(308))
    expect(await youtube.continueUpload(account(), encrypt('https://up'), 'https://file', 0)).toBe('')
  })
})

describe('publishing', () => {
  it.each([
    [{ uploadStatus: 'uploaded', privacyStatus: 'private' }, 'IN_PROGRESS'],
    [{ uploadStatus: 'processed', privacyStatus: 'private' }, 'FINISHED'],
    [{ uploadStatus: 'processed', privacyStatus: 'public' }, 'PUBLISHED'],
    [{ uploadStatus: 'rejected', rejectionReason: 'length' }, 'ERROR'],
  ])('understands %j', async (status, code) => {
    answers(TOKEN, { items: [{ status }] })
    expect((await youtube.containerStatus(account(), 'vid')).code).toBe(code)
  })
  it('makes the video public and keeps the other choices of the channel', async () => {
    answers(TOKEN, { items: [{ status: { privacyStatus: 'private', embeddable: false, selfDeclaredMadeForKids: true, uploadStatus: 'processed' } }] }, { status: { privacyStatus: 'public' } })
    expect(await youtube.publishContainer(account(), 'vid')).toBe('vid')
    expect(JSON.parse(calls[2].body)).toEqual({ id: 'vid', status: { embeddable: false, selfDeclaredMadeForKids: true, privacyStatus: 'public' } })
  })
})

it('lists comments without the ones the channel wrote', async () => {
  const thread = (id, author) => ({ snippet: { topLevelComment: { id, snippet: { videoId: 'vid', textDisplay: 'harga?', authorDisplayName: '@rina', authorChannelId: { value: author }, publishedAt: '2026-12-27T00:00:00Z' } } } })
  answers(TOKEN, { items: [thread('1', 'UCother'), thread('2', CHANNEL)] })
  expect(await youtube.listComments(account())).toEqual([{ id: '1', postId: 'vid', text: 'harga?', username: 'rina', timestamp: '2026-12-27T00:00:00Z' }])
})

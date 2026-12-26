import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.stubEnv('ENCRYPTION_KEY', '11'.repeat(32))
const { decrypt, encrypt } = await import('../../server/crypto.js')
const facebook = await import('../../server/facebook.js')

let calls
const answers = (...list) => {
  calls = []
  vi.stubGlobal('fetch', async (url, options = {}) => {
    const body = options.body instanceof URLSearchParams ? Object.fromEntries(options.body) : options.body && JSON.parse(options.body)
    calls.push({ path: String(url).replace('https://graph.facebook.com/v27.0/', ''), method: options.method || 'GET', body, headers: options.headers })
    const next = list.shift()
    if (next instanceof Error) throw next
    return new Response(JSON.stringify(next))
  })
}
const page = (over = {}) => ({ platform: 'facebook', platform_user_id: '10', access_token_encrypted: encrypt('PAGE'), token_expires_at: null, ...over })

beforeEach(() => { for (const [name, value] of Object.entries({ ENCRYPTION_KEY: '11'.repeat(32), META_APP_ID: '99', META_APP_SECRET: 'SECRET', FACEBOOK_LOGIN_CONFIG_ID: '7', META_VERIFY_TOKEN: 'VERIFY' })) vi.stubEnv(name, value) })
afterEach(() => vi.unstubAllGlobals())

it('keeps the token of each Page, not the one of the person', async () => {
  answers({ access_token: 'USER', expires_in: 5183944 }, { data: [{ id: '10', name: 'Toko', access_token: 'PAGE', picture: { data: { url: 'https://p' } } }] })
  const [saved] = await facebook.connect('CODE', 'https://x.id')
  expect(saved).toMatchObject({ platform_user_id: '10', username: 'Toko', picture: 'https://p' })
  expect(decrypt(saved.access_token_encrypted)).toBe('PAGE')
})
it('refuses an expired connection', () => {
  expect(() => facebook.accountToken(page({ token_expires_at: '2020-01-01T00:00:00Z' }))).toThrow(/connect again/)
})

describe('posting', () => {
  it('uploads images hidden and creates the post only when it is due', async () => {
    answers({ id: '1' }, { id: '2' })
    const draft = await facebook.createDraft(page(), { text: 'Halo', images: ['https://a', 'https://b'] })
    expect(draft).toBe('photos:1,2')
    expect(calls.map((call) => call.path)).toEqual(['10/photos', '10/photos'])
    expect(calls[0].body).toEqual({ url: 'https://a', published: false })
    answers({ id: '10_5' })
    expect(await facebook.publishContainer(page(), draft, 'Halo')).toBe('10_5')
    expect(calls[0]).toMatchObject({ path: '10/feed', body: { published: true, message: 'Halo', attached_media: [{ media_fbid: '1' }, { media_fbid: '2' }] } })
  })
  it('posts plain text without touching Facebook beforehand', async () => {
    answers({ id: '10_6' })
    const draft = await facebook.createDraft(page(), { text: 'Halo' })
    expect(calls).toHaveLength(0)
    await facebook.publishContainer(page(), draft, 'Halo')
    expect(calls[0].body).toEqual({ published: true, message: 'Halo' })
  })
  it('never claims an unconfirmed post went out', async () => {
    answers({})
    await expect(facebook.publishContainer(page(), 'photos:', 'Halo')).rejects.toMatchObject({ status: 502 })
    expect((await facebook.containerStatus(page(), 'photos:')).code).toBe('FINISHED')
  })
  it('lets Facebook fetch a video, even when that answer is slow', async () => {
    answers({ video_id: '77' }, new Error('timeout'))
    expect(await facebook.createDraft(page(), { video: 'https://v' })).toBe('reel:77')
    expect(calls[1].headers).toEqual({ authorization: 'OAuth PAGE', file_url: 'https://v' })
  })
  it.each([
    [{ uploading_phase: { status: 'in_progress' } }, 'IN_PROGRESS'],
    [{ uploading_phase: { status: 'complete' }, publishing_phase: { status: 'not_started' } }, 'FINISHED'],
    [{ uploading_phase: { status: 'complete' }, publishing_phase: { status: 'in_progress' } }, 'PUBLISHED'],
    [{ processing_phase: { status: 'not_started', error: { message: 'too small' } } }, 'ERROR'],
  ])('understands video status %j', async (status, code) => {
    answers({ status })
    expect((await facebook.containerStatus(page(), 'reel:77')).code).toBe(code)
  })
  it('publishes a video with its text and returns the post behind it', async () => {
    answers({ success: true }, { post_id: '88' })
    expect(await facebook.publishContainer(page(), 'reel:77', 'Halo')).toBe('10_88')
    expect(calls[0].body).toEqual({ video_id: '77', upload_phase: 'finish', video_state: 'PUBLISHED', description: 'Halo' })
  })
})

describe('comment subscription', () => {
  it('leaves a working app subscription alone and never repeats a secret', async () => {
    answers({ data: [{ object: 'instagram', active: true }, { object: 'page', active: true, callback_url: 'https://cb', fields: [{ name: 'feed' }] }] })
    await facebook.subscribeApp('https://cb')
    expect(calls).toHaveLength(1)
    answers({ data: [{ object: 'instagram', active: true }] }, { success: true })
    await facebook.subscribeApp('https://cb')
    expect(calls[1].body).toMatchObject({ object: 'page', fields: 'feed', callback_url: 'https://cb' })
  })
  it('proves the Page subscription by reading it back', async () => {
    answers({ data: [] }, { success: true }, { data: [{ id: '99', subscribed_fields: ['feed'] }] })
    expect(await facebook.subscribePage(page())).toEqual({ fields: ['feed'], repaired: true })
    answers({ data: [] }, { success: true }, { data: [] })
    await expect(facebook.subscribePage(page())).rejects.toThrow(/did not confirm/)
  })
})

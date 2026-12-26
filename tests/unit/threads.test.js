import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ updates: [], rows: [{ id: 'a' }] }))
vi.mock('../../server/db.js', () => ({
  db: () => ({ from: () => ({ update: (row) => { state.updates.push(row); const q = { eq: () => q, select: async () => ({ data: state.rows }) }; return q } }) }),
}))
vi.stubEnv('ENCRYPTION_KEY', '11'.repeat(32))
const { decrypt, encrypt } = await import('../../server/crypto.js')
const threads = await import('../../server/threads.js')

let calls
const answers = (...list) => {
  calls = []
  vi.stubGlobal('fetch', async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', body: options.body && Object.fromEntries(options.body), auth: options.headers?.authorization })
    const next = list.shift()
    if (next instanceof Error) throw next
    // Threads answers carry a `status` field of their own, so only wrapped ones set the HTTP code.
    return new Response(JSON.stringify(next.body ?? next), { status: next.body ? next.status : 200 })
  })
}
const account = (days = 50) => ({ id: 'a', platform_user_id: '123', username: 'toko', access_token_encrypted: encrypt('TOKEN'), token_expires_at: new Date(Date.now() + days * 86400000).toISOString() })

beforeEach(() => {
  Object.assign(state, { updates: [], rows: [{ id: 'a' }] })
  vi.stubEnv('ENCRYPTION_KEY', '11'.repeat(32)); vi.stubEnv('THREADS_APP_ID', '99'); vi.stubEnv('THREADS_APP_SECRET', 'SECRET')
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('counts an emoji as its bytes', () => {
  expect(threads.textLength('Halo')).toBe(4)
  expect(threads.textLength('Hé😀')).toBe(6)
})

describe('connecting', () => {
  it('takes the id from the profile, where it is exact', async () => {
    answers({ access_token: 'SHORT', user_id: 1 }, { access_token: 'LONG', expires_in: 5183944 }, { id: '17841405793187218999', username: 'toko' })
    const saved = await threads.connect('CODE', 'https://sosmio.my.id/api/threads/callback')
    expect(saved).toMatchObject({ platform_user_id: '17841405793187218999', username: 'toko' })
    expect(decrypt(saved.access_token_encrypted)).toBe('LONG')
    expect(calls[2].auth).toBe('Bearer LONG')
  })
  it('never repeats a secret in an error', async () => {
    answers({ status: 400, body: { error_message: 'bad CODE for SECRET at https://graph.threads.com/x?y' } })
    await expect(threads.connect('CODE', 'https://x.id')).rejects.toThrow('bad [redacted] for [redacted] at [redacted URL]')
  })
})

describe('token', () => {
  it('is used as it is while it has more than 30 days left', async () => {
    answers()
    expect(await threads.accountToken(account())).toBe('TOKEN')
    expect(calls).toHaveLength(0)
  })
  it('is renewed near its end, and an older token survives a failed renewal', async () => {
    answers({ access_token: 'NEW', expires_in: 5183944 })
    expect(await threads.accountToken(account(10))).toBe('NEW')
    expect(state.updates).toHaveLength(1)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    answers(new Error('down'))
    expect(await threads.accountToken(account(10))).toBe('TOKEN')
  })
  it('asks for a new connection once expired', async () => {
    await expect(threads.accountToken(account(-1))).rejects.toThrow(/connect again/)
  })
})

describe('replies', () => {
  it('waits for the container before publishing', async () => {
    answers({ id: '7' }, { status: 'IN_PROGRESS' }, { status: 'FINISHED' }, { id: '8' })
    expect(await threads.replyTo(account(), '55', 'Halo', { wait: 0 })).toBe('8')
    expect(calls[0].body).toEqual({ media_type: 'TEXT', text: 'Halo', reply_to_id: '55' })
    expect(calls[3]).toMatchObject({ url: 'https://graph.threads.com/v1.0/123/threads_publish', body: { creation_id: '7' } })
  })
  it('does not publish a rejected reply or send one that is too long', async () => {
    answers({ id: '7' }, { status: 'ERROR', error_message: 'UNKNOWN' })
    await expect(threads.replyTo(account(), '55', 'Halo', { wait: 0 })).rejects.toThrow(/UNKNOWN/)
    expect(calls).toHaveLength(2)
    answers()
    await expect(threads.replyTo(account(), '55', 'x'.repeat(501))).rejects.toThrow(/500/)
    expect(calls).toHaveLength(0)
  })
  it('leaves out what the account wrote itself', async () => {
    answers({ data: [{ id: '1', username: 'rina' }, { id: '2', username: 'toko' }, { id: '3', username: 'x', is_reply_owned_by_me: true }] })
    expect((await threads.listReplies(account(), '55')).map((item) => item.id)).toEqual(['1'])
  })
})

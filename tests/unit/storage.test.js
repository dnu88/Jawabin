import { afterEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ removed: [] }))
vi.mock('../../server/db.js', () => ({
  check: ({ data }) => data,
  db: () => ({ storage: { from: () => ({
    createSignedUploadUrl: async () => ({ data: { token: 'tok' } }),
    createSignedUrls: async (paths) => ({ data: paths.map((path) => ({ path, signedUrl: path == 'gone.jpg' ? null : `https://supabase/${path}` })) }),
    remove: async (paths) => { state.removed.push(...paths); return {} },
  }) } }),
}))
const { deleteFiles, fileUrls, maxFileBytes, presign, uploadTarget } = await import('../../server/storage.js')

const useR2 = () => Object.entries({ R2_ACCOUNT_ID: 'acc', R2_ACCESS_KEY_ID: 'key', R2_SECRET_ACCESS_KEY: 'secret', R2_BUCKET: 'sosmio' }).forEach(([name, value]) => vi.stubEnv(name, value))
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); state.removed = [] })

it('signs exactly like the example in the AWS documentation', () => {
  const config = { host: 'examplebucket.s3.amazonaws.com', accessKey: 'AKIAIOSFODNN7EXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1' }
  expect(presign(config, 'GET', '/test.txt', 86400, {}, new Date('2013-05-24T00:00:00Z'))).toContain('X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404')
})

describe('with R2', () => {
  it('allows 300 MB and signs the type and size of the upload', async () => {
    useR2()
    expect(maxFileBytes()).toBe(300 * 1024 * 1024)
    const { path, url } = await uploadTarget('u/1.mp4', 'video/mp4', 9)
    expect(path).toBe('r2/u/1.mp4')
    expect(url).toMatch(/^https:\/\/acc\.r2\.cloudflarestorage\.com\/sosmio\/r2\/u\/1\.mp4\?/)
    expect(new URL(url).searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;content-type;host')
  })
  it('keeps serving and deleting older Supabase files', async () => {
    useR2()
    const fetch = vi.fn(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)
    const urls = await fileUrls(['old.jpg', 'gone.jpg', 'r2/new.mp4'], 60)
    expect(urls['old.jpg']).toBe('https://supabase/old.jpg')
    expect(urls['gone.jpg']).toBeUndefined()
    expect(urls['r2/new.mp4']).toContain('r2.cloudflarestorage.com')
    await deleteFiles(['old.jpg', 'r2/new.mp4'])
    expect(state.removed).toEqual(['old.jpg'])
    expect(fetch.mock.calls[0][1].method).toBe('DELETE')
  })
  it('reports a refused delete, so the file is tried again later', async () => {
    useR2()
    vi.stubGlobal('fetch', async () => new Response(null, { status: 403 }))
    await expect(deleteFiles(['r2/new.mp4'])).rejects.toThrow(/403/)
  })
})

it('falls back to Supabase and 50 MB without R2', async () => {
  for (const name of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']) vi.stubEnv(name, '')
  expect(maxFileBytes()).toBe(50 * 1024 * 1024)
  expect(await uploadTarget('u/1.mp4', 'video/mp4', 9)).toEqual({ path: 'u/1.mp4', token: 'tok' })
})

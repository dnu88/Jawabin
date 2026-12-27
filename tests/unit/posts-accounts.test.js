import { beforeEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ inserts: [] }))
const accounts = { ig: { id: 'ig', platform: 'instagram' }, th: { id: 'th', platform: 'threads' }, fb: { id: 'fb', platform: 'facebook' }, yt: { id: 'yt', platform: 'youtube' } }
vi.mock('../../server/instagram.js', () => ({ canPublish: () => true }))
vi.mock('../../server/db.js', () => ({
  check: ({ data }) => data,
  db: () => ({ from: (table) => {
    const filters = {}
    const q = {
      select: () => q,
      eq: (key, value) => { filters[key] = value; return q },
      in: async (_key, paths) => ({ data: paths.map((path) => ({ path, size_bytes: 1 })) }),
      maybeSingle: async () => ({ data: accounts[filters.id] || null }),
      insert: (rows) => { state.inserts.push([table, rows]); return { select: async () => ({ data: rows.map((row, index) => ({ id: `p${index}`, permalink: '', ...row })) }) } },
    }
    return q
  } }),
}))
const { createPost } = await import('../../server/routes/posts.js')

const body = (over = {}) => ({ accountIds: ['ig', 'th', 'fb'], caption: 'Halo', media: [{ path: 'u/1.jpg' }], publishAt: new Date(Date.now() + 3600000).toISOString(), ...over })
const create = async (over) => (await createPost({ id: 'u' }, body(over))).json()
beforeEach(() => { state.inserts = [] })

it('saves one post per account in a single insert, sharing the file', async () => {
  const posts = await create({ accountIds: ['ig', 'th', 'fb', 'ig'] })
  expect(posts.map((post) => post.accountId)).toEqual(['ig', 'th', 'fb'])
  expect(state.inserts).toHaveLength(1)
  const rows = state.inserts[0][1]
  expect(rows.map((row) => row.media[0].path)).toEqual(['u/1.jpg', 'u/1.jpg', 'u/1.jpg'])
  expect(new Set(rows.map((row) => row.revision)).size).toBe(3)
})
it('saves nothing when one account cannot take the post', async () => {
  await expect(create({ caption: 'x'.repeat(501) })).rejects.toThrow(/Threads/)
  await expect(create({ accountIds: ['ig', 'someone-else'] })).rejects.toThrow(/account not found/)
  await expect(create({ accountIds: [] })).rejects.toThrow(/at least one/)
  expect(state.inserts).toEqual([])
})
it('still accepts a single account from an older page', async () => {
  expect(await create({ accountIds: undefined, accountId: 'ig' })).toMatchObject({ accountId: 'ig' })
})
it('takes one titled video for YouTube and nothing else', async () => {
  const video = { accountIds: ['yt'], media: [{ path: 'u/1.mp4' }] }
  expect(await create({ ...video, caption: 'Judul\n' + 'x'.repeat(500) })).toHaveLength(1)
  await expect(create({ accountIds: ['yt'] })).rejects.toThrow(/exactly one video/)
  await expect(create({ ...video, caption: '' })).rejects.toThrow(/title/)
  await expect(create({ ...video, caption: 'x'.repeat(101) })).rejects.toThrow(/100 characters/)
  await expect(create({ ...video, caption: 'a < b' })).rejects.toThrow(/< or >/)
})
it('keeps clean usernames to mention, only for a story', async () => {
  const story = { accountIds: ['ig'], kind: 'story', mentions: ['@Toko.Contoh', 'toko.contoh', ' '] }
  expect((await create(story))[0].mentions).toEqual(['toko.contoh'])
  expect((await create({ ...story, kind: 'post' }))[0].mentions).toEqual([])
  await expect(create({ ...story, mentions: ['bukan username'] })).rejects.toThrow(/usernames/)
})

import { beforeEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ rules: [], stored: [], known: [], calls: [], replies: [], platform: 'threads' }))
vi.mock('../../server/db.js', () => ({
  check: ({ data, error }) => { if (error) throw new Error(error.message); return data },
  db: () => ({ from: (table) => {
    const q = {
      select: () => q, eq: () => q, gte: () => q, in: () => q,
      order: async () => ({ data: table == 'accounts' ? [{ id: 'a', user_id: 'u', platform: state.platform, username: 'toko', created_at: '2026-12-26T00:00:00Z' }] : state.rules }),
      limit: async () => ({ data: [] }),
      update: () => ({ eq: async () => ({ data: null }) }),
      insert: (row) => {
        const duplicate = state.known.includes(row.platform_comment_id)
        if (table == 'comments' && !duplicate) { state.stored.push(row); state.known.push(row.platform_comment_id) }
        return { select: () => ({ single: async () => (duplicate ? { error: { code: '23505' } } : { data: { id: 'c', ...row } }) }) }
      },
    }
    return q
  } }),
}))
vi.mock('../../server/instagram.js', () => ({ sendPrivateReply: async () => state.calls.push('dm') }))
vi.mock('../../server/threads.js', () => ({
  listThreads: async () => [{ id: 'p1' }], listReplies: async () => state.replies,
  replyTo: async (_account, id, text) => state.calls.push([id, text]), hideReply: async () => {}, postText: async () => '',
  createContainer: async () => '1', containerStatus: async () => ({}), publishContainer: async () => '2', mediaPermalink: async () => '',
}))
vi.mock('../../server/youtube.js', () => ({
  startUpload: async () => '', continueUpload: async () => '',
  listComments: async () => state.replies.map((item) => ({ ...item, postId: 'vid' })),
  replyToComment: async (_account, id, text) => state.calls.push(['youtube', id, text]),
}))
const { pollReplies } = await import('../../server/replypoll.js')

const rule = (over = {}) => ({ id: 'r', name: 'Harga', type: 'keyword', keywords: ['harga'], reply: 'Halo {name}', is_active: true, ...over })
const reply = (over = {}) => ({ id: '1', text: 'harga?', username: 'rina', timestamp: '2026-12-26T05:00:00+0000', ...over })
const run = async () => (await pollReplies()).json()
beforeEach(() => Object.assign(state, { rules: [rule()], stored: [], known: [], calls: [], replies: [reply()], platform: 'threads' }))

it('answers a new reply once, however often it is seen', async () => {
  expect(await run()).toEqual({ accounts: 1, replies: 1, failed: 0 })
  expect(await run()).toEqual({ accounts: 1, replies: 0, failed: 0 })
  expect(state.calls).toEqual([['1', 'Halo @rina']])
  expect(state.stored[0]).toMatchObject({ media_id: 'p1', from_username: 'rina' })
})
it('leaves replies from before the connection alone', async () => {
  state.replies = [reply({ timestamp: '2026-12-25T05:00:00+0000' })]
  await run()
  expect(state.stored).toEqual([])
})
it('stores the reply but does not answer with a rule that promises a DM', async () => {
  state.rules = [rule({ dm_reply: 'Ini link-nya' })]
  await run()
  expect(state.stored).toHaveLength(1)
  expect(state.calls).toEqual([])
})
it('answers a YouTube comment through its own connector', async () => {
  state.platform = 'youtube'
  expect(await run()).toEqual({ accounts: 1, replies: 1, failed: 0 })
  expect(state.calls).toEqual([['youtube', '1', 'Halo @rina']])
  expect(state.stored[0]).toMatchObject({ media_id: 'vid', from_username: 'rina' })
})

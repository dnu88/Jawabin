import { beforeEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ rows: {}, jobs: [], updates: [], ran: [], fail: null }))
vi.mock('../../server/db.js', () => ({
  check: ({ data, error }) => { if (error) throw new Error(error.message); return data },
  db: () => ({
    rpc: async () => ({ data: state.jobs.splice(0, 1) }),
    from: (table) => {
      const q = {
        select: () => q, eq: () => q, gte: () => q,
        maybeSingle: async () => ({ data: state.rows[table] || null }),
        limit: async () => ({ data: state.rows[table] || [] }),
        update: (row) => ({ eq: async () => { state.updates.push(row); return { data: null } } }),
      }
      return q
    },
  }),
}))
vi.mock('../../server/autoreply.js', () => ({ runCommentRule: async () => { if (state.fail) throw new Error(state.fail); state.ran.push('comment') } }))
vi.mock('../../server/chat.js', () => ({ runChatRule: async () => { state.ran.push('chat') }, remind: async (_a, _c, _r, link) => { state.ran.push(link); return true }, windowOpen: (chat) => chat?.open }))
vi.mock('../../server/posts.js', () => ({ runDuePosts: async () => 0 }))
const { runDueJobs } = await import('../../server/jobs.js')

const run = async (job) => { state.jobs = [{ id: 'j', ...job }]; return (await runDueJobs()).json() }
beforeEach(() => Object.assign(state, { updates: [], ran: [], fail: null, rows: { accounts: { id: 'a' }, rules: { is_active: true }, comments: { status: 'pending' }, chats: { id: 'ch', open: true }, messages: [] } }))

it('runs a waiting comment and a waiting DM', async () => {
  expect(await run({ comment_id: 'c' })).toMatchObject({ done: 1 })
  expect(await run({ chat_id: 'ch' })).toMatchObject({ done: 1 })
  expect(state.ran).toEqual(['comment', 'chat'])
})
it.each([
  ['the rule was switched off', { rules: { is_active: false } }, { comment_id: 'c' }],
  ['the owner already handled the comment', { comments: { status: 'resolved' } }, { comment_id: 'c' }],
  ['the owner already answered the DM', { messages: [{ id: 'm' }] }, { chat_id: 'ch' }],
  ['the 24-hour window closed', { chats: { open: false } }, { chat_id: 'ch' }],
])('skips when %s', async (_name, rows, job) => {
  Object.assign(state.rows, rows)
  expect(await run(job)).toMatchObject({ skipped: 1 })
  expect(state.ran).toEqual([])
})
it('sends a reminder although the link itself was already sent', async () => {
  state.rows.messages = [{ id: 'm' }]
  expect(await run({ chat_id: 'ch', link_id: 'l1' })).toMatchObject({ done: 1 })
  expect(state.ran).toEqual(['l1'])
})
it('records a failure and never puts the job back in the queue', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  state.fail = 'boom'
  expect(await run({ comment_id: 'c' })).toMatchObject({ failed: 1 })
  expect(state.updates).toEqual([{ status: 'failed', error: 'boom' }])
})

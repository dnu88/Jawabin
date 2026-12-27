import { beforeEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ tables: {}, id: 0 }))
vi.mock('../../server/db.js', () => ({
  check: ({ data, error }) => { if (error) throw new Error(error.message); return data },
  db: () => ({ from: (table) => {
    const rows = () => (state.tables[table] ||= [])
    const tests = []
    let result = () => rows().filter((row) => tests.every((ok) => ok(row)))
    const q = {
      select: () => q, order: () => q, limit: () => q, not: () => q,
      eq: (key, value) => { tests.push((row) => row[key] == value); return q },
      in: (key, values) => { tests.push((row) => values.includes(row[key])); return q },
      delete: () => { const find = result; result = () => { const gone = find(); state.tables[table] = rows().filter((row) => !gone.includes(row)); return gone }; return q },
      insert: (value) => { const added = [value].flat().map((row) => ({ id: `n${++state.id}`, ...row })); rows().push(...added); result = () => added; return q },
      maybeSingle: async () => ({ data: result()[0] || null }), single: async () => ({ data: result()[0] }),
      then: (resolve, reject) => Promise.resolve().then(() => ({ data: result() })).then(resolve, reject),
    }
    return q
  } }),
}))
const meta = vi.hoisted(() => ({ comments: [] }))
vi.mock('../../server/instagram.js', () => ({ unansweredComments: async () => meta.comments }))
const { answerMissed, previewMissed } = await import('../../server/routes/missed.js')
const DAY = 86400000
const comment = (id, text, age) => ({ id, text, username: 'rina', from: { id: '9' }, timestamp: new Date(Date.now() - age).toISOString() })
const rule = (over) => ({ id: 'r', user_id: 'u', name: 'Harga', is_active: true, channel: 'comment', type: 'keyword', keywords: ['harga'], exclude: [], ...over })
const preview = async (user = 'u') => (await previewMissed({ id: user }, null, new URL('https://x.id/?post=5'), 'a')).json()
const answer = async () => (await answerMissed({ id: 'u' }, { postId: '5' }, null, 'a')).json()

beforeEach(() => {
  state.tables = { accounts: [{ id: 'a', user_id: 'u', platform: 'instagram' }], rules: [rule()], comments: [], automation_jobs: [] }
  meta.comments = [comment('3', 'harga?', DAY), comment('2', 'bagus', 2 * DAY), comment('1', 'harga kak', 30 * DAY), comment('0', 'harga', 1000)]
})

it('shows what would be answered without storing anything', async () => {
  const result = await preview()
  expect(result.found).toBe(3)
  expect(result.items.map((item) => item.text)).toEqual(['harga?', 'harga kak'])
  expect(state.tables.comments).toEqual([])
  await expect(preview('other')).rejects.toMatchObject({ status: 404 })
})
it('answers oldest first with a pause in between, and only once', async () => {
  expect(await answer()).toEqual({ queued: 2, minutes: 3 })
  expect(state.tables.comments.map((row) => row.platform_comment_id)).toEqual(['1', '3'])
  const [first, second] = state.tables.automation_jobs.map((job) => new Date(job.run_at).getTime())
  expect(Math.round((second - first) / 1000)).toBe(90)
  expect((await answer()).queued).toBe(0)
})
it('leaves out comments whose promised DM Meta would refuse', async () => {
  state.tables.rules = [rule({ dm_reply: 'Ini linknya' })]
  expect((await preview()).items.map((item) => item.text)).toEqual(['harga?'])
})

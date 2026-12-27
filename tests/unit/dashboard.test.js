import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// In-memory stand-in for Supabase that understands the filters dashboard.js
// uses, so the numbers are computed from real rows instead of stubbed constants.
const state = vi.hoisted(() => ({ client: null }))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ from: (table) => state.client.from(table), auth: { getUser: async () => ({}) } }),
}))

const { getDashboard, getQueue } = await import('../../server/routes/dashboard.js')

const HOUR = 3600000
// Pinned to midday UTC: with the real clock this suite ran into the UTC date
// boundary right after midnight, where "one hour ago" is already yesterday and
// every count legitimately drops to zero.
const now = new Date('2026-11-16T12:00:00Z').getTime()

function fakeDb({ comments = [], accounts = 0, usage = [], ...tables } = {}) {
  const rows = { ...tables, comments, accounts: Array.from({ length: accounts }, (_, i) => ({ id: `a${i}`, user_id: 'user-1' })), ai_usage: usage }
  return {
    from(table) {
      const q = {
        table,
        head: false,
        filters: [],
        select(_cols, options = {}) {
          q.head = !!options.head
          return q
        },
        eq(column, value) {
          q.filters.push((row) => row[column] == value)
          return q
        },
        gte(column, value) {
          q.filters.push((row) => row[column] >= value)
          return q
        },
        lte(column, value) {
          q.filters.push((row) => row[column] <= value)
          return q
        },
        in(column, values) {
          q.filters.push((row) => values.includes(row[column]))
          return q
        },
        order: () => q,
        limit() {
          return q
        },
        then(resolve) {
          const matches = (rows[table] || []).filter((row) => q.filters.every((test) => test(row)))
          resolve({
            data: q.head ? null : matches.map((row) => ({ ...row })),
            count: q.head ? matches.length : null,
            error: null,
          })
        },
      }
      return q
    },
  }
}

const comment = (over = {}) => ({
  id: 'c',
  user_id: 'user-1',
  status: 'pending',
  replied_by: '',
  created_at: new Date(now - HOUR).toISOString(),
  ...over,
})

beforeEach(() => {
  vi.useFakeTimers({ now })
  state.client = fakeDb()
})

afterEach(() => vi.useRealTimers())

describe('GET /dashboard', () => {
  it('counts today, the last seven days and open work from real rows', async () => {
    state.client = fakeDb({
      accounts: 2,
      comments: [
        comment({ id: 'a', created_at: new Date(now - HOUR).toISOString() }),
        comment({ id: 'b', created_at: new Date(now - 3 * 24 * HOUR).toISOString() }),
        comment({ id: 'c', created_at: new Date(now - 20 * 24 * HOUR).toISOString() }),
        comment({ id: 'd', status: 'resolved', replied_by: 'rule' }),
        comment({ id: 'e', status: 'resolved', replied_by: 'manual' }),
        comment({ id: 'f', status: 'ignored' }),
      ],
    })

    const body = await (await getDashboard({ id: 'user-1' })).json()

    expect(body.commentsToday).toBe(4) // a, d, e, f dibuat satu jam lalu
    expect(body.commentsWeek).toBe(5) // semua kecuali c yang 20 hari
    expect(body.pending).toBe(3)
    expect(body.replied).toBe(2)
    expect(body.autoReplied).toBe(1)
    expect(body.autoRate).toBe(0.5)
    expect(body.accounts).toBe(2)
    expect(body.range.days).toBe(7)
  })

  it('never counts another user\'s rows', async () => {
    state.client = fakeDb({
      comments: [comment({ id: 'mine' }), comment({ id: 'theirs', user_id: 'user-2' })],
      accounts: 1,
    })
    const body = await (await getDashboard({ id: 'user-1' })).json()
    expect(body.commentsToday).toBe(1)
    expect(body.commentsWeek).toBe(1)
    expect(body.pending).toBe(1)
  })

  it('sends a user_id filter on every query', async () => {
    const seen = []
    state.client = fakeDb()
    const original = state.client.from
    state.client = {
      from(table) {
        const q = original.bind(state.client)(table)
        const eq = q.eq
        q.eq = (column, value) => {
          if (column == 'user_id') seen.push([table, value])
          return eq(column, value)
        }
        return q
      },
    }
    await getDashboard({ id: 'user-1' })
    // comments x5, accounts, ai_usage x2
    expect(seen.length).toBe(8)
    expect(seen.every(([, value]) => value == 'user-1')).toBe(true)
    expect(new Set(seen.map(([table]) => table))).toEqual(new Set(['comments', 'accounts', 'ai_usage']))
  })

  it('sums tokens for the week and for all time separately', async () => {
    state.client = fakeDb({
      usage: [
        { user_id: 'user-1', token: 100, created_at: new Date(now - HOUR).toISOString() },
        { user_id: 'user-1', token: 50, created_at: new Date(now - 3 * 24 * HOUR).toISOString() },
        { user_id: 'user-1', token: 25, created_at: new Date(now - 30 * 24 * HOUR).toISOString() },
      ],
    })
    const body = await (await getDashboard({ id: 'user-1' })).json()
    expect(body.tokensWeek).toBe(150)
    expect(body.tokensTotal).toBe(175)
  })

  it('reports zero percent when nothing has been answered yet', async () => {
    state.client = fakeDb({ comments: [comment(), comment({ id: 'b' })] })
    const body = await (await getDashboard({ id: 'user-1' })).json()
    expect(body.replied).toBe(0)
    expect(body.autoReplied).toBe(0)
    expect(body.autoRate).toBe(0)
  })

  it('rounds the auto-reply rate to three decimals', async () => {
    state.client = fakeDb({
      comments: [
        comment({ id: 'a', status: 'resolved', replied_by: 'ai' }),
        comment({ id: 'b', status: 'resolved', replied_by: 'manual' }),
        comment({ id: 'c', status: 'resolved', replied_by: 'rule' }),
      ],
    })
    const body = await (await getDashboard({ id: 'user-1' })).json()
    expect(body.autoRate).toBe(0.667)
  })
})

describe('GET /queue', () => {
  const ago = (hours) => new Date(now - hours * HOUR).toISOString()
  const chat = (over = {}) => ({ id: 'dm', user_id: 'user-1', account_id: 'a2', waiting: true, participant_username: 'rina', last_message_text: 'COD?', last_inbound_at: ago(2), accounts: { username: 'toko', platform: 'instagram' }, ...over })
  const queue = async (tables) => {
    state.client = fakeDb(tables)
    return (await getQueue({ id: 'user-1' })).json()
  }

  it('mixes comments and chats of every account, newest first', async () => {
    const { items } = await queue({
      comments: [comment({ id: 'c1', account_id: 'a1', from_username: 'budi', text: 'Ready?', created_at: ago(1) }), comment({ id: 'answered', status: 'resolved' }), comment({ id: 'theirs', user_id: 'user-2' })],
      chats: [chat(), chat({ id: 'answered', waiting: false }), chat({ id: 'closed', last_inbound_at: ago(25) }), chat({ id: 'theirs', user_id: 'user-2' })],
    })
    expect(items.map((item) => [item.kind, item._id, item.person, item.accountId])).toEqual([['comment', 'c1', 'budi', 'a1'], ['chat', 'dm', 'rina', 'a2']])
  })
  it('counts only delivered replies of the last day and the accounts of the next post', async () => {
    const log = (over) => ({ user_id: 'user-1', status: 'success', action: 'reply', created_at: ago(3), ...over })
    const post = (publish_at, status = 'scheduled') => ({ user_id: 'user-1', status, publish_at })
    const body = await queue({ contact_details: [{ user_id: 'user-1', follow_up_at: ago(1) }, { user_id: 'user-1', follow_up_at: ago(-1) }, { user_id: 'user-2', follow_up_at: ago(1) }], automation_logs: [log(), log({ status: 'failed' }), log({ action: 'hide' }), log({ created_at: ago(30) })], scheduled_posts: [post('t1'), post('t1', 'ready'), post('t2'), post('t1', 'draft')] })
    expect(body.answered).toBe(1)
    expect(body.followUps).toBe(1)
    expect(body.next).toEqual({ at: 't1', posts: 2 })
  })
})

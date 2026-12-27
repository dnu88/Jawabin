import { expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ updates: [], reacted: {} }))
vi.mock('../../server/instagram.js', () => ({ reactedByUs: async (_account, mid) => { if (mid == 'broken') throw new Error('down'); return !!state.reacted[mid] } }))
vi.mock('../../server/db.js', () => ({
  check: ({ data }) => data,
  db: () => ({ from: (table) => {
    const filters = {}
    const q = {
      select: () => q, order: () => q, eq: (key, value) => { filters[key] = value; return q },
      limit: async () => ({ data: [{ platform_message_id: filters.chat_id }] }),
      update: (values) => { q.values = values; return q },
      then: (resolve) => { if (table == 'chats') state.updates.push([filters.id, filters.user_id, q.values]); resolve({ data: [{ id: 'a' }] }) },
    }
    return q
  } }),
}))
const { finishReacted } = await import('../../server/reactions.js')

it('finishes only chats the owner reacted to, and survives an unreadable one', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  state.reacted = { hearted: true }
  const chat = (id) => ({ id, account_id: 'a', last_inbound_at: 't' })
  expect(await finishReacted({ id: 'u' }, [chat('hearted'), chat('open'), chat('broken')])).toEqual(['hearted'])
  expect(state.updates).toEqual([['hearted', 'u', { done_at: 't' }]])
})

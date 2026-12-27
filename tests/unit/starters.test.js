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
const meta = vi.hoisted(() => ({ live: [], write: null }))
vi.mock('../../server/instagram.js', () => ({
  readStarters: async () => meta.live, writeStarters: async (_account, items) => { if (meta.write) throw meta.write; meta.live = items },
}))
const { getStarters, putStarters } = await import('../../server/routes/starters.js')
const put = async (items, user = 'u') => (await putStarters({ id: user }, { items }, null, 'a')).json()
const questions = () => state.tables.conversation_starters.map((row) => row.question)

beforeEach(() => {
  state.tables = { accounts: [{ id: 'a', user_id: 'u', platform: 'instagram' }], conversation_starters: [] }
  Object.assign(meta, { live: [{ question: 'Dari app', payload: 'x' }], write: null })
})

it('names questions set elsewhere, then replaces them', async () => {
  expect((await (await getStarters({ id: 'u' }, null, null, 'a')).json()).others).toEqual(['Dari app'])
  await put([{ question: 'Ongkir?', answer: 'Gratis' }])
  await put([{ question: 'Jam buka?', answer: '9-21' }])
  expect(questions()).toEqual(['Jam buka?'])
  expect(meta.live).toEqual([{ question: 'Jam buka?', payload: `starter:${state.tables.conversation_starters[0].id}` }])
})
it('keeps the old answers when Instagram refuses the new questions', async () => {
  await put([{ question: 'Ongkir?', answer: 'Gratis' }])
  meta.write = new Error('refused')
  await expect(put([{ question: 'Baru', answer: 'x' }])).rejects.toThrow('refused')
  expect(questions()).toEqual(['Ongkir?'])
})
it('refuses unusable questions and other people\'s accounts', async () => {
  await expect(put([{ question: 'Ongkir?', answer: '' }])).rejects.toMatchObject({ status: 400 })
  await expect(put([{ question: 'x'.repeat(81), answer: 'a' }])).rejects.toMatchObject({ status: 400 })
  await expect(put(Array(5).fill({ question: 'q', answer: 'a' }))).rejects.toMatchObject({ status: 400 })
  await expect(put([], 'other')).rejects.toMatchObject({ status: 404 })
})

import { expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ messages: [] }))
vi.mock('../../server/db.js', () => ({
  check: ({ data }) => data,
  db: () => ({ from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: [...state.messages].reverse() }) }; return q } }),
}))
const { chatHistory, pickFacts } = await import('../../server/aireply.js')
const fact = (topic, content) => ({ topic, content })

it('sends every fact when they fit, and the best matches when they do not', () => {
  const rows = [fact('Alamat', 'x'.repeat(60)), fact('Ongkir', 'Gratis ongkir se-Jawa '.repeat(2)), fact('Garansi', 'y'.repeat(60))]
  expect(pickFacts(rows, 'berapa ongkir?')).toEqual(rows)
  expect(pickFacts(rows, 'berapa ongkir?', 80).map((row) => row.topic)).toEqual(['Ongkir'])
})
it('tells the conversation without failed sends or the message being answered', async () => {
  const say = (direction, text, error = '') => ({ direction, text, error })
  state.messages = [say('in', 'halo'), say('out', 'gagal', 'window'), say('out', 'Halo kak'), say('in', ''), say('in', 'berapa?')]
  expect((await chatHistory('c', 'berapa?')).map((row) => row.text)).toEqual(['halo', 'Halo kak'])
})

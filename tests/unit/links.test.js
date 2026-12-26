import { beforeEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ rpc: [], rows: [], url: null, insertError: null }))
vi.mock('../../server/db.js', () => ({
  check: ({ data, error }) => { if (error) throw new Error(error.message); return data },
  db: () => ({
    rpc: async (name, args) => { state.rpc.push([name, args]); return { data: state.url } },
    from: () => ({ insert: async (row) => { state.rows.push(row); return { error: state.insertError } } }),
  }),
}))
const { openLink, trackedUrl } = await import('../../server/links.js')

const visit = (method = 'GET', agent = 'Mozilla/5.0 Instagram') => openLink(new Request('https://sosmio.my.id/l/abcdefghijkl', { method, headers: { 'user-agent': agent } }), 'abcdefghijkl')
beforeEach(() => Object.assign(state, { rpc: [], rows: [], url: 'https://toko.id/a', insertError: null }))

it('redirects a person and counts the visit', async () => {
  const response = await visit()
  expect(response.headers.get('location')).toBe('https://toko.id/a')
  expect(state.rpc[0]).toEqual(['open_tracked_link', { p_id: 'abcdefghijkl', p_count: true }])
})
it('does not count previews, scanners or HEAD probes', async () => {
  await visit('GET', 'facebookexternalhit/1.1')
  await visit('HEAD')
  expect(state.rpc.map((call) => call[1].p_count)).toEqual([false, false])
})
it('answers 404 for an unknown or malformed link', async () => {
  state.url = null
  await expect(visit()).rejects.toMatchObject({ status: 404 })
  await expect(openLink(new Request('https://x.id'), 'https://evil.id')).rejects.toMatchObject({ status: 404 })
  expect(state.rpc).toHaveLength(1)
})
it('makes a personal link, and falls back to the original when it cannot be stored', async () => {
  const account = { id: 'a', user_id: 'u' }
  const rule = { id: 'r', link_url: 'https://toko.id/a' }
  expect(await trackedUrl(account, rule, '7')).toMatch(/^https:\/\/sosmio\.my\.id\/l\/[\w-]{12}$/)
  expect(state.rows[0]).toMatchObject({ rule_id: 'r', person_id: '7', url: 'https://toko.id/a' })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  state.insertError = { message: 'down' }
  expect(await trackedUrl(account, rule, '7')).toBe('https://toko.id/a')
})

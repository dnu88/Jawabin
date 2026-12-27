import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ contact: null, saved: [] }))
vi.mock('../../server/db.js', () => ({
  check: ({ data }) => data,
  db: () => ({ from: (table) => {
    const filters = {}
    const q = {
      select: () => q, eq: (key, value) => { filters[key] = value; return q },
      maybeSingle: async () => ({ data: state.contact && filters.user_id == state.contact.user_id && filters.person_id == state.contact.person_id ? state.contact : null }),
      upsert: async (row) => { state.saved.push(row); return {} },
      then: (resolve) => resolve({ data: table == 'accounts' && filters.user_id == 'u' ? [{ id: 'a', user_id: 'u', username: 'toko', platform: 'instagram' }] : [] }),
    }
    return q
  } }),
}))
const { readAnswer } = await import('../../server/contacts.js')
const { saveContact } = await import('../../server/routes/contacts.js')

describe('reading an answer', () => {
  it.each([
    ['email', 'emailku Rina.P+toko@Gmail.com ya kak', 'rina.p+toko@gmail.com'],
    ['email', 'rina@gmail', ''],
    ['phone', 'WA: 0812-3456 7890 kak', '081234567890'],
    ['phone', '+62 812 3456 7890', '+6281234567890'],
    ['phone', 'nggak mau, 123', ''],
    ['phone', '1234567890123456789', ''],
  ])('%s from "%s"', (kind, text, found) => expect(readAnswer(kind, text)).toBe(found))
})

describe('saving a contact', () => {
  const save = (body, user = 'u') => saveContact({ id: user }, { accountId: 'a', personId: '7', ...body })
  beforeEach(() => Object.assign(state, { saved: [], contact: { user_id: 'u', account_id: 'a', person_id: '7', username: 'rina', tags: [] } }))
  it('changes only the fields that were sent', async () => {
    await save({ stage: 'won', tags: ['VIP', 'vip ', ''] })
    expect(state.saved[0]).toMatchObject({ user_id: 'u', account_id: 'a', person_id: '7', stage: 'won', tags: ['vip'] })
    expect(Object.keys(state.saved[0])).not.toContain('email')
  })
  it('refuses unusable values and lets a field be emptied', async () => {
    await expect(save({ email: 'rina' })).rejects.toMatchObject({ status: 400 })
    await expect(save({ stage: 'x' })).rejects.toMatchObject({ status: 400 })
    await expect(save({ followUpAt: 'besok' })).rejects.toMatchObject({ status: 400 })
    await save({ email: '', followUpAt: '' })
    expect(state.saved).toEqual([expect.objectContaining({ email: '', follow_up_at: null })])
  })
  it('never writes to a person or account of someone else', async () => {
    await expect(save({ stage: 'won' }, 'other')).rejects.toMatchObject({ status: 404 })
    await expect(save({ stage: 'won', personId: '8' })).rejects.toMatchObject({ status: 404 })
    expect(state.saved).toEqual([])
  })
})

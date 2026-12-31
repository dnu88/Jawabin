import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ rules: [], logs: [], recent: [], update: null, calls: [], fail: {}, stopped: false }))

vi.mock('../../server/db.js', () => ({
  check: ({ data, error }) => { if (error) throw new Error(error.message); return data },
  db: () => ({
    from: (table) => {
      const q = {
        select: () => q, eq: () => q, gte: () => q,
        order: async () => ({ data: state.rules }),
        limit: async () => ({ data: state.recent }),
        maybeSingle: async () => ({ data: state.stopped ? { dm_stopped_at: '2026-12-30' } : null }),
        insert: async (row) => { state.logs.push(row); return {} },
        update: (row) => { state.update = { table, ...row }; return { eq: async () => ({ data: null }) } },
      }
      return q
    },
  }),
}))
vi.mock('../../server/links.js', () => ({ trackedUrl: async (_account, rule) => rule.link_url }))
vi.mock('../../server/instagram.js', () => {
  const act = (name) => async (_account, id, text, button) => {
    state.calls.push(button ? [name, id, text, button] : [name, id, text])
    if (state.fail[name]) throw new Error(state.fail[name])
  }
  return { replyToComment: act('reply'), sendPrivateReply: act('dm'), hideComment: act('hide'), mediaCaption: async () => '' }
})

const { autoReply, matchRule } = await import('../../server/autoreply.js')
const { renderTemplate } = await import('../../server/template.js')

const rule = (over = {}) => ({ id: 'r1', name: 'Harga', type: 'keyword', keywords: ['harga'], exclude: [], reply: 'Cek DM {name}', is_active: true, account_id: null, ...over })
const account = { id: 'acc-1', user_id: 'user-1' }
const comment = { id: 'c1', platform_comment_id: '99', text: 'harga?', from_id: '7', from_username: 'rina' }

beforeEach(() => Object.assign(state, { rules: [], logs: [], recent: [], update: null, calls: [], fail: {}, stopped: false }))

describe('renderTemplate', () => {
  it('fills the name and picks one variation', () => {
    expect(renderTemplate('{Hai|Halo} {name}!', { name: '@rina' }, () => 0.9)).toBe('Halo @rina!')
  })
  it('leaves no gap when the name is unknown and keeps other braces', () => {
    expect(renderTemplate('Hai {name}, cek {promo}')).toBe('Hai, cek {promo}')
  })
})

describe('matching', () => {
  it('requires the whole comment when exact match is on', () => {
    const exact = rule({ exact_match: true, keywords: ['Link'] })
    expect(matchRule([exact], { text: ' LINK ' })?.id).toBe('r1')
    expect(matchRule([exact], { text: 'minta link' })).toBeUndefined()
  })
  it.each([
    ['bisa COD kak?', true], ['cod', true], ['codnya gimana', true], ['#cod', true], ['ini barcode apa', false], ['code dong', false],
    ['harganya berapa?', true], ['berharga banget', false], ['c++ dong', true], ['bagus❤️', true], ['', false],
  ])('finds whole words only: "%s"', (text, found) => {
    expect(Boolean(matchRule([rule({ whole_word: true, keywords: ['cod', 'harga', 'c++', '❤️'] })], { text }))).toBe(found)
  })
  it('still finds a keyword anywhere for rules made before that, and applies whole words to exceptions', () => {
    expect(matchRule([rule({ keywords: ['cod'] })], { text: 'ini barcode apa' })?.id).toBe('r1')
    const picky = rule({ whole_word: true, exclude: ['cod'] })
    expect(matchRule([picky], { text: 'harga barcode' })?.id).toBe('r1')
    expect(matchRule([picky], { text: 'harga cod' })).toBeUndefined()
  })
  it('answers publicly but sends no DM to someone who asked to stop', async () => {
    Object.assign(state, { stopped: true, rules: [rule({ dm_reply: 'Ini link-nya' })] })
    await autoReply(account, comment)
    expect(state.calls.map(([name]) => name)).toEqual(['reply'])
  })
  it('checks exceptions first and lets the next rule answer', () => {
    const rules = [rule({ exclude: ['spam'] }), rule({ id: 'all', type: 'text' })]
    expect(matchRule(rules, { text: 'harga spam' })?.id).toBe('all')
    expect(matchRule(rules, { text: 'halo' })?.id).toBe('all')
  })
  it('keeps story rules away from comments, and "both" rules away from stories', () => {
    expect(matchRule([rule({ channel: 'story' })], { text: 'harga' })).toBeUndefined()
    expect(matchRule([rule({ channel: 'both' })], { text: 'harga' }, 'story')).toBeUndefined()
  })
})

describe('autoReply actions', () => {
  it('replies, sends the DM and logs both', async () => {
    state.rules = [rule({ dm_reply: 'Hai {name}, Rp50.000' })]
    await autoReply(account, comment)
    expect(state.calls).toEqual([['reply', '99', 'Cek DM @rina'], ['dm', '99', 'Hai @rina, Rp50.000']])
    expect(state.update).toMatchObject({ status: 'resolved', dm_text: 'Hai @rina, Rp50.000', error: '' })
    expect(state.logs.map((row) => [row.action, row.status])).toEqual([['reply', 'success'], ['dm', 'success']])
  })
  it('keeps the public reply when Instagram refuses the DM', async () => {
    state.rules = [rule({ dm_reply: 'x' })]
    state.fail = { dm: 'refused' }
    await autoReply(account, comment)
    expect(state.update).toMatchObject({ status: 'resolved', reply_text: 'Cek DM @rina', error: 'DM: refused' })
    expect(state.logs[1]).toMatchObject({ action: 'dm', status: 'failed', error: 'refused' })
  })
  it('hides without answering', async () => {
    state.rules = [rule({ public_reply: false, hide_comment: true })]
    await autoReply(account, comment)
    expect(state.calls).toEqual([['hide', '99', undefined]])
    expect(state.update).toMatchObject({ hidden: true, status: 'ignored' })
  })
  it('stays quiet when the person was already answered today', async () => {
    state.rules = [rule({ limit_hours: 24 })]
    state.recent = [{ action: 'reply' }]
    await autoReply(account, comment)
    expect(state.calls).toEqual([])
    expect(state.update).toBeNull()
  })
  it('counts answers, not the separate actions inside one answer', async () => {
    state.rules = [rule({ limit_hours: 1, limit_count: 2 })]
    state.recent = [{ action: 'reply' }, { action: 'dm' }]
    await autoReply(account, comment)
    expect(state.calls).toHaveLength(1)
    state.recent.push({ action: 'reply' })
    await autoReply(account, comment)
    expect(state.calls).toHaveLength(1)
  })
})

describe('phase 2', () => {
  it('prefers a rule for the post over any account-wide rule', () => {
    const rules = [rule(), rule({ id: 'post', type: 'text', media_id: 'm1' })]
    expect(matchRule(rules, { text: 'harga', media_id: 'm1' })?.id).toBe('post')
    expect(matchRule(rules, { text: 'harga', media_id: 'm2' })?.id).toBe('r1')
    expect(matchRule([rules[1]], { text: 'harga' })).toBeUndefined()
  })
  it('sends a tap button, or the link itself when there is no tap step', async () => {
    const link = { dm_reply: 'Ini', link_title: 'Buka', link_url: 'https://toko.id', public_reply: false }
    state.rules = [rule({ ...link, button_text: 'Kirim' })]
    await autoReply(account, comment)
    state.rules = [rule(link)]
    await autoReply(account, comment)
    expect(state.calls.map((call) => call[3])).toEqual([
      { type: 'postback', title: 'Kirim', payload: 'rule:r1' }, { type: 'web_url', title: 'Buka', url: 'https://toko.id' },
    ])
  })
  it('queues a delayed answer instead of sending it', async () => {
    state.rules = [rule({ delay_seconds: 60 })]
    const before = Date.now()
    await autoReply(account, comment)
    expect(state.calls).toEqual([])
    expect(state.logs[0]).toMatchObject({ rule_id: 'r1', comment_id: 'c1' })
    expect(new Date(state.logs[0].run_at) - before).toBeGreaterThanOrEqual(60000)
  })
})

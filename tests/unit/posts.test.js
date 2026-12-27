import { beforeEach, describe, expect, it, vi } from 'vitest'

// One scheduled post in memory; updates only land when revision and status match.
const state = vi.hoisted(() => ({ post: null, inserted: [], removed: [], calls: [], codes: {}, publish: null, rule: null, shared: [] }))
vi.mock('../../server/db.js', () => ({
  check: ({ data, error }) => { if (error) throw new Error(error.message); return data },
  db: () => ({
    rpc: async (_name, { p_paths: paths }) => ({ data: paths.filter((path) => !state.shared.includes(path)).map((path) => ({ path })) }),
    storage: { from: () => ({ createSignedUrls: async (paths) => ({ data: paths.map((path) => ({ path, signedUrl: `https://files/${path}` })) }), remove: async (paths) => { state.removed.push(...paths); return {} } }) },
    from: (table) => {
      const filters = {}
      let values = null
      const run = () => {
        if (table == 'accounts') return { data: { id: 'a', platform_user_id: '1', ...(state.platform && { platform: state.platform }) } }
        if (table == 'rules') return { data: state.rule }
        if (table != 'scheduled_posts' || !values) return { data: null }
        if (Object.entries(filters).some(([key, value]) => state.post[key] != value)) return { data: null }
        state.post = { ...state.post, ...values }
        return { data: { ...state.post } }
      }
      const q = {
        select: () => q, in: () => q, delete: () => q,
        eq: (key, value) => { filters[key] = value; return q },
        update: (row) => { values = row; return q },
        insert: async (row) => { state.inserted.push([table, row]); return { data: null } },
        maybeSingle: async () => run(),
        then: (resolve) => resolve(run()),
      }
      return q
    },
  }),
}))
vi.mock('../../server/instagram.js', () => ({
  createContainer: async (_a, fields) => { state.calls.push(['create', fields]); return String(100 + state.calls.length) },
  containerStatus: async (_a, id) => ({ code: state.codes[id] || state.codes.all || 'FINISHED', detail: 'bad ratio' }),
  publishContainer: async (_a, id) => { state.calls.push(['publish', id]); return state.publish() },
  mediaPermalink: async () => 'https://instagram.com/p/x',
  commentOnMedia: async (...args) => { state.calls.push(['comment', args[1], args[2]]) },
}))
vi.mock('../../server/youtube.js', () => ({
  startUpload: async (_a, caption) => { state.calls.push(['start', caption]); return 'upload' },
  continueUpload: async (_a, upload, url) => { state.calls.push(['send', upload, url]); return state.sent.shift() },
  containerStatus: async () => ({ code: state.codes.all || 'FINISHED', detail: '' }),
  publishContainer: async (_a, id) => { state.calls.push(['publish', id]); return state.publish() },
  mediaPermalink: async (_a, id) => `https://youtu.be/${id}`, commentOnMedia: async () => {},
}))
const { advance, firstRun } = await import('../../server/posts.js')

const make = (over = {}) => { state.post = { id: 'p', user_id: 'u', account_id: 'a', kind: 'post', caption: 'Halo', first_comment: '', rule_id: null, media: [{ path: 'u/1.jpg', type: 'image' }], publish_at: new Date().toISOString(), status: 'scheduled', revision: 'v1', containers: [], creation_id: '', attempts: 0, ...over } }
const step = () => advance({ ...state.post })
const published = () => state.calls.filter((call) => call[0] == 'publish')
beforeEach(() => { Object.assign(state, { inserted: [], removed: [], calls: [], codes: {}, publish: () => '555', rule: null, shared: [], platform: '', sent: [] }); make() })

describe('scheduled post', () => {
  it('goes from file to published, with first comment, rule and cleanup', async () => {
    state.rule = { id: 'r', created_at: 'x', name: 'Link', channel: 'comment', is_active: false, media_id: '' }
    make({ first_comment: '#toko', rule_id: 'r' })
    await step(); await step(); await step()
    expect(state.calls).toEqual([['create', { image_url: 'https://files/u/1.jpg', caption: 'Halo' }], ['publish', '101'], ['comment', '555', '#toko']])
    expect(state.post).toMatchObject({ status: 'published', media_id: '555', permalink: 'https://instagram.com/p/x', error: '' })
    expect(state.inserted[0]).toEqual(['rules', { name: 'Link', channel: 'comment', is_active: true, account_id: 'a', media_id: '555', media_label: 'Halo' }])
    expect(state.removed).toEqual(['u/1.jpg'])
  })
  it('keeps a file that another waiting post still needs', async () => {
    state.shared = ['u/1.jpg']
    await step(); await step(); await step()
    expect(state.post.status).toBe('published')
    expect(state.removed).toEqual([])
  })
  it('builds a carousel from finished files', async () => {
    make({ media: [{ path: '1.jpg', type: 'image' }, { path: '2.mp4', type: 'video' }] })
    await step(); await step()
    expect(state.calls[1][1]).toEqual({ video_url: 'https://files/2.mp4', is_carousel_item: true, media_type: 'VIDEO' })
    expect(state.calls[2][1]).toEqual({ media_type: 'CAROUSEL', children: state.post.containers.join(','), caption: 'Halo' })
    expect(state.post.status).toBe('preparing')
  })
  it('sends a single video as a reel and a story without caption', async () => {
    make({ media: [{ path: 'v.mp4', type: 'video' }] }); await step()
    make({ kind: 'story' }); await step()
    expect(state.calls[0][1]).toMatchObject({ media_type: 'REELS', caption: 'Halo' })
    expect(state.calls[1][1]).toEqual({ image_url: 'https://files/u/1.jpg', media_type: 'STORIES' })
    make({ kind: 'story', mentions: ['toko.contoh'] }); await step()
    expect(state.calls[2][1]).toEqual({ image_url: 'https://files/u/1.jpg', media_type: 'STORIES', user_tags: [{ username: 'toko.contoh' }] })
  })
  it('waits while Meta works, and reports what Meta rejected', async () => {
    make({ status: 'preparing', creation_id: '9' })
    state.codes.all = 'IN_PROGRESS'; await step()
    expect(state.post.status).toBe('preparing')
    state.codes.all = 'ERROR'; await step()
    expect(state.post).toMatchObject({ status: 'failed', error: 'bad ratio' })
  })
  it('never publishes twice when the answer is lost', async () => {
    make({ status: 'ready', creation_id: '9' })
    state.publish = () => { throw Object.assign(new Error('Instagram did not answer'), { status: 502 }) }
    await step()
    expect(state.post).toMatchObject({ status: 'failed', error: expect.stringContaining('Check your profile') })
    make({ status: 'ready', creation_id: '9' }); state.codes.all = 'PUBLISHED'; await step()
    expect(state.post.status).toBe('published')
    make({ status: 'publishing', creation_id: '9' }); state.codes.all = 'FINISHED'; await step()
    expect(state.post.status).toBe('failed')
    expect(published()).toHaveLength(2)
  })
  it('does not publish a version that was edited meanwhile', async () => {
    make({ status: 'ready', creation_id: '9' })
    const old = { ...state.post }
    state.post.revision = 'v2'
    await advance(old)
    expect(published()).toHaveLength(0)
  })
  it('does not publish something that is hours late', async () => {
    make({ status: 'ready', creation_id: '9', publish_at: new Date(Date.now() - 2 * 3600000).toISOString() }); await step()
    expect(published()).toHaveLength(0)
    expect(state.post.status).toBe('failed')
  })
  it('starts ten minutes early, or right away', () => {
    expect(new Date(firstRun(Date.now() + 3600000)) - Date.now()).toBeGreaterThan(49 * 60000)
    expect(new Date(firstRun(Date.now())) - Date.now()).toBeLessThan(1000)
  })
})

describe('YouTube post', () => {
  beforeEach(() => { state.platform = 'youtube'; make({ media: [{ path: 'u/1.mp4', type: 'video' }] }) })
  it('sends the video in turns, then publishes it once', async () => {
    Object.assign(state, { sent: ['', 'vid'], publish: () => 'vid' })
    await step(); await step()
    expect(state.post).toMatchObject({ status: 'preparing', creation_id: '' })
    await step(); await step(); await step()
    expect(state.post).toMatchObject({ status: 'published', media_id: 'vid', permalink: 'https://youtu.be/vid' })
    expect(state.calls.filter((call) => call[0] == 'start')).toHaveLength(1)
    expect(published()).toHaveLength(1)
  })
  it('still finds the video when the last answer was lost', async () => {
    Object.assign(state, { sent: ['vid'], publish: () => { throw Object.assign(new Error('gone'), { status: 502 }) } })
    await step(); await step(); await step()
    state.codes.all = 'PUBLISHED'
    await step()
    expect(state.post).toMatchObject({ status: 'published', permalink: 'https://youtu.be/vid' })
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A small in-memory Supabase: enough of the query builder for server/chat.js and
// the chat routes, so the filters and the duplicate-message guard are real code.
const state = vi.hoisted(() => ({ chats: [], messages: [], rules: [], failInsert: null }))

vi.mock('@supabase/supabase-js', () => {
  const list = (table) => (state[table] ||= [])
  const matches = (table, filters) =>
    list(table).filter((row) =>
      filters.every(([op, column, value]) => {
        if (op == 'eq') return String(row[column]) === String(value)
        if (op == 'gte') return String(row[column] || '') >= String(value)
        if (op == 'in') return value.includes(row[column])
        return true
      }),
    )
    const from = (table) => {
    const q = { table, filters: [], payload: null, mode: 'select', limit: null, range: null, head: false, wantCount: false }
    const op = () => {
      if (q.mode == 'insert' || q.mode == 'upsert') {
        if (state.failInsert && q.mode == 'insert' && table == 'messages' && state.failInsert(q.payload)) {
          return { data: null, error: { code: '08006', message: 'connection failure' } }
        }
        if (q.mode == 'insert' && table == 'messages' && q.payload.platform_message_id) {
          const seen = list(table).some((row) => row.platform_message_id === q.payload.platform_message_id)
          if (seen) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } }
        }
        if (q.mode == 'upsert') {
          const existing = list(table).find(
            (row) => String(row.account_id) === String(q.payload.account_id) && String(row.platform_chat_id) === String(q.payload.platform_chat_id),
          )
          if (existing) {
            Object.assign(existing, q.payload)
            return { data: existing, error: null }
          }
        }
        const row = { id: `${table}-${list(table).length + 1}`, unread: 0, created_at: new Date().toISOString(), ...q.payload }
        list(table).push(row)
        return { data: row, error: null }
      }
      if (q.mode == 'update') {
        const rows = matches(table, q.filters)
        for (const row of rows) Object.assign(row, q.payload)
        return { data: rows, error: null }
      }
      if (q.mode == 'delete') {
        const rows = matches(table, q.filters)
        state[table] = list(table).filter((row) => !rows.includes(row))
        return { data: rows, error: null }
      }
      const rows = matches(table, q.filters)
      let page = rows
      if (q.range) page = rows.slice(q.range[0], q.range[1] + 1)
      if (q.limit) page = page.slice(0, q.limit)
      return { data: q.head ? null : page, count: q.head || q.wantCount ? rows.length : null, error: null }
    }
    const api = {
      select: (_cols, options = {}) => {
        q.head = !!options.head
        q.wantCount = !!options.count
        return api
      },
      insert: (rows) => {
        q.mode = 'insert'
        q.payload = rows
        return api
      },
      upsert: (row) => {
        q.mode = 'upsert'
        q.payload = row
        return api
      },
      update: (row) => {
        q.mode = 'update'
        q.payload = row
        return api
      },
      delete: () => {
        q.mode = 'delete'
        return api
      },
      eq: (column, value) => {
        q.filters.push(['eq', column, value])
        return api
      },
      gte: (column, value) => {
        q.filters.push(['gte', column, value])
        return api
      },
      in: (column, values) => {
        q.filters.push(['in', column, values])
        return api
      },
      order: () => api,
      range: (from, to) => {
        q.range = [from, to]
        return api
      },
      limit: (n) => {
        q.limit = n
        return api
      },
      maybeSingle: async () => {
        const result = op()
        return { data: q.mode == 'select' ? (result.data || [])[0] || null : result.data || null, error: result.error || null }
      },
      single: async () => {
        const result = op()
        if (result.error) return { data: null, error: result.error }
        return { data: q.mode == 'select' ? (result.data || [])[0] || null : result.data || null, error: null }
      },
      then: (resolve) => Promise.resolve(resolve(op())),
    }
    return api
  }
  return { createClient: () => ({ from }), auth: { getUser: async () => ({}) } }
})

vi.mock('../../server/ai.js', () => ({ generate: vi.fn(), loadSettings: vi.fn(), logUsage: vi.fn() }))
const followsAccount = vi.hoisted(() => vi.fn())
vi.mock('../../server/instagram.js', () => ({ followsAccount: (...args) => followsAccount(...args), sendMessage: vi.fn(), participantUsername: vi.fn() }))

const { participantUsername, sendMessage } = await import('../../server/instagram.js')
const { generate, loadSettings, logUsage } = await import('../../server/ai.js')
const { WINDOW_MS, MAX_TEXT_BYTES, textBytes, receiveMessage, receivePostback, remind, windowOpen } = await import('../../server/chat.js')
const { getChat, listChats, sendChatMessage } = await import('../../server/routes/chats.js')

const HOUR = 3600000
const account = { id: 'acc-1', user_id: 'user-1', platform: 'instagram', platform_user_id: '17841400000000000' }
const user = { id: 'user-1' }

const keywordRule = (over = {}) => ({
  id: 'r1',
  user_id: 'user-1',
  account_id: null,
  name: 'DM COD',
  type: 'keyword',
  channel: 'chat',
  keywords: ['cod'],
  reply: 'Bisa kak, COD tersedia.',
  prompt: '',
  is_active: true,
  ...over,
})

const inbound = (over = {}) => ({
  sender: { id: 'igsid-9' },
  recipient: { id: '17841400000000000' },
  timestamp: Date.now(),
  message: { mid: 'mid-1', text: 'Bisa COD?' },
  ...over,
})

beforeEach(() => {
  state.chats = []
  state.messages = []
  state.rules = []
  state.contact_details = []
  state.failInsert = null
  vi.resetAllMocks()
  sendMessage.mockResolvedValue({ message_id: 'sent-1' })
  loadSettings.mockResolvedValue({ type: 'gemini', model: 'm', token: 't' })
  generate.mockResolvedValue({ text: 'Balasan AI', tokens: 12, request: {}, response: {} })
})

describe('windowOpen', () => {
  it('is open inside 24 hours and closed after it', () => {
    expect(windowOpen({ last_inbound_at: new Date(Date.now() - 23 * HOUR).toISOString() })).toBe(true)
    expect(windowOpen({ last_inbound_at: new Date(Date.now() - 25 * HOUR).toISOString() })).toBe(false)
  })

  it('is closed when the person never wrote to us', () => {
    expect(windowOpen({})).toBe(false)
    expect(windowOpen(null)).toBe(false)
  })

  it('uses 24 hours exactly, not a rounded day', () => {
    expect(WINDOW_MS).toBe(86400000)
    expect(windowOpen({ last_inbound_at: new Date(Date.now() - (WINDOW_MS - 60000)).toISOString() })).toBe(true)
    expect(windowOpen({ last_inbound_at: new Date(Date.now() - (WINDOW_MS + 60000)).toISOString() })).toBe(false)
  })
})

describe('receiveMessage', () => {
  it('stores the DM, counts it as unread and answers it with a chat rule', async () => {
    state.rules = [keywordRule()]
    const result = await receiveMessage(account, inbound())

    expect(result.replied).toBe(true)
    expect(state.chats).toHaveLength(1)
    expect(state.chats[0]).toMatchObject({ user_id: 'user-1', account_id: 'acc-1', platform_chat_id: 'igsid-9', unread: 1 })
    expect(state.messages.map((row) => row.direction)).toEqual(['in', 'out'])
    expect(state.messages[1]).toMatchObject({ text: 'Bisa kak, COD tersedia.', replied_by: 'rule' })
    expect(sendMessage).toHaveBeenCalledWith(account, 'igsid-9', 'Bisa kak, COD tersedia.')
  })

  it('reuses the existing conversation instead of creating a second one', async () => {
    state.rules = [keywordRule()]
    await receiveMessage(account, inbound({ message: { mid: 'mid-1', text: 'Bisa COD?' } }))
    await receiveMessage(account, inbound({ message: { mid: 'mid-2', text: 'COD ke Bali?' } }))
    expect(state.chats).toHaveLength(1)
    expect(state.chats[0].unread).toBe(2)
  })

  it('names the sender once, after the reply went out', async () => {
    state.rules = [keywordRule()]
    participantUsername.mockImplementation(async () => {
      expect(sendMessage).toHaveBeenCalledTimes(1)
      return 'rina.pembeli'
    })
    await receiveMessage(account, inbound())
    expect(state.chats[0].participant_username).toBe('rina.pembeli')
    await receiveMessage(account, inbound({ message: { mid: 'mid-2', text: 'halo' } }))
    expect(participantUsername).toHaveBeenCalledTimes(1)
  })

  it('keeps the message and the reply when the name lookup fails', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    state.rules = [keywordRule()]
    participantUsername.mockRejectedValue(new Error('User consent is required'))
    expect((await receiveMessage(account, inbound())).replied).toBe(true)
    expect(state.messages).toHaveLength(2)
    spy.mockRestore()
  })

  it('stops automatic DMs after STOP and starts again after MULAI', async () => {
    state.rules = [keywordRule(), keywordRule({ id: 'r2', type: 'text', keywords: [], reply: 'Halo' })]
    const say = async (mid, text) => (await receiveMessage(account, inbound({ message: { mid, text } }))).replied
    expect(await say('m1', 'jangan stop dulu')).toBe(true)
    expect(await say('m2', 'Berhenti!')).toBe(false)
    expect(await say('m3', 'bisa cod?')).toBe(false)
    expect(sendMessage).toHaveBeenCalledTimes(1)
    expect(state.messages.filter((row) => row.direction == 'in')).toHaveLength(3)
    expect(await say('m4', 'MULAI')).toBe(true)
    expect(await say('m5', 'bisa cod?')).toBe(true)
  })

  it('ignores a delivery Meta sent twice', async () => {
    state.rules = [keywordRule()]
    await receiveMessage(account, inbound())
    const again = await receiveMessage(account, inbound())
    expect(again.duplicate).toBe(true)
    expect(state.messages).toHaveLength(2) // satu masuk, satu balasan
    expect(sendMessage).toHaveBeenCalledTimes(1)
  })

  it('never answers our own outgoing echo', async () => {
    state.rules = [keywordRule()]
    const result = await receiveMessage(account, inbound({ sender: { id: '17841400000000000' } }))
    expect(result.ignored).toBe(true)
    expect(state.messages).toHaveLength(0)
  })

  it('does not answer with a comment-only rule', async () => {
    state.rules = [keywordRule({ channel: 'comment' })]
    const result = await receiveMessage(account, inbound())
    expect(result.replied).toBe(false)
    expect(state.messages).toHaveLength(1)
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('answers with AI and records the usage as a chat', async () => {
    state.rules = [keywordRule({ type: 'ai', keywords: [], prompt: 'Toko buka 09.00-21.00' })]
    await receiveMessage(account, inbound())
    expect(logUsage).toHaveBeenCalledWith('user-1', 'chat', expect.objectContaining({ text: 'Balasan AI' }))
    expect(state.messages[1]).toMatchObject({ text: 'Balasan AI', replied_by: 'ai' })
  })

  it('gives the AI the facts for this account and the conversation so far', async () => {
    state.rules = [keywordRule({ type: 'ai', keywords: [], prompt: 'Ramah' })]
    state.knowledge = [
      { user_id: 'user-1', account_id: null, topic: 'Ongkir', content: 'Gratis se-Jawa' },
      { user_id: 'user-1', account_id: 'acc-2', topic: 'Rahasia', content: 'akun lain' },
      { user_id: 'user-2', account_id: null, topic: 'Asing', content: 'orang lain' },
    ]
    await receiveMessage(account, inbound())
    const [, prompt] = generate.mock.calls.at(-1)
    expect(prompt.system).toContain('- Ongkir: Gratis se-Jawa')
    expect(prompt.system).not.toMatch(/akun lain|orang lain/)
    state.knowledge = []
  })
  it('keeps a failed automatic reply visible in the thread', async () => {
    state.rules = [keywordRule()]
    sendMessage.mockRejectedValueOnce(new Error('Instagram error: outside window'))
    const result = await receiveMessage(account, inbound())
    expect(result.replied).toBe(false)
    const failed = state.messages.find((row) => row.direction == 'out')
    expect(failed.error).toMatch(/outside window/)
  })

  // Storage errors must reach the webhook (500, Meta retries); anything after
  // the inbound row is stored must not, so a retry can never send twice.
  it('throws when the inbound message cannot be stored, without answering', async () => {
    state.rules = [keywordRule()]
    state.failInsert = (row) => row.direction == 'in'
    await expect(receiveMessage(account, inbound())).rejects.toMatchObject({ status: 500 })
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('does not throw after the reply was sent, even if recording it fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    state.rules = [keywordRule()]
    state.failInsert = (row) => row.direction == 'out'
    const result = await receiveMessage(account, inbound())
    expect(result.replied).toBe(false)
    expect(sendMessage).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0]).toBe('message reply failed')
    // A retry of the same delivery is a duplicate and does not send again.
    state.failInsert = null
    expect((await receiveMessage(account, inbound())).duplicate).toBe(true)
    expect(sendMessage).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })

  // The following shapes are the ones Meta documents for messaging webhooks.
  describe('when Meta reports a message this account sent', () => {
    const echo = (mid = 'mid-echo') => ({ sender: { id: account.platform_user_id }, recipient: { id: 'igsid-9' }, timestamp: Date.now(), message: { mid, text: 'Bisa kak', is_echo: true } })
    beforeEach(() => {
      state.sent_messages = []
      vi.spyOn(globalThis, 'setTimeout').mockImplementation((run) => run())
    })
    afterEach(() => vi.restoreAllMocks())

    it('ignores what Sosmio sent itself, also when our note arrives late', async () => {
      globalThis.setTimeout.mockImplementationOnce((run) => { state.sent_messages.push({ mid: 'mid-echo' }); run() })
      expect((await receiveMessage(account, echo())).ignored).toBe(true)
      expect(state.chats).toHaveLength(0)
    })
    it('steps back for an hour when the owner typed it in Instagram', async () => {
      state.rules = [keywordRule()]
      await receiveMessage(account, inbound())
      expect((await receiveMessage(account, echo())).takenOver).toBe(true)
      expect(state.messages.at(-1)).toMatchObject({ direction: 'out', replied_by: 'manual', text: 'Bisa kak' })
      expect(new Date(state.chats[0].paused_until) - Date.now()).toBeGreaterThan(59 * 60000)
      const next = await receiveMessage(account, inbound({ message: { mid: 'mid-2', text: 'COD ke Bali?' } }))
      expect(next.replied).toBe(false)
      expect(sendMessage).toHaveBeenCalledTimes(1)
      state.chats[0].paused_until = new Date(Date.now() - 1000).toISOString()
      expect((await receiveMessage(account, inbound({ message: { mid: 'mid-3', text: 'COD?' } }))).replied).toBe(true)
    })
  })

  it('ignores the test message you send to yourself (is_self)', async () => {
    const result = await receiveMessage(account, inbound({ message: { mid: 'mid-self', text: 'tes', is_self: true } }))
    expect(result.ignored).toBe(true)
    expect(state.messages).toHaveLength(0)
  })

  it('removes a stored message when Meta reports it deleted', async () => {
    state.rules = [keywordRule()]
    await receiveMessage(account, inbound({ message: { mid: 'mid-gone', text: 'salah kirim' } }))
    expect(state.messages.filter((row) => row.direction == 'in')).toHaveLength(1)

    const result = await receiveMessage(account, inbound({ message: { mid: 'mid-gone', is_deleted: true } }))
    expect(result.deleted).toBe(true)
    expect(state.messages.filter((row) => row.direction == 'in')).toHaveLength(0)
  })

  it('stores an attachments-only message without asking a rule to answer it', async () => {
    state.rules = [keywordRule()]
    const result = await receiveMessage(
      account,
      inbound({ message: { mid: 'mid-media', attachments: [{ type: 'image', payload: { url: 'https://example.test/a.jpg' } }] } }),
    )
    expect(result.replied).toBe(false)
    expect(state.messages).toHaveLength(1)
    expect(state.messages[0]).toMatchObject({ direction: 'in', text: '' })
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('ignores an unsupported message that has no text', async () => {
    const result = await receiveMessage(account, inbound({ message: { mid: 'mid-unsup', is_unsupported: true } }))
    expect(result.ignored).toBe(true)
    expect(state.messages).toHaveLength(0)
  })

  it('measures the text limit in UTF-8 bytes, not characters', () => {
    expect(MAX_TEXT_BYTES).toBe(1000)
    expect(textBytes('a')).toBe(1)
    expect(textBytes('🤔')).toBe(4)
    expect(textBytes('a'.repeat(1000))).toBe(1000)
  })
})

describe('chat routes', () => {
  const seedChat = (over = {}) => {
    state.chats.push({
      id: 'chat-1',
      user_id: 'user-1',
      account_id: 'acc-1',
      platform: 'instagram',
      platform_chat_id: 'igsid-9',
      participant_id: 'igsid-9',
      last_inbound_at: new Date(Date.now() - HOUR).toISOString(),
      last_message_at: new Date(Date.now() - HOUR).toISOString(),
      last_message_text: 'Bisa COD?',
      unread: 2,
      accounts: { id: 'acc-1', username: 'toko.contoh', picture: '', platform: 'instagram' },
      ...over,
    })
  }

  it('lists conversations with the reply window already resolved', async () => {
    seedChat()
    seedChat({ id: 'chat-2', platform_chat_id: 'igsid-8', last_inbound_at: new Date(Date.now() - 30 * HOUR).toISOString() })
    const body = await (await listChats(user, {}, new URL('https://x/api/chats'))).json()
    expect(body.docs).toHaveLength(2)
    expect(body.docs.find((doc) => doc._id == 'chat-1').canReply).toBe(true)
    expect(body.docs.find((doc) => doc._id == 'chat-2').canReply).toBe(false)
    expect(body.totalPages).toBe(1)
  })

  it('refuses a conversation that belongs to somebody else', async () => {
    seedChat({ user_id: 'user-2' })
    await expect(getChat(user, {}, null, 'chat-1')).rejects.toThrowError(/conversation not found/)
  })

  it('returns the thread oldest first and clears the unread badge', async () => {
    seedChat()
    state.messages = [
      { id: 'm2', user_id: 'user-1', chat_id: 'chat-1', direction: 'in', text: 'kedua', created_at: '2026-01-02T00:00:00Z' },
      { id: 'm1', user_id: 'user-1', chat_id: 'chat-1', direction: 'in', text: 'pertama', created_at: '2026-01-01T00:00:00Z' },
    ]
    const body = await (await getChat(user, {}, null, 'chat-1')).json()
    expect(body.messages.map((message) => message.text)).toEqual(['pertama', 'kedua'])
    expect(body.chat.unread).toBe(0)
    expect(state.chats[0].unread).toBe(0)
  })

  it('fills in a missing name when an older conversation is opened', async () => {
    seedChat()
    participantUsername.mockResolvedValue('rina.pembeli')
    const body = await (await getChat(user, {}, null, 'chat-1')).json()
    expect(body.chat.participant).toBe('rina.pembeli')
    expect(state.chats[0].participant_username).toBe('rina.pembeli')
  })

  it('rejects an empty message', async () => {
    seedChat()
    await expect(sendChatMessage(user, { text: '   ' }, null, 'chat-1')).rejects.toThrowError(/message is required/)
  })

  it('rejects a message over 1000 UTF-8 bytes before calling Instagram', async () => {
    seedChat()
    // 251 emoji = 1004 bytes, 251 characters: characters would have passed.
    const tooLong = '🤔'.repeat(251)
    expect(tooLong.length).toBeLessThan(1000)
    await expect(sendChatMessage(user, { text: tooLong }, null, 'chat-1')).rejects.toThrowError(/1000 bytes/)
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('refuses to send outside the 24-hour window', async () => {
    seedChat({ last_inbound_at: new Date(Date.now() - 25 * HOUR).toISOString() })
    await expect(sendChatMessage(user, { text: 'Halo' }, null, 'chat-1')).rejects.toThrowError(/24-hour reply window/)
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('sends inside the window and stores the outgoing message', async () => {
    seedChat()
    const body = await (await sendChatMessage(user, { text: '  Bisa kak  ' }, null, 'chat-1')).json()
    expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({ id: 'acc-1' }), 'igsid-9', 'Bisa kak')
    expect(body).toMatchObject({ direction: 'out', text: 'Bisa kak', repliedBy: 'manual' })
    expect(state.chats[0].last_message_text).toBe('Bisa kak')
  })
})

describe('receivePostback', () => {
  const id = '11111111-2222-4333-8444-555555555555'
  const linkRule = (over = {}) => keywordRule({ id, link_text: 'Ini link-nya {name}', link_title: 'Buka', link_url: 'https://toko.id/a', button_text: 'Kirim', ...over })
  const tap = (over = {}) => ({ sender: { id: 'igsid-9' }, timestamp: Date.now(), postback: { mid: 'tap-1', title: 'Kirim', payload: `rule:${id}` }, ...over })

  it('sends the link once, even when Meta delivers the tap twice', async () => {
    state.rules = [linkRule()]
    participantUsername.mockResolvedValue('rina')
    expect((await receivePostback(account, tap())).replied).toBe(true)
    expect((await receivePostback(account, tap())).duplicate).toBe(true)
    expect(sendMessage).toHaveBeenCalledTimes(1)
    expect(sendMessage).toHaveBeenCalledWith(account, 'igsid-9', 'Ini link-nya @rina', { type: 'web_url', title: 'Buka', url: expect.stringMatching(/^https:\/\/sosmio\.my\.id\/l\//) })
    expect(state.messages.at(-1).text).toContain('https://toko.id/a')
    expect(windowOpen(state.chats[0])).toBe(true)
  })

  it('sends nothing for a rule that is off, of another user, or an unknown button', async () => {
    state.rules = [linkRule({ is_active: false })]
    await receivePostback(account, tap())
    state.rules = [linkRule({ user_id: 'user-2' })]
    await receivePostback(account, tap({ postback: { mid: 'tap-2', title: 'Kirim', payload: `rule:${id}` } }))
    expect((await receivePostback(account, tap({ postback: { mid: 'tap-3', payload: 'other' } }))).ignored).toBe(true)
    expect(sendMessage).not.toHaveBeenCalled()
  })

  describe('when the rule asks for a follow', () => {
    const gated = () => linkRule({ require_follow: true, follow_text: 'Follow dulu ya {name}' })
    const sentButton = () => sendMessage.mock.calls.at(-1)[3]

    it('asks a non-follower, then sends the link after following and tapping again', async () => {
      state.rules = [gated()]
      participantUsername.mockResolvedValue('rina')
      followsAccount.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
      await receivePostback(account, tap())
      expect(sendMessage.mock.calls.at(-1)[2]).toBe('Follow dulu ya @rina')
      expect(sentButton()).toEqual({ type: 'postback', title: 'Kirim', payload: `rule:${id}` })
      await receivePostback(account, tap({ postback: { mid: 'tap-again', title: 'Kirim', payload: `rule:${id}` } }))
      expect(sentButton()).toMatchObject({ type: 'web_url' })
    })

    it.each([['does not say', async () => undefined], ['fails', async () => { throw new Error('down') }]])('still sends the link when Meta %s', async (_name, answer) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      state.rules = [gated()]
      followsAccount.mockImplementationOnce(answer)
      await receivePostback(account, tap())
      expect(sentButton()).toMatchObject({ type: 'web_url' })
    })
  })

  describe('when the rule asks for an email and reminds', () => {
    const rule = () => linkRule({ ask_for: 'email', ask_text: 'Emailnya apa?', ask_retry: 'Belum pas, coba lagi', remind_minutes: 60, remind_text: 'Sudah dibuka?' })
    const say = (text) => receiveMessage(account, inbound({ message: { mid: `m-${text}`, text } }))
    const last = () => sendMessage.mock.calls.at(-1)
    beforeEach(() => {
      Object.assign(state, { contact_details: [], tracked_links: [], automation_jobs: [], rules: [rule()] })
      participantUsername.mockResolvedValue('rina')
    })

    it('sends the link after a usable answer, saves it and never asks again', async () => {
      await receivePostback(account, tap())
      expect(last()[2]).toBe('Emailnya apa?')
      await say('buat apa?')
      expect(last()[2]).toBe('Belum pas, coba lagi')
      await say('oh, rina@toko.id')
      expect(last()[3]).toMatchObject({ type: 'web_url' })
      expect(state.contact_details[0]).toMatchObject({ user_id: 'user-1', person_id: 'igsid-9', email: 'rina@toko.id' })
      expect(state.automation_jobs).toEqual([expect.objectContaining({ link_id: state.tracked_links[0].id, chat_id: state.chats[0].id })])
      const sent = sendMessage.mock.calls.length
      state.rules = [rule()]
      await say('makasih')
      expect(sendMessage).toHaveBeenCalledTimes(sent)
      await receivePostback(account, tap({ postback: { mid: 'tap-2', title: 'Kirim', payload: `rule:${id}` } }))
      expect(last()[3]).toMatchObject({ type: 'web_url' })
    })
    it('gives the link after three unusable answers', async () => {
      await receivePostback(account, tap())
      for (const text of ['a', 'b', 'c']) await say(text)
      expect(last()[3]).toMatchObject({ type: 'web_url' })
      expect(state.contact_details).toEqual([])
    })
    it('leaves the answer to the owner once they took over', async () => {
      await receivePostback(account, tap())
      state.chats[0].paused_until = new Date(Date.now() + HOUR).toISOString()
      await say('rina@toko.id')
      expect(sendMessage).toHaveBeenCalledTimes(1)
    })
    it('reminds once about an unopened link, not about an opened or replaced one', async () => {
      state.contact_details = [{ user_id: 'user-1', account_id: 'acc-1', person_id: 'igsid-9', email: 'a@b.id' }]
      await receivePostback(account, tap())
      const [link] = state.tracked_links
      const go = (linkId = link.id) => remind(account, state.chats[0], state.rules[0], linkId)
      expect(await go('older')).toBe(false)
      expect(await go()).toBe(true)
      expect(last().slice(2)).toEqual(['Sudah dibuka?', { type: 'web_url', title: 'Buka', url: `https://sosmio.my.id/l/${link.id}` }])
      link.clicks = 1
      expect(await go()).toBe(false)
    })
  })
})

describe('story mentions and opening questions', () => {
  const id = '22222222-2222-4333-8444-555555555555'
  const mention = (mid = 'mid-story') => inbound({ message: { mid, attachments: [{ type: 'story_mention', payload: { url: 'https://cdn' } }] } })
  it('answers a mention only with a mention rule', async () => {
    state.rules = [keywordRule({ type: 'text', channel: 'both', keywords: [], reply: 'DM biasa' })]
    expect((await receiveMessage(account, mention())).replied).toBe(false)
    state.rules.push(keywordRule({ id: 'm', type: 'text', channel: 'mention', keywords: [], reply: 'Makasih sudah mention!' }))
    expect((await receiveMessage(account, mention('mid-story-2'))).replied).toBe(true)
    expect(sendMessage.mock.calls.at(-1)[2]).toBe('Makasih sudah mention!')
  })
  it('answers a tapped question of this account and leaves an unknown one to the owner', async () => {
    const tap = (mid, starter) => ({ sender: { id: 'igsid-9' }, timestamp: Date.now(), postback: { mid, title: 'Ongkir?', payload: `starter:${starter}` } })
    state.conversation_starters = [{ id, user_id: 'user-1', account_id: 'acc-1', question: 'Ongkir?', answer: 'Gratis se-Jawa' }]
    expect((await receivePostback(account, tap('s1', id))).replied).toBe(true)
    expect(sendMessage.mock.calls.at(-1)[2]).toBe('Gratis se-Jawa')
    expect((await receivePostback(account, tap('s1', id))).duplicate).toBe(true)
    state.conversation_starters[0].account_id = 'acc-2'
    expect((await receivePostback(account, tap('s2', id))).replied).toBe(false)
    expect(sendMessage).toHaveBeenCalledTimes(1)
  })
})

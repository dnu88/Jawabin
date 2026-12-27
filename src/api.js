// Mock backend. Same call shapes as the real API will need:
//   PUT /ai                 -> updateAi
//   GET /ai/usage/summary   -> getUsageSummary
//   GET /ai/usage           -> getUsage
// State lives in localStorage so the page behaves end to end without a server.
import { reactive } from 'vue'
import { authEnabled, saveAuthenticatedName, updatePassword } from './auth'
import { request } from './server'
import { supabase } from './supabase'

const KEY = 'jawabin-mock' // former name, kept so saved demo data survives
const VERSION = 8
export const API_BASE = 'https://api.sosmio.example'
const wait = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms))

function seedUsage() {
  const samples = [
    ['content', 'Harganya berapa kak?', 'Halo kak! Harganya Rp149.000, sudah termasuk ongkir se-Jawa ya 😊', 412],
    ['chat', 'Buka sampai jam berapa hari ini?', 'Hari ini kami buka sampai pukul 21.00 WIB kak.', 286],
    ['content', 'Ready stok warna hitam?', 'Ready kak, warna hitam tersedia ukuran M sampai XL.', 351],
    ['validate', 'ping', 'pong', 12],
    ['content', 'Bisa COD?', 'Bisa kak, COD tersedia untuk seluruh Indonesia.', 298],
    ['chat', 'Kirim katalognya dong', 'Siap kak, katalog lengkapnya sudah kami kirim lewat DM ya.', 334],
    ['content', 'Cek bit.ly/promo-murah', '', 97],
    ['content', 'Ada garansi?', 'Ada kak, garansi resmi 12 bulan untuk semua produk.', 305],
  ]
  const docs = []
  for (let i = 0; i < 46; i++) {
    const [type, input, output, token] = samples[i % samples.length]
    docs.push({
      _id: `usage-${i}`,
      type,
      token: token + ((i * 37) % 60),
      createdAt: new Date(Date.now() - i * 5.3 * 3600 * 1000 - 120000).toISOString(),
      data: JSON.stringify({
        request: { contents: [{ parts: [{ text: input }] }] },
        response: {
          candidates: output ? [{ content: { parts: [{ text: output }] } }] : [],
          modelVersion: 'gemini-3.5-flash',
        },
      }),
    })
  }
  return docs
}

function randomId(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

function seedWebhookLogs() {
  const url = 'https://toko.example.com/hooks/sosmio'
  const payloads = [
    { platform: 'instagram', type: 'comment', accountId: 'acc_001', data: { status: 'pending', comment: { text: 'Harganya berapa kak?' } } },
    { platform: 'sosmio', type: 'schedule', accountId: 'acc_001', data: { id: 'sch_104', status: 'success' } },
    { platform: 'tiktok', type: 'comment', accountId: 'acc_002', data: { status: 'resolved', comment: { text: 'Ready stok?' } } },
    { platform: 'instagram', type: 'chat', accountId: 'acc_001', data: { message: { text: 'Bisa COD?' } } },
  ]
  return Array.from({ length: 27 }, (_, i) => ({
    _id: `wh-${i}`,
    url,
    status: i % 6 == 2 ? 'error' : 'success',
    errorMessage: i % 6 == 2 ? 'Request failed with status code 500' : '',
    createdAt: hoursAgo(i * 3.1 + 0.2),
    data: JSON.stringify(payloads[i % payloads.length]),
  }))
}

function seedActivities() {
  const agent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
  const owner = { type: 'owner', name: 'Pengguna Demo', email: 'demo@example.com' }
  const operator = { type: 'operator', name: 'Rina', email: 'rina@example.com' }
  const events = [
    { module: 'auth', action: 'login', detail: { method: 'google' }, actor: owner, source: 'web' },
    { module: 'comment', action: 'reply', target: { label: 'Harganya berapa kak?' }, detail: { text: 'Rp149.000 kak' }, actor: operator, source: 'web' },
    { module: 'account', action: 'connect', detail: { platform: 'Instagram' }, actor: owner, source: 'web' },
    { module: 'chat', action: 'send_message', target: { label: 'Budi' }, actor: operator, source: 'api', method: 'POST', path: '/public/chat/send' },
    { module: 'auth', action: 'login_failed', detail: { method: 'password' }, actor: owner, source: 'web', status: 'failed', errorMessage: 'invalid password' },
    { module: 'contact', action: 'update', target: { label: 'Siti' }, detail: { stage: 'lead', tags: 'vip' }, actor: owner, source: 'ai_assistant' },
    { module: 'comment', action: 'delete', target: { label: 'Cek bit.ly/promo-murah' }, actor: operator, source: 'web' },
    { module: 'auth', action: 'logout', actor: operator, source: 'web' },
  ]
  return Array.from({ length: 68 }, (_, i) => ({
    _id: `act-${i}`,
    status: 'success',
    ...events[i % events.length],
    operatorId: events[i % events.length].actor.type == 'operator' ? 'o1' : '',
    userAgent: agent,
    ip: `203.0.113.${(i * 7) % 250 + 1}`,
    createdAt: hoursAgo(i * 4.7 + 0.1),
  }))
}

const opened = Date.now()
const hoursAgo = (h) => new Date(opened - h * 3600 * 1000).toISOString()

function seed() {
  return {
    version: VERSION,
    plan: 'gold',
    expiredAt: new Date(Date.now() + 23 * 86400 * 1000).toISOString(),
    ai: { type: 'gemini', url: '', model: 'gemini-3.5-flash', token: '', isProvided: false, balance: 125000 },
    usage: seedUsage(),
    notification: { affiliate: true, expired: true, transaction: true, account: false },
    twoFactor: { isActive: false },
    tikwm: { apiKey: '' },
    phone: '',
    addon: { account: 5, operator: 2, storage: 10, twitter: 0 },
    api: { accessKey: 'jwb_access_' + randomId(16), secretKey: 'jwb_secret_' + randomId(32) },
    webhooks: [{ url: 'https://toko.example.com/hooks/sosmio', token: 'rahasia-toko' }],
    webhookLogs: seedWebhookLogs(),
    activities: seedActivities(),
    accounts: [{ _id: 'acc1', platform: 'instagram', username: 'toko.contoh', name: 'Toko Contoh', picture: '', createdAt: hoursAgo(240) },
      { _id: 'acc2', platform: 'threads', username: 'toko.contoh', name: 'Toko Contoh', picture: '', createdAt: hoursAgo(120) },
      { _id: 'acc3', platform: 'facebook', username: 'Toko Contoh', name: 'Toko Contoh', picture: '', createdAt: hoursAgo(120) }],
    rules: [
      { _id: 'r1', accountId: '', name: 'Tanya harga', type: 'keyword', channel: 'comment', keywords: ['harga', 'price', 'berapa'], reply: 'Halo kak! Harganya Rp149.000, sudah termasuk ongkir se-Jawa ya 😊', prompt: '', isActive: true },
      { _id: 'r2', accountId: '', name: 'Balasan AI umum', type: 'ai', channel: 'comment', keywords: [], reply: '', prompt: 'Toko buka 09.00–21.00 WIB. Bisa COD. Jawab singkat dan ramah.', isActive: false },
      { _id: 'r3', accountId: '', name: 'DM COD', type: 'keyword', channel: 'chat', keywords: ['cod', 'kirim', 'ready'], reply: 'Bisa kak, COD tersedia untuk seluruh Indonesia. Alamatnya di mana?', prompt: '', isActive: true },
    ],
    knowledge: [
      { _id: 'n1', accountId: '', topic: 'Ongkir', content: 'Gratis ongkir se-Jawa. Luar Jawa mulai Rp15.000, dikirim H+1.' },
      { _id: 'n2', accountId: '', topic: 'Jam buka', content: 'Setiap hari 09.00–21.00 WIB.' },
    ],
    starters: { acc1: [{ question: 'Ongkirnya berapa?', answer: 'Gratis ongkir se-Jawa kak' }] },
    contactDetails: { 'rina.pembeli': { stage: 'interested', tags: ['cod'], note: 'Mau pesan 2 untuk kado' } },
    comments: [
      { _id: 'k1', accountId: 'acc1', from: 'pembeli_satu', text: 'Harganya berapa kak?', status: 'resolved', replyText: 'Halo kak! Harganya Rp149.000, sudah termasuk ongkir se-Jawa ya 😊', repliedBy: 'rule', error: '', createdAt: hoursAgo(0.4) },
      { _id: 'k2', accountId: 'acc1', from: 'budi.santoso', text: 'Ready stok warna hitam?', status: 'pending', replyText: '', repliedBy: '', error: '', createdAt: hoursAgo(1.2) },
      { _id: 'k3', accountId: 'acc1', from: 'siti_rahma', text: 'Bisa kirim ke Makassar?', status: 'pending', replyText: '', repliedBy: '', error: 'AI is not set up yet', createdAt: hoursAgo(3) },
      { _id: 'k4', accountId: 'acc1', from: 'promo.murah99', text: 'Cek bio kami untuk promo!', status: 'ignored', replyText: '', repliedBy: '', error: '', createdAt: hoursAgo(9) },
    ],
    chats: [
      { _id: 'ch1', accountId: 'acc1', participant: 'rina.pembeli', lastInboundAt: hoursAgo(1.2), lastMessageAt: hoursAgo(1.2), lastMessageText: 'Bisa COD ke Surabaya?', unread: 2 },
      { _id: 'ch2', accountId: 'acc1', participant: 'budi.santoso', lastInboundAt: hoursAgo(30), lastMessageAt: hoursAgo(29.8), lastMessageText: 'Terima kasih infonya', unread: 0 },
      { _id: 'ch3', accountId: 'acc1', participant: 'siti_rahma', lastInboundAt: hoursAgo(0.3), lastMessageAt: hoursAgo(0.3), lastMessageText: 'Katalog warna hitam ada?', unread: 1 },
    ],
    chatMessages: {
      ch1: [
        { _id: 'ch1-1', chatId: 'ch1', direction: 'in', text: 'Halo, ini masih ready?', repliedBy: '', error: '', createdAt: hoursAgo(2.5) },
        { _id: 'ch1-2', chatId: 'ch1', direction: 'out', text: 'Halo kak, ready. Mau warna apa?', repliedBy: 'rule', error: '', createdAt: hoursAgo(2.4) },
        { _id: 'ch1-3', chatId: 'ch1', direction: 'in', text: 'Bisa COD ke Surabaya?', repliedBy: '', error: '', createdAt: hoursAgo(1.2) },
      ],
      ch2: [
        { _id: 'ch2-1', chatId: 'ch2', direction: 'in', text: 'Sudah sampai kak, makasih', repliedBy: '', error: '', createdAt: hoursAgo(30) },
        { _id: 'ch2-2', chatId: 'ch2', direction: 'out', text: 'Terima kasih infonya 🙏', repliedBy: 'manual', error: '', createdAt: hoursAgo(29.8) },
      ],
      ch3: [
        { _id: 'ch3-1', chatId: 'ch3', direction: 'in', text: 'Katalog warna hitam ada?', repliedBy: '', error: '', createdAt: hoursAgo(0.3) },
      ],
    },
    apps: [
      {
        _id: 'a1', name: 'Toko Dashboard', description: 'Dasbor internal untuk memantau komentar toko.', website: 'https://toko.example.com', logo: '',
        type: 'confidential', isVerified: false, isDisabled: false, clientId: 'jwb_client_' + randomId(16), clientSecretHint: 'k3f9',
        redirectUris: ['https://toko.example.com/callback'],
      },
    ],
    sessions: [
      { _id: 's1', token: 'current', updatedAt: hoursAgo(0.02), userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36' },
      { _id: 's2', token: 'b', updatedAt: hoursAgo(5), userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1' },
      { _id: 's3', token: 'c', updatedAt: hoursAgo(30), userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0', operator: { _id: 'o1', name: 'Rina' } },
      { _id: 's4', token: 'd', updatedAt: hoursAgo(74), userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36' },
    ],
    connectedApps: [
      { _id: 'c1', lastUsedAt: hoursAgo(2), scopes: ['profile:read', 'comment:read', 'comment:write'], app: { name: 'Toko Dashboard', website: 'https://toko.example.com', isVerified: true } },
      { _id: 'c2', lastUsedAt: hoursAgo(120), scopes: ['profile:read', 'report:read', 'schedule:write'], app: { name: 'Sheet Sync', website: 'https://sheets.example.org', isVerified: false }, operator: { _id: 'o1', name: 'Rina' } },
    ],
    transactions: [
      { identifierId: 'INV-20261112-0931', type: 'plan', plan: 'gold', month: 1, amount: 299000, status: 'unpaid', createdAt: hoursAgo(0.3), url: '#pay' },
      { identifierId: 'INV-20261020-0412', type: 'token', month: 500000, amount: 75000, status: 'paid', createdAt: hoursAgo(24 * 23) },
      { identifierId: 'INV-20261012-0388', type: 'plan', plan: 'gold', month: 1, amount: 269100, status: 'paid', createdAt: hoursAgo(24 * 31), coupon: { code: 'HEMAT10', value: 10 } },
      { identifierId: 'INV-20260930-0290', type: 'addon', plan: 'account', month: 5, amount: 125000, status: 'paid', createdAt: hoursAgo(24 * 43) },
      { identifierId: 'INV-20260912-0201', type: 'plan', plan: 'silver', month: 3, amount: 447000, status: 'canceled', createdAt: hoursAgo(24 * 61) },
      { identifierId: 'INV-20260910-0177', type: 'addon', plan: 'storage', month: 10, amount: 50000, status: 'paid', createdAt: hoursAgo(24 * 63) },
    ],
  }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.version == VERSION) return saved
  } catch {}
  return seed()
}

const db = load()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {}
}

function snapshot() {
  return {
    ai: { ...db.ai },
    notification: { ...db.notification },
    twoFactor: { ...db.twoFactor },
    tikwm: { ...db.tikwm },
    api: { ...db.api },
    webhooks: db.webhooks.map((hook) => ({ ...hook })),
  }
}

export const user = reactive({
  name: db.name || 'Pengguna Demo',
  email: 'demo@example.com',
  plan: db.plan,
  expiredAt: db.expiredAt,
  phone: db.phone,
  addon: { ...db.addon },
  config: snapshot(),
})

function sync() {
  persist()
  user.plan = db.plan
  user.expiredAt = db.expiredAt
  user.phone = db.phone
  user.config = snapshot()
}

function paginate(list, page = 1, limit = 20) {
  const totalPages = Math.max(1, Math.ceil(list.length / limit))
  const current = Math.min(page, totalPages)
  return { data: { docs: list.slice((current - 1) * limit, current * limit).map((doc) => ({ ...doc })), page: current, totalPages } }
}

export const PROFILE_NAME_LIMIT = 80

export async function updateProfileName(value) {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > PROFILE_NAME_LIMIT) throw new Error('Invalid profile name')
  if (authEnabled) return saveAuthenticatedName(name)
  db.name = name
  persist()
  user.name = name
}

export async function updateNotification(values) {
  if (authEnabled) {
    user.config.notification = (await request('PUT', '/profile/notification', values)).notification
    return
  }
  await wait(300)
  db.notification = { ...values }
  sync()
}

export async function loadProfile() {
  if (!authEnabled) return
  user.config.notification = (await request('GET', '/profile')).notification
}

export async function getSessions({ page, limit }) {
  await wait()
  return paginate(db.sessions.map((s) => ({ ...s, isCurrent: s.token == 'current' })), page, limit)
}

export async function removeSession(id) {
  await wait()
  db.sessions = db.sessions.filter((s) => s._id != id)
  sync()
}

export async function getConnectedApps({ page, limit }) {
  await wait()
  return paginate(db.connectedApps, page, limit)
}

export async function removeConnectedApp(id) {
  await wait()
  db.connectedApps = db.connectedApps.filter((a) => a._id != id)
  sync()
}

export async function generateTwoFactor() {
  await wait()
  // Placeholder image: a real backend returns a scannable otpauth:// QR code.
  const cells = Array.from({ length: 21 * 21 }, (_, i) => ((i * 7919 + Math.floor(Math.random() * 9973)) % 3 == 0 ? 1 : 0))
  const rects = cells.map((on, i) => (on ? `<rect x="${i % 21}" y="${Math.floor(i / 21)}" width="1" height="1"/>` : '')).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges">${rects}</svg>`
  return { data: { qrcode: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` } }
}

export async function verifyTwoFactor(code) {
  await wait()
  if (!/^\d{6}$/.test(code)) throw new Error('invalid code')
  db.twoFactor.isActive = true
  sync()
}

export async function removeTwoFactor() {
  await wait()
  db.twoFactor.isActive = false
  sync()
}

export async function updateTikwm(apiKey) {
  await wait()
  db.tikwm.apiKey = apiKey
  sync()
}

export async function getTransactions({ page, limit, search }) {
  await wait()
  const term = String(search || '').trim().toLowerCase()
  return paginate(db.transactions.filter((tx) => !term || tx.identifierId.toLowerCase().includes(term)), page, limit)
}

export async function redeemCode(code) {
  await wait(700)
  if (code != 'SOSMIO30') throw new Error(code == 'USED' ? 'code has used' : 'invalid code')
  db.plan = 'premium'
  db.expiredAt = new Date(Date.now() + 30 * 86400 * 1000).toISOString()
  sync()
  return { data: { plan: db.plan, expiredAt: db.expiredAt } }
}

export async function loadAi() {
  if (!authEnabled) return
  user.config.ai = { ...user.config.ai, ...(await request('GET', '/ai')), token: '', balance: 0 }
}

export async function updateAi(values) {
  if (authEnabled) {
    user.config.ai = { ...user.config.ai, ...(await request('PUT', '/ai', values)), token: '' }
    return
  }
  return updateAiMock(values)
}

async function updateAiMock({ type, url, model, token, isProvided }) {
  await wait(700)
  if (!isProvided && !token) throw new Error('API key is required')
  if (!isProvided && !model) throw new Error('Model is required')
  Object.assign(db.ai, { type, url, model, token, isProvided })
  if (!isProvided) {
    // The real backend sends one test request on save; mirror that in the history.
    db.usage.unshift({
      _id: `usage-${Date.now()}`,
      type: 'validate',
      token: 12,
      createdAt: new Date().toISOString(),
      data: JSON.stringify({
        request: { messages: [{ role: 'user', content: 'ping' }] },
        response: { choices: [{ message: { content: 'pong' } }], model },
      }),
    })
  }
  sync()
}

export async function getUsageSummary() {
  if (authEnabled) return { data: await request('GET', '/ai/usage/summary') }
  await wait()
  const data = { total: 0, content: 0, chat: 0, validate: 0 }
  for (const doc of db.usage) {
    data[doc.type] += doc.token
    data.total += doc.token
  }
  return { data }
}

export async function getUsage(page = 1, limit = 20) {
  if (authEnabled) return { data: await request('GET', `/ai/usage?page=${page}&limit=${limit}`) }
  await wait()
  const totalPages = Math.max(1, Math.ceil(db.usage.length / limit))
  const current = Math.min(page, totalPages)
  return { data: { docs: db.usage.slice((current - 1) * limit, current * limit), page: current, totalPages } }
}

export async function resetApiKeys() {
  await wait()
  db.api.secretKey = 'jwb_secret_' + randomId(32)
  sync()
}

export async function updateWebhooks(webhooks) {
  await wait(700)
  for (const hook of webhooks) {
    if (!/^https?:\/\//.test(hook.url)) throw new Error(`invalid url: ${hook.url}`)
  }
  db.webhooks = webhooks.map((hook) => ({ ...hook }))
  sync()
  return db.webhooks.map((hook) => ({ ...hook }))
}

export async function getWebhookLogs(page, limit, url = '') {
  await wait()
  return paginate(db.webhookLogs.filter((log) => !url || log.url == url), page, limit)
}

export async function retryWebhook(id) {
  await wait(800)
  const log = db.webhookLogs.find((item) => item._id == id)
  if (log) Object.assign(log, { status: 'success', errorMessage: '' })
  sync()
}

export async function getOperators() {
  if (authEnabled) return { data: { docs: [] } }
  await wait(200)
  return { data: { docs: [{ _id: 'o1', name: 'Rina' }] } }
}

export async function getActivities({ page, limit, operatorId, module, source, status, fromDate }) {
  if (authEnabled) {
    // Operators do not exist on the server yet, so operatorId is not sent.
    const query = new URLSearchParams({ page, limit, module, source, status, fromDate })
    return { data: await request('GET', `/activities?${query}`) }
  }
  await wait()
  const list = db.activities.filter(
    (doc) =>
      (!operatorId || (operatorId == 'owner' ? !doc.operatorId : doc.operatorId == operatorId)) &&
      (!module || doc.module == module) &&
      (!source || doc.source == source) &&
      (!status || doc.status == status) &&
      (!fromDate || doc.createdAt >= fromDate),
  )
  return paginate(list, page, limit)
}

export async function sendPhoneCode(phone) {
  await wait(700)
  if (!/^\d{8,15}$/.test(phone)) throw new Error('invalid phone number')
  db.pendingPhone = phone
}

export async function verifyPhoneCode(code) {
  await wait(700)
  if (!/^\d{6}$/.test(code)) throw new Error('invalid code')
  db.phone = db.pendingPhone
  sync()
}

export async function changePassword(password) {
  if (password.length < 8) throw new Error('password must be at least 8 characters')
  if (authEnabled) return updatePassword(password)
  await wait(700)
}

// Permanently deletes the signed-in account and everything stored for it.
export async function deleteAccountData(confirm) {
  if (!authEnabled) throw new Error('demo mode: there is no account to delete')
  return request('POST', '/profile/delete', { confirm })
}

export async function getApps() {
  await wait()
  return { data: db.apps.map((app) => ({ ...app, redirectUris: [...app.redirectUris] })) }
}

function newSecret(app) {
  const secret = 'jwb_secret_' + randomId(32)
  app.clientSecretHint = secret.slice(-4)
  return secret
}

export async function createApp(values) {
  await wait(700)
  const app = { _id: `a${Date.now()}`, isVerified: false, isDisabled: false, clientId: 'jwb_client_' + randomId(16), clientSecretHint: '', ...values }
  const clientSecret = app.type == 'confidential' ? newSecret(app) : null
  db.apps.push(app)
  sync()
  return { data: { ...app, clientSecret } }
}

export async function updateApp(id, values) {
  await wait(700)
  const app = db.apps.find((item) => item._id == id)
  Object.assign(app, values)
  sync()
  return { data: { ...app } }
}

export async function rotateAppSecret(id) {
  await wait(700)
  const clientSecret = newSecret(db.apps.find((item) => item._id == id))
  sync()
  return { data: { clientSecret } }
}

export async function removeApp(id) {
  await wait()
  db.apps = db.apps.filter((item) => item._id != id)
  sync()
}

// Accounts, comments and reply rules: the server when signed in, mock data in demo mode.

export async function getAccounts() {
  if (authEnabled) return request('GET', '/accounts')
  await wait()
  return db.accounts.map((account) => ({ ...account }))
}

// Scheduled posts. Demo mode keeps them in memory only.
const demoPosts = []

export async function getPosts() {
  if (authEnabled) return request('GET', '/posts')
  await wait()
  return demoPosts.map((post) => ({ ...post }))
}

export async function savePost(id, values) {
  if (authEnabled) return request(id ? 'PUT' : 'POST', id ? `/posts/${id}` : '/posts', values)
  await wait()
  if (values.accountIds) {
    const { accountIds, ...rest } = values
    return Promise.all(accountIds.map((accountId) => savePost('', { ...rest, accountId })))
  }
  const post = { ...values, _id: id || randomId(8), status: values.draft ? 'draft' : 'scheduled', permalink: '', error: '' }
  const index = demoPosts.findIndex((item) => item._id == id)
  if (index < 0) demoPosts.push(post)
  else demoPosts[index] = post
  return post
}

export async function removePost(id) {
  if (authEnabled) return request('DELETE', `/posts/${id}`)
  await wait()
  demoPosts.splice(demoPosts.findIndex((post) => post._id == id), 1)
}

// Straight from the browser to storage: the API cannot take files this large.
export async function uploadPostFile(blob, contentType, onProgress = () => {}) {
  if (!authEnabled) return randomId(12)
  const { path, token, url } = await request('POST', '/posts/upload', { contentType, size: blob.size })
  if (url) {
    await putFile(url, blob, contentType, onProgress)
    return path
  }
  const { error } = await supabase.storage.from('posts').uploadToSignedUrl(path, token, blob, { contentType })
  if (error) throw new Error(error.message)
  return path
}

// XMLHttpRequest, because fetch cannot report upload progress.
function putFile(url, blob, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('content-type', contentType)
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(Math.round((event.loaded / event.total) * 100))
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`upload failed (${xhr.status})`)))
    xhr.onerror = () => reject(new Error('upload failed, check your connection'))
    xhr.send(blob)
  })
}

// Questions shown in an empty DM.
export async function getStarters(id) {
  if (authEnabled) return request('GET', `/accounts/${id}/starters`)
  await wait(200)
  return { items: (db.starters[id] || []).map((item) => ({ ...item })), others: [] }
}
export async function saveStarters(id, items) {
  if (authEnabled) return request('PUT', `/accounts/${id}/starters`, { items })
  await wait(300)
  db.starters[id] = items.map((item) => ({ ...item }))
  sync()
  return getStarters(id)
}

// Comments on one post that never reached Sosmio.
export async function getMissed(id, postId) {
  if (authEnabled) return request('GET', `/accounts/${id}/missed?post=${encodeURIComponent(postId)}`)
  await wait()
  return { found: 3, items: [{ person: 'wulan.s', text: 'Harganya berapa kak?', at: hoursAgo(18), rule: 'Tanya harga' }] }
}
export async function answerMissed(id, postId) {
  if (authEnabled) return request('POST', `/accounts/${id}/missed`, { postId })
  await wait()
  return { queued: 1, minutes: 2 }
}

export async function getAccountPosts(id) {
  if (authEnabled) return request('GET', `/accounts/${id}/posts`)
  await wait(200)
  return [
    { _id: '1801', caption: 'Promo akhir tahun, komentar LINK ya', type: 'IMAGE', createdAt: hoursAgo(20) },
    { _id: '1802', caption: 'Koleksi warna hitam sudah ready', type: 'VIDEO', createdAt: hoursAgo(90) },
  ]
}

// Webhook subscription diagnostics: the server verifies (and repairs) the
// account-level subscription, so the page can show a real state instead of a
// guess. Demo mode has nothing to verify.
export async function getAccountsHealth({ force = false } = {}) {
  if (!authEnabled) return []
  return request('GET', `/accounts/health${force ? '?force=1' : ''}`)
}

export async function removeAccount(id) {
  if (authEnabled) return request('DELETE', `/accounts/${id}`)
  await wait()
  db.accounts = db.accounts.filter((account) => account._id != id)
  db.comments = db.comments.filter((comment) => comment.accountId != id)
  sync()
}

// Returns the Instagram consent URL to send the browser to.
export async function getFacebookAuthorizeUrl() {
  if (!authEnabled) throw new Error('Facebook needs a signed-in account')
  return (await request('GET', '/facebook/authorize')).url
}

export async function getYoutubeAuthorizeUrl() {
  if (!authEnabled) throw new Error('YouTube needs a signed-in account')
  return (await request('GET', '/youtube/authorize')).url
}

export async function getThreadsAuthorizeUrl() {
  if (!authEnabled) throw new Error('Threads needs a signed-in account')
  return (await request('GET', '/threads/authorize')).url
}

export async function getInstagramAuthorizeUrl({ publish = false } = {}) {
  if (authEnabled) return (await request('GET', `/instagram/authorize${publish ? '?publish=1' : ''}`)).url
  throw new Error('demo mode: connect Supabase and Instagram first')
}

const withAccount = (comment) => {
  const account = db.accounts.find((item) => item._id == comment.accountId)
  return { ...comment, account: account ? { username: account.username, platform: account.platform } : null }
}

export async function getComments({ page, limit, status }) {
  if (authEnabled) return { data: await request('GET', `/comments?page=${page}&limit=${limit}&status=${status || ''}`) }
  await wait()
  return paginate(db.comments.filter((comment) => !status || comment.status == status).map(withAccount), page, limit)
}

export async function replyComment(id, text) {
  if (authEnabled) return request('POST', `/comments/${id}/reply`, { text })
  await wait(700)
  const comment = db.comments.find((item) => item._id == id)
  Object.assign(comment, { status: 'resolved', replyText: text, repliedBy: 'manual', error: '' })
  sync()
  return withAccount(comment)
}

export async function setCommentStatus(id, status) {
  if (authEnabled) return request('PUT', `/comments/${id}`, { status })
  await wait(300)
  const comment = db.comments.find((item) => item._id == id)
  comment.status = status
  sync()
  return withAccount(comment)
}

// Direct messages: the server when signed in, mock data in demo mode. Meta only
// accepts a reply inside 24 hours of the person's last message, so the same rule
// is applied here to keep demo mode honest.
const WINDOW_MS = 24 * 60 * 60 * 1000
const replyWindowOpen = (chat) => !!chat?.lastInboundAt && Date.now() - new Date(chat.lastInboundAt).getTime() < WINDOW_MS
const accountOfChat = (chat) => {
  const account = db.accounts.find((item) => item._id == chat.accountId)
  return account ? { username: account.username, picture: account.picture, platform: account.platform } : null
}
const TAKEOVER_MS = 3600 * 1000
const chatDoc = (chat) => ({ ...chat, pausedUntil: new Date(chat.pausedUntil || 0) > new Date() ? chat.pausedUntil : '', canReply: replyWindowOpen(chat), account: accountOfChat(chat) })

export async function getChats({ page = 1, limit = 20, filter = '' } = {}) {
  if (authEnabled) return { data: await request('GET', `/chats?page=${page}&limit=${limit}&filter=${filter}`) }
  await wait()
  const list = [...db.chats].sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)).map(chatDoc)
    .filter((chat) => !filter || (filter == 'unread' ? chat.unread : isWaiting(chat)))
  return paginate(list, page, limit)
}

export async function getChat(id) {
  if (authEnabled) return request('GET', `/chats/${id}`)
  await wait()
  const chat = db.chats.find((item) => item._id == id)
  if (!chat) throw new Error('conversation not found')
  chat.unread = 0
  sync()
  return { chat: chatDoc(chat), messages: (db.chatMessages[id] || []).map((message) => ({ ...message })), contact: people().find((doc) => doc.chatId == id) }
}

export async function sendChatMessage(id, text) {
  if (authEnabled) return request('POST', `/chats/${id}/messages`, { text })
  await wait(600)
  const chat = db.chats.find((item) => item._id == id)
  if (!chat) throw new Error('conversation not found')
  if (new TextEncoder().encode(text).length > 1000) throw new Error('message is too long (1000 bytes max)')
  if (!replyWindowOpen(chat)) throw new Error('the 24-hour reply window has closed')
  const message = {
    _id: `msg-${Date.now()}`,
    chatId: id,
    direction: 'out',
    text,
    repliedBy: 'manual',
    error: '',
    createdAt: new Date().toISOString(),
  }
  db.chatMessages[id] = [...(db.chatMessages[id] || []), message]
  Object.assign(chat, { lastMessageAt: message.createdAt, lastMessageText: text, unread: 0, pausedUntil: new Date(Date.now() + TAKEOVER_MS).toISOString() })
  sync()
  return { ...message, pausedUntil: chat.pausedUntil }
}
const isWaiting = (chat) => chat.canReply && chat.lastInboundAt >= chat.lastMessageAt && !(chat.doneAt >= chat.lastInboundAt)

// Everything waiting for the owner, from every account.
export async function getQueue() {
  if (authEnabled) return request('GET', '/queue')
  await wait()
  const waiting = db.chats.map(chatDoc).filter(isWaiting)
  const items = [
    ...db.comments.filter((comment) => comment.status == 'pending').map(withAccount).map((comment) => ({ ...comment, kind: 'comment', person: comment.from, at: comment.createdAt })),
    ...waiting.map((chat) => ({ ...chat, kind: 'chat', person: chat.participant, text: chat.lastMessageText, at: chat.lastInboundAt })),
  ]
  return { items: items.sort((a, b) => new Date(b.at) - new Date(a.at)), answered: db.comments.filter((comment) => comment.repliedBy == 'rule').length, followUps: people().filter(isDue).length, next: null }
}
// Chats the owner already answered with an emoji reaction in Instagram.
export async function getReacted() {
  return authEnabled ? (await request('POST', '/queue/reactions')).ids : []
}
export async function finishChat(id, at) {
  if (authEnabled) return request('PUT', `/chats/${id}/done`, { at })
  await wait(300)
  db.chats.find((item) => item._id == id).doneAt = at
  sync()
}
export async function pauseChat(id, paused) {
  if (authEnabled) return request('PUT', `/chats/${id}/pause`, { paused })
  await wait()
  const chat = db.chats.find((item) => item._id == id)
  chat.pausedUntil = paused ? new Date(Date.now() + TAKEOVER_MS).toISOString() : ''
  sync()
  return { pausedUntil: chat.pausedUntil }
}

// Facts the AI may use in its answers.
export async function getKnowledge() {
  if (authEnabled) return request('GET', '/knowledge')
  await wait()
  return db.knowledge.map((item) => ({ ...item }))
}
export async function saveKnowledge(id, values) {
  if (authEnabled) return id ? request('PUT', `/knowledge/${id}`, values) : request('POST', '/knowledge', values)
  await wait()
  if (id) Object.assign(db.knowledge.find((item) => item._id == id), values)
  else db.knowledge.push({ _id: `n${Date.now()}`, ...values })
  sync()
}
export async function removeKnowledge(id) {
  if (authEnabled) return request('DELETE', `/knowledge/${id}`)
  await wait()
  db.knowledge = db.knowledge.filter((item) => item._id != id)
  sync()
}

export async function getRules() {
  if (authEnabled) return request('GET', '/rules')
  await wait()
  return db.rules.map((rule) => ({ ...rule, keywords: [...rule.keywords] }))
}

// Dashboard counters. Demo mode derives them from the same mock rows the other
// pages show, so the numbers stay consistent with the lists.
const todayStart = () => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return start
}
const withinDays = (iso, days) => new Date(iso) >= new Date(todayStart().getTime() - (days - 1) * 86400000)

export async function getDashboard() {
  if (authEnabled) return request('GET', '/dashboard')
  await wait()
  const comments = db.comments
  const replied = comments.filter((comment) => comment.status == 'resolved')
  const autoReplied = comments.filter((comment) => ['rule', 'ai'].includes(comment.repliedBy))
  const sum = (list) => list.reduce((total, doc) => total + (doc.token || 0), 0)
  return {
    range: { days: 7, from: new Date(todayStart().getTime() - 6 * 86400000).toISOString(), to: new Date().toISOString() },
    commentsToday: comments.filter((comment) => new Date(comment.createdAt) >= todayStart()).length,
    commentsWeek: comments.filter((comment) => withinDays(comment.createdAt, 7)).length,
    pending: comments.filter((comment) => comment.status == 'pending').length,
    replied: replied.length,
    autoReplied: autoReplied.length,
    autoRate: replied.length ? Math.round((autoReplied.length / replied.length) * 1000) / 1000 : 0,
    tokensWeek: sum(db.usage.filter((doc) => withinDays(doc.createdAt, 7))),
    tokensTotal: sum(db.usage),
    accounts: db.accounts.length,
  }
}

export async function getReports({ page, limit, status }) {
  if (authEnabled) return { data: await request('GET', `/reports?page=${page}&limit=${limit}&status=${status || ''}`) }
  await wait()
  const docs = db.comments.filter((comment) => ['rule', 'ai'].includes(comment.repliedBy)).map((comment) => ({
    _id: comment._id, rule: '', channel: 'comment', action: 'reply', person: comment.from, incoming: comment.text, outgoing: comment.replyText,
    status: 'success', error: '', createdAt: comment.createdAt, account: withAccount(comment).account,
  }))
  return paginate(docs.filter((doc) => !status || doc.status == status), page, limit)
}

function people() {
  const found = new Map()
  const person = (name, accountId, at) => {
    const account = db.accounts.find((item) => item._id == accountId)
    const doc = found.get(name) || { _id: name, accountId, personId: name, name, comments: 0, chatId: '', lastAt: at, account: account?.username || '', platform: account?.platform || '', stage: 'new', tags: [], email: '', phone: '', note: '', followUpAt: '', followUpNote: '', ...db.contactDetails[name] }
    if (at > doc.lastAt) doc.lastAt = at
    found.set(name, doc)
    return doc
  }
  for (const comment of db.comments) person(comment.from, comment.accountId, comment.createdAt).comments++
  for (const chat of db.chats) person(chat.participant, chat.accountId, chat.lastMessageAt).chatId = chat._id
  return [...found.values()]
}
const isDue = (doc) => doc.followUpAt && new Date(doc.followUpAt) <= new Date()

export async function getContacts({ page, limit, search = '', stage = '', due = false }) {
  if (authEnabled) return { data: await request('GET', `/contacts?${new URLSearchParams({ page, limit, search, stage, due: due ? 1 : '' })}`) }
  await wait()
  const text = search.trim().toLowerCase()
  const docs = people()
    .filter((doc) => [doc.name, doc.email, doc.phone, doc.note, ...doc.tags].join(' ').toLowerCase().includes(text) && (!stage || doc.stage == stage) && (!due || isDue(doc)))
    .sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))
  return paginate(docs, page, limit)
}
export async function saveContact({ accountId, personId, ...values }) {
  if (authEnabled) return request('PUT', '/contacts', { accountId, personId, ...values })
  await wait(300)
  db.contactDetails[personId] = { ...db.contactDetails[personId], ...values }
  sync()
  return people().find((doc) => doc.personId == personId)
}

export async function saveRule(id, values) {
  if (authEnabled) return id ? request('PUT', `/rules/${id}`, values) : request('POST', '/rules', values)
  await wait(500)
  if (id) Object.assign(db.rules.find((rule) => rule._id == id), values)
  else db.rules.push({ _id: `r${Date.now()}`, ...values })
  sync()
}

export async function removeRule(id) {
  if (authEnabled) return request('DELETE', `/rules/${id}`)
  await wait()
  db.rules = db.rules.filter((rule) => rule._id != id)
  sync()
}

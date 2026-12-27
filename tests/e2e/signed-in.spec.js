import { expect, test } from '@playwright/test'

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const expires = Math.floor(Date.now() / 1000) + 3600
const accessToken = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: 'user-1', exp: expires, role: 'authenticated' })}.c2lnbmF0dXJl`
const user = { id: 'user-1', aud: 'authenticated', role: 'authenticated', email: 'pemilik@example.com', user_metadata: { name: 'Pemilik' }, app_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
const authSession = { access_token: accessToken, refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, expires_at: expires, user }
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }

let calls

test.beforeEach(async ({ page }) => {
  calls = []
  await page.route(/fonts\.googleapis\.com|iconify\.design|simplesvg\.com|unisvg\.com/, (route) => route.abort())
  await page.route('http://supabase.test/**', (route) => {
    const request = route.request()
    if (request.method() == 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const { pathname } = new URL(request.url())
    calls.push({ method: request.method(), path: pathname, body: request.postDataJSON() })
    const json = pathname.endsWith('/token') ? authSession
      : pathname.endsWith('/user') ? user
      : pathname.includes('/profiles') ? { name: 'Pemilik', phone: '', plan: 'free', expired_at: null } : {}
    return route.fulfill({ json, headers: cors })
  })
  await page.route(/\/api\//, (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.startsWith('/src/')) return route.continue()
    const json = path.endsWith('/queue') ? { items: [], answered: 0, next: null }
      : path.endsWith('/accounts') ? []
      : path.endsWith('/activities') || path.endsWith('/ai/usage') ? { docs: [], page: 1, totalPages: 1 } : {}
    return route.fulfill({ json })
  })
})

async function login(page) {
  await page.goto('/login')
  await page.locator('#auth-email').fill(user.email)
  await page.locator('#auth-password').fill('rahasia-123')
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page).toHaveURL(/\/user\/dashboard$/)
}

test('the sidebar and settings only offer pages that work', async ({ page }) => {
  await login(page)
  const links = await page.locator('aside nav a').evaluateAll((items) => items.map((item) => item.getAttribute('href')))
  expect(links).toEqual(['/user/dashboard', '/user/report', '/user/comment', '/user/conversation', '/user/contact', '/user/schedule', '/user/automation', '/user/account'])

  await page.goto('/user/setting/profile')
  await expect(page.locator('#profile-name')).toBeVisible()
  await expect(page.getByText(/nomor telepon|add-on|upgrade|premium/i)).toHaveCount(0)
  await expect(page.locator('a[href^="#"]')).toHaveCount(0)

  await page.goto('/user/setting/ai')
  await expect(page.locator('#ai-key')).toBeVisible()
  await expect(page.getByText(/token sosmio/i)).toHaveCount(0)
})

test('a phone can reach the account page and log out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)
  await page.getByRole('link', { name: 'Lainnya', exact: true }).click()
  for (const name of ['Laporan', 'Kontak', 'Integrasi Akun']) await expect(page.getByRole('link', { name, exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Konten Terjadwal', exact: true }).click()
  await expect(page).toHaveURL(/\/user\/schedule$/)
  await page.getByRole('link', { name: 'Lainnya', exact: true }).click()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Keluar' }).click()
  await expect(page).toHaveURL(/\/login/)
})

test('a forgotten password can be reset from the email link', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Lupa kata sandi?' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.locator('#auth-email').fill(user.email)
  await page.getByRole('button', { name: 'Lupa kata sandi?' }).click()
  await expect(page.locator('form [role=status]')).toContainText('link reset')
  expect(calls.find((call) => call.path.endsWith('/recover')).body.email).toBe(user.email)

  await page.goto('about:blank')
  await page.goto(`/#access_token=${accessToken}&expires_at=${expires}&expires_in=3600&refresh_token=refresh&token_type=bearer&type=recovery`)
  await expect(page).toHaveURL(/\/reset-password$/)
  await page.locator('#reset-password').fill('pendek')
  await page.getByRole('button', { name: 'Simpan kata sandi' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.locator('#reset-password').fill('sandi-baru-123')
  await page.getByRole('button', { name: 'Simpan kata sandi' }).click()
  await expect(page).toHaveURL(/\/user\/dashboard$/)
  expect(calls.find((call) => call.method == 'PUT' && call.path.endsWith('/user')).body.password).toBe('sandi-baru-123')
})

test('an expired email link explains itself on the login page', async ({ page }) => {
  await page.goto('/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.locator('form [role=status]')).toContainText('kedaluwarsa')
})

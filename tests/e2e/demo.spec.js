import { expect, test } from '@playwright/test'

// Demo mode: no Supabase env, so the router lets every page through and the
// data comes from src/api.js mock seeds. Any page that throws shows up as a
// console error here.
const routes = [
  '/',
  '/user',
  '/user/dashboard',
  '/user/report',
  '/user/comment',
  '/user/conversation',
  '/user/contact',
  '/user/assistant',
  '/user/automation',
  '/user/account',
  '/user/setting',
  '/user/setting/profile',
  '/user/setting/session',
  '/user/setting/activity',
  '/user/setting/twofactor',
  '/user/setting/transaction',
  '/user/setting/notification',
  '/user/setting/ai',
  '/user/setting/api',
  '/user/setting/developer',
  '/user/setting/webhook',
  '/user/setting/tikwm',
  '/user/setting/redeem',
  '/user/setting/connected-app',
]

function watchConsole(page) {
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  return errors
}

test.describe('demo mode', () => {
  test.beforeEach(async ({ page }) => {
    // Use system fonts instead of a remote stylesheet with WOFF2 URLs.
    await page.route('https://fonts.googleapis.com/css2?**', route =>
      route.fulfill({ contentType: 'text/css', body: '/* System fonts */' }))
    // Keep Iconify parsing and rendering real; only replace its two CDN endpoints.
    await page.route(/^https:\/\/api2?\.iconify\.design\/mingcute\.json\?icons=/, route => {
      const names = new URL(route.request().url()).searchParams.get('icons').split(',')
      const icons = Object.fromEntries(names.map(name => [name, { body: '<circle cx="12" cy="12" r="8" fill="currentColor"/>' }]))
      return route.fulfill({ json: { prefix: 'mingcute', width: 24, height: 24, icons } })
    })
  })

  for (const route of routes) {
    test(`${route} renders without console errors`, async ({ page }) => {
      const errors = watchConsole(page)
      const response = await page.goto(route)
      expect(response.status()).toBeLessThan(400)
      await expect(page.locator('body')).toBeVisible()
      await page.waitForLoadState('networkidle')
      expect(errors).toEqual([])
    })
  }

  test('profile name rejects blanks and survives a reload', async ({ page }) => {

    await page.goto('/user/setting/profile')
    const input = page.getByLabel(/nama tampilan|display name/i)
    const save = page.getByRole('button', { name: /simpan nama|save name/i })
    await input.fill('   ')
    await save.click()
    await expect(page.getByRole('alert')).toContainText('1–80')
    await input.fill('  Toko Lokal  ')
    await save.click()
    await expect(input).toHaveValue('Toko Lokal')
    await page.reload()
    await expect(input).toHaveValue('Toko Lokal')
    await expect(save).toBeDisabled()
  })

  test('comments and DMs share one menu entry', async ({ page }) => {
    await page.goto('/user/setting/ai')
    await page.locator('aside').getByRole('link', { name: 'Pesan' }).click()
    await expect(page).toHaveURL(/\/user\/comment$/)
    await page.locator('main').getByRole('link', { name: 'DM', exact: true }).click()
    await expect(page).toHaveURL(/\/user\/conversation$/)
    await expect(page.locator('aside').getByRole('link', { name: 'Pesan' })).toHaveClass(/is-active/)
  })

  test('anonymous visitors land on the public page, not a bare login form', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/$/)
    // The public page must say who runs the service and what it does.
    await expect(page.locator('h1')).toContainText(/komentar dan DM Instagram|Instagram comments and DMs/i)
    await expect(page.getByRole('link', { name: /privasi|privacy/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /ketentuan|terms/i })).toBeVisible()
  })

  test('privacy, terms and data deletion pages are public and readable', async ({ page }) => {
    for (const path of ['/privacy', '/terms', '/data-deletion']) {
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.getByText(/danubudiarto88@gmail\.com/).first()).toBeVisible()
    }
  })

  test('the report shows real counters, not placeholders', async ({ page }) => {
    await page.goto('/user/report')
    // Six numbers rendered from src/api.js demo data.
    const values = page.locator('dl .tabular-nums')
    await expect(values).toHaveCount(6)
    for (const text of await values.allInnerTexts()) expect(text.trim()).toMatch(/^\d[\d.,]*%?$/)
  })

  test('the queue can be worked through on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/user/dashboard')
    await expect(page.locator('h1')).toHaveText('4 pesan menunggu kamu')
    const row = (name) => page.getByRole('listitem').filter({ hasText: name })
    await row('budi.santoso').getByRole('button', { name: 'Balas', exact: true }).click()
    await page.getByRole('textbox', { name: 'Balas' }).fill('Ready kak')
    await page.getByRole('button', { name: 'Kirim', exact: true }).click()
    await expect(page.locator('h1')).toHaveText('3 pesan menunggu kamu')
    await row('rina.pembeli').getByRole('button', { name: 'Balas', exact: true }).click()
    await expect(page.getByText('Halo kak, ready. Mau warna apa?')).toBeVisible()
    await row('rina.pembeli').getByRole('button', { name: 'Selesai' }).click()
    await expect(row('rina.pembeli')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('h1')).toHaveText('2 pesan menunggu kamu')
    await page.getByRole('button', { name: /@Toko Contoh/ }).click()
    await expect(page.locator('h1')).toHaveText('Semua sudah terjawab')
  })

  test('a wide screen answers beside the queue and moves on', async ({ page }) => {
    await page.goto('/user/dashboard')
    const pane = page.locator('main section')
    await expect(pane.getByRole('heading')).toHaveText('siti_rahma')
    await pane.getByRole('textbox').fill('Ada kak')
    await pane.getByRole('button', { name: 'Kirim' }).click()
    await expect(page.locator('h1')).toHaveText('3 pesan menunggu kamu')
    await expect(pane.getByRole('heading')).not.toHaveText('siti_rahma')
  })

  test('demo mode still shows every settings page', async ({ page }) => {
    await page.goto('/user/setting')
    const links = page.locator('nav a[href^="/user/setting/"]')
    await expect(links).toHaveCount(13)
  })

  test('a conversation can be read and answered in demo mode', async ({ page }) => {
    await page.goto('/user/conversation')
    await page.waitForLoadState('networkidle')
    const box = page.getByPlaceholder(/tulis pesan|write a message/i)
    await expect(box).toBeVisible()
    await box.fill('Halo dari uji e2e')
    await page.getByRole('button', { name: /^kirim$|^send$/i }).click()
    // The text shows up twice: in the thread bubble and in the list snippet.
    await expect(page.locator('section p.whitespace-pre-wrap', { hasText: 'Halo dari uji e2e' })).toBeVisible()
  })

  test('answering a chat keeps the bot away until it is handed back', async ({ page }) => {
    await page.goto('/user/conversation')
    await page.getByPlaceholder(/tulis pesan|write a message/i).fill('Saya bantu ya')
    await page.getByRole('button', { name: /^kirim$|^send$/i }).click()
    await expect(page.getByText(/bot kembali pukul/i)).toBeVisible()
    await page.getByRole('button', { name: 'Kembalikan ke bot' }).click()
    await expect(page.getByRole('button', { name: 'Ambil alih 1 jam' })).toBeVisible()
  })

  test('a conversation older than 24 hours cannot be answered', async ({ page }) => {
    await page.goto('/user/conversation')
    await page.waitForLoadState('networkidle')
    await page.getByText('budi.santoso').first().click()
    await expect(page.getByText(/jendela balas 24 jam|24-hour reply window/i)).toBeVisible()
    await expect(page.getByPlaceholder(/tulis pesan|write a message/i)).toBeDisabled()
  })

  for (const [name, days, message] of [
    ['far from expiry', 45, /akses berlaku sampai/i],
    ['about to expire', 5, /akses habis .+5 hari lagi/i],
    ['expired', -2, /akses habis sejak .+balasan tidak terkirim/i],
  ]) {
    test(`the account page explains an Instagram connection ${name}`, async ({ page }) => {
      const errors = watchConsole(page)
      await page.setViewportSize({ width: 390, height: 844 })
      // Demo data reaches localStorage only after the first save.
      await page.goto('/user/setting/profile')
      await page.getByLabel(/nama tampilan/i).fill('Toko Lokal')
      await page.getByRole('button', { name: /simpan nama/i }).click()
      await page.waitForFunction(() => Object.values(localStorage).some((value) => value.includes('"accounts"')))
      await page.evaluate((offset) => {
        const key = Object.keys(localStorage).find((item) => localStorage.getItem(item).includes('"accounts"'))
        const saved = JSON.parse(localStorage.getItem(key))
        saved.accounts[0].tokenExpiresAt = new Date(Date.now() + offset * 86400000).toISOString()
        localStorage.setItem(key, JSON.stringify(saved))
      }, days)
      await page.goto('/user/account')
      await expect(page.getByText(message)).toBeVisible()
      await expect(page.getByRole('button', { name: 'Hubungkan ulang' })).toHaveCount(days > 14 ? 0 : 1)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `test-results/account-${days}.png` })
      expect(errors).toEqual([])
    })
  }

  test('no horizontal scroll on a phone-sized viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const route of ['/user/dashboard', '/user/report', '/user/automation', '/user/conversation', '/user/comment', '/user/setting/ai', '/user/account']) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${route} overflows horizontally`).toBeLessThanOrEqual(1)
    }
  })
})

test('a rule can answer every comment, send a DM and be edited again', async ({ page }) => {
  await page.goto('/user/automation')
  await expect(page.getByText('Tanya harga')).toBeVisible()
  await page.locator('button.btn-primary').first().click()
  await page.locator('#rule-name').fill('Kampanye LINK')
  await page.locator('#rule-type').selectOption('text')
  await page.locator('#rule-exclude').fill('spam, penipu')
  await page.locator('#rule-reply').fill('{Hai|Halo} {name}, cek DM ya')
  await page.locator('#rule-dm').fill('Ini link-nya, {name}')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByText('DM: Ini link-nya, {name}')).toBeVisible()
  await page.getByRole('button', { name: 'Ubah', exact: true }).last().click()
  await expect(page.locator('#rule-exclude')).toHaveValue('spam, penipu')
  await expect(page.locator('#rule-dm')).toHaveValue('Ini link-nya, {name}')
})

test('a rule for one post can ask for a tap before sending the link', async ({ page }) => {
  await page.goto('/user/automation')
  await expect(page.getByText('Tanya harga')).toBeVisible()
  await page.locator('button.btn-primary').first().click()
  await page.locator('#rule-name').fill('Kirim katalog')
  await page.locator('#rule-account').selectOption('acc1')
  await page.locator('#rule-post').selectOption('1801')
  await page.locator('#rule-keywords').fill('link')
  await page.locator('#rule-reply').fill('Cek DM ya')
  await page.locator('#rule-dm').fill('Mau katalognya?')
  await page.locator('#rule-link').fill('https://toko.example.com')
  await page.locator('#rule-link-title').fill('Buka katalog')
  await page.locator('#rule-button').fill('Kirim')
  await page.locator('#rule-delay').selectOption('60')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('semua pesan berisi link')
  await page.locator('#rule-link-text').fill('Ini link-nya')
  await page.locator('#rule-follow').check()
  await page.locator('#rule-follow-text').fill('Follow dulu ya')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByText('Hanya di: Promo akhir tahun, komentar LINK ya')).toBeVisible()
  await page.getByRole('button', { name: 'Ubah', exact: true }).last().click()
  await expect(page.locator('#rule-post')).toHaveValue('1801')
  await expect(page.locator('#rule-link-text')).toHaveValue('Ini link-nya')
  await expect(page.locator('#rule-delay')).toHaveValue('60')
  await expect(page.locator('#rule-follow-text')).toHaveValue('Follow dulu ya')
})

test('a post can be scheduled with an image, a first comment and a rule', async ({ page }) => {
  await page.goto('/user/schedule')
  await expect(page.getByText('Belum ada postingan terjadwal')).toBeVisible()
  await page.locator('button.btn-primary').first().click()
  await page.getByRole('button', { name: 'Jadwalkan', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Tambahkan gambar')
  await page.locator('#post-files').setInputFiles('public/icon-1024.png')
  await expect(page.getByRole('button', { name: 'Hapus file' })).toBeVisible()
  await page.locator('#post-caption').fill('Koleksi baru #toko #baru')
  await expect(page.getByText('24/2200 karakter · 2/30 hashtag')).toBeVisible()
  await page.locator('#post-comment').fill('Komentar LINK ya')
  await page.locator('#post-rule').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Jadwalkan', exact: true }).click()
  await expect(page.getByText('Koleksi baru #toko #baru')).toBeVisible()
  await expect(page.getByText('Terjadwal', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ubah postingan' }).click()
  await expect(page.locator('#post-comment')).toHaveValue('Komentar LINK ya')
})

test('one post can go to several accounts, each checked against its own limits', async ({ page }) => {
  await page.goto('/user/schedule')
  await expect(page.getByText('Belum ada postingan terjadwal')).toBeVisible()
  await page.locator('button.btn-primary').first().click()
  await page.getByRole('checkbox', { name: /Threads/ }).check()
  await page.getByRole('checkbox', { name: /Facebook/ }).check()
  await page.locator('#post-files').setInputFiles('public/icon-1024.png')
  await expect(page.getByRole('button', { name: 'Hapus file' })).toBeVisible()
  await page.locator('#post-caption').fill('x'.repeat(501))
  await page.getByRole('button', { name: 'Jadwalkan', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Threads maksimal 500')
  await page.locator('#post-caption').fill('Untuk semua akun')
  await page.getByRole('button', { name: 'Jadwalkan', exact: true }).click()
  await expect(page.getByText('Untuk semua akun')).toHaveCount(3)
  await page.getByRole('button', { name: 'Ubah postingan' }).first().click()
  await expect(page.getByRole('radio')).toHaveCount(3)
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})

test('facts for the AI can be added and stay after a reload', async ({ page }) => {
  await page.goto('/user/automation')
  await page.getByRole('tab', { name: 'Bekal AI' }).click()
  await expect(page.getByText('Gratis ongkir se-Jawa.', { exact: false })).toBeVisible()
  await page.locator('button.btn-primary').filter({ has: page.locator('svg, span') }).first().click()
  await page.locator('#fact-topic').fill('Garansi')
  await page.locator('#fact-content').fill('Tukar dalam 7 hari')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Garansi' })).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Bekal AI' }).click()
  await expect(page.getByRole('heading', { name: 'Garansi' })).toBeVisible()
})

test('a rule can ask for an email, remind and limit its answers', async ({ page }) => {
  await page.goto('/user/automation')
  await expect(page.getByText('Tanya harga')).toBeVisible()
  await page.locator('button.btn-primary').first().click()
  await page.locator('#rule-name').fill('E-book')
  await page.locator('#rule-keywords').fill('ebook')
  await page.locator('#rule-reply').fill('Cek DM ya')
  await page.locator('#rule-dm').fill('Mau e-book-nya?')
  await page.locator('#rule-link').fill('https://toko.example.com')
  await page.locator('#rule-link-title').fill('Buka')
  await page.locator('#rule-button').fill('Mau')
  await page.locator('#rule-link-text').fill('Ini e-book-nya')
  await page.locator('#rule-ask').selectOption('email')
  await page.locator('#rule-remind').selectOption('180')
  await page.locator('#rule-limit').selectOption('24')
  await page.locator('#rule-limit-count').fill('2')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.locator('#rule-ask-text').fill('Emailnya apa, buat kirim e-book?')
  await page.locator('#rule-remind-text').fill('E-book-nya sudah dibuka?')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByText('Mengingatkan setelah 3 jam bila link belum dibuka')).toBeVisible()
  await expect(page.getByText('Maksimal 2× per orang, per hari')).toBeVisible()
  await page.getByRole('button', { name: 'Ubah', exact: true }).last().click()
  await expect(page.locator('#rule-ask-text')).toHaveValue('Emailnya apa, buat kirim e-book?')
})

test('a contact keeps its notes and comes back on Home when it is due', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/user/contact')
  await page.getByRole('button', { name: 'budi.santoso' }).click()
  await page.getByRole('button', { name: 'Tertarik' }).last().click()
  await page.getByLabel('Tag, pisahkan dengan koma').fill('VIP, grosir')
  await page.getByLabel('Ingatkan aku menghubungi lagi').fill('2026-01-01T09:00')
  await page.getByPlaceholder('Soal apa?').fill('Tanya stok hitam')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByText('grosir', { exact: true })).toBeVisible()
  await page.goto('/user/dashboard')
  await page.getByRole('link', { name: '1 kontak waktunya dihubungi lagi' }).click()
  await expect(page.getByText('Tanya stok hitam')).toBeVisible()
  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Ekspor CSV' }).click()
  expect((await saved).suggestedFilename()).toBe('sosmio-kontak.csv')
  await page.getByRole('link', { name: 'Buka DM' }).click()
  await expect(page.getByText('Sudah sampai kak, makasih')).toBeVisible()
  await page.getByRole('button', { name: 'Kontak', exact: true }).click()
  await expect(page.getByLabel('Tag, pisahkan dengan koma')).toHaveValue('VIP, grosir')
})

test('opening questions are kept and a mention rule needs no keywords', async ({ page }) => {
  await page.goto('/user/automation')
  await page.getByRole('tab', { name: 'Pembuka DM' }).click()
  await expect(page.getByLabel('Pertanyaan 1')).toHaveValue('Ongkirnya berapa?')
  await page.getByRole('button', { name: 'Tambah pertanyaan' }).click()
  await page.getByLabel('Pertanyaan 2').fill('Jam buka?')
  await page.getByRole('button', { name: 'Simpan ke Instagram' }).click()
  await expect(page.getByRole('alert')).toContainText('Isi semua')
  await page.getByLabel('Jawaban').last().fill('Setiap hari 09.00-21.00')
  await page.getByRole('button', { name: 'Simpan ke Instagram' }).click()
  await expect(page.getByText('Sudah tampil di Instagram')).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Pembuka DM' }).click()
  await expect(page.getByLabel('Pertanyaan 2')).toHaveValue('Jam buka?')
  await page.getByRole('tab', { name: 'Aturan' }).click()
  await page.locator('button.btn-primary').first().click()
  await page.locator('#rule-name').fill('Makasih mention')
  await page.locator('#rule-channel').selectOption('mention')
  await expect(page.locator('#rule-keywords')).toHaveCount(0)
  await page.locator('#rule-reply').fill('Makasih sudah mention kami!')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByText('Menyebut kamu di story mereka')).toBeVisible()
})

test('older comments are shown before anything is answered', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/user/comment')
  await page.getByRole('button', { name: 'Cari komentar lama' }).click()
  await page.locator('#missed-post').selectOption('1801')
  await page.getByRole('button', { name: 'Cari', exact: true }).click()
  await expect(page.getByText('3 komentar belum dijawab, 1 cocok dengan aturan aktif.')).toBeVisible()
  await expect(page.getByText('@wulan.s → Tanya harga')).toBeVisible()
  await page.getByRole('button', { name: 'Balas 1 komentar' }).click()
  await expect(page.getByText('1 balasan mengantre, selesai sekitar 2 menit')).toBeVisible()
})

test('a story can mention accounts', async ({ page }) => {
  await page.goto('/user/schedule')
  await expect(page.getByText('Belum ada postingan terjadwal')).toBeVisible()
  await page.locator('button.btn-primary').first().click()
  await expect(page.locator('#post-mentions')).toHaveCount(0)
  await page.locator('#post-kind').selectOption('story')
  await page.locator('#post-files').setInputFiles('public/icon-1024.png')
  await expect(page.getByRole('button', { name: 'Hapus file' })).toBeVisible()
  await page.locator('#post-mentions').fill('@toko/salah')
  await page.getByRole('button', { name: 'Jadwalkan', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Cek username-nya')
  await page.locator('#post-mentions').fill('@toko.contoh, kopi_sudut')
  await page.getByRole('button', { name: 'Jadwalkan', exact: true }).click()
  await page.getByRole('button', { name: 'Ubah postingan' }).click()
  await expect(page.locator('#post-mentions')).toHaveValue('toko.contoh, kopi_sudut')
})

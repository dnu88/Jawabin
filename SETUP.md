# Setup Sosmio (sebelumnya Jawabin)

Tanpa env Supabase, aplikasi berjalan dalam **mode demo** (data lokal browser).
Status bukti dan gate migrasi: [`docs/audit/unified-login-migration.md`](docs/audit/unified-login-migration.md).
Jangan menyamakan deployment Ready, login Jawabin, OAuth Instagram, dan webhook nyata.

## 1. Supabase

Target hosted yang sudah diperiksa: `nfxuugjcvqxjdqvrajum`.
Migrasi `0001_profiles.sql` sampai `0004_notification_activity.sql` sudah diterapkan
secara atomik melalui SQL Editor dan diverifikasi melalui katalog: sembilan tabel
RLS, policy profil milik sendiri, grant update hanya nama, trigger signup, constraint
kanal/arah pesan, dan partial unique index pesan. Eksekusi manual belum tentu tampil
pada migration history; **jangan jalankan ulang hanya karena history kosong**.

- Auth Site URL: `https://sosmio.my.id`. Redirect yang diizinkan: domain itu dan `https://jawabin-kc75.vercel.app` (2026-12-23).
- Signup UI nyata membuat profil Danu dengan paket `free`; email dikonfirmasi pengguna,
  lalu login dan akses API terautentikasi berhasil.
- Migrasi `0005_instagram_unified_login.sql` **sudah diterapkan** (2026-11-15, dalam transaksi);
  readback katalog: kolom Unified ada, RPC hanya `service_role`, RLS aktif.
- Migrasi `0008_account_checks.sql` **sudah diterapkan** (2026-11-16): riwayat pemeriksaan langganan
  per akun (`public.account_checks`, RLS tanpa policy). Dipakai `GET /api/accounts/health` dan cron.
- Migrasi `0007_webhook_deliveries.sql` **sudah diterapkan** (2026-11-16, satu transaksi; readback: tabel + 2 indeks,
  RLS aktif, 0 policy, hanya `service_role` yang menulis). Tabel ini mencatat setiap POST ke `/api/webhook/meta`
  (lihat bagian "Membaca jejak webhook"), karena log runtime Vercel hanya bertahan sekitar satu jam di plan Hobby.
- Migrasi `0006_rate_limits.sql` **sudah diterapkan** (2026-11-15, satu transaksi + readback; dibaca ulang
  2026-11-16: tabel `rate_limits` dan fungsi `hit_rate_limit` ada). Rate limit aktif (lihat bagian "Rate limit").
- Jangan menjalankan `supabase db reset` terhadap proyek hosted.

Untuk proyek baru, jalankan migrasi yang sudah direview berurutan; ambil URL, anon key,
dan service-role key melalui dashboard tanpa menyalinnya ke chat/log/dokumen.

## 2. Vercel dan env

Target: `dnu88s-projects/jawabin-kc75`, URL utama `https://sosmio.my.id`; `https://jawabin-kc75.vercel.app` tetap aktif.
DNS di Sumopod: dua record A `@` ke `216.198.79.1` dan `64.29.17.1`.
Deployment Unified `dpl_97ZN7bB64mHeSJUPGFMC7fRx5ub3` READY (lihat audit).

| Env | Penggunaan |
| --- | --- |
| `VITE_SUPABASE_URL` | URL publik Supabase |
| `VITE_SUPABASE_ANON_KEY` | Anon key publik; akses tetap dibatasi RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Rahasia server, jangan beri awalan `VITE_` |
| `ENCRYPTION_KEY` | Rahasia server, 64 karakter hex; pertahankan kunci lama |
| `INSTAGRAM_LOGIN_MODE=unified` | Pilihan eksplisit untuk koneksi OAuth baru setelah migrasi siap |
| `META_APP_ID=1128649916573434` | App Jawabin Testing |
| `META_APP_SECRET` | Rahasia app Meta; hanya server |
| `META_LOGIN_CONFIG_ID=2478745309323339` | Konfigurasi Unified Login yang sudah tersimpan |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | Tetap simpan bila ada akun/alur legacy Instagram Login |
| `META_VERIFY_TOKEN` | Rahasia untuk verifikasi callback webhook |
| `CRON_SECRET` | Rahasia untuk `/api/cron/accounts`; Vercel mengirimkannya sebagai `authorization: Bearer` |

Env Supabase publik dan dua rahasia server Supabase/enkripsi sudah dikonfigurasi pada
onboarding. `META_APP_ID`, `META_APP_SECRET`, `META_LOGIN_CONFIG_ID`, `INSTAGRAM_LOGIN_MODE=unified`
dan `META_VERIFY_TOKEN` tersimpan di Production (lihat audit).
Jangan mengganti `ENCRYPTION_KEY`: token dan key AI lama akan tidak terbaca.
`INSTAGRAM_GRAPH_BASE` hanya untuk stub tes legacy; jangan isi di produksi.
Mode global memilih OAuth baru, bukan mengubah semua akun: routing/token mengikuti
`accounts.auth_mode` (`instagram_login` atau `unified_login`). Tanpa mode eksplisit,
legacy tetap menjadi default. Jangan mengganti kredensial legacy dengan kredensial Meta.

## Membaca jejak webhook

Setiap pengiriman Meta ke `/api/webhook/meta` meninggalkan satu baris di
`public.webhook_deliveries` (hanya `service_role`; RLS tanpa policy menahan `anon`).
Kolom yang dibaca pertama: `received_at`, `outcome` (`handled`, `ignored`,
`storage_failed`, `rejected`), `http_status`, `auth_mode`, dan `detail`.

- Tidak ada baris saat DM dikirim → Meta tidak mengirim; periksa setelan akun Instagram,
  langganan per akun (`subscribed_apps`), lalu Advanced Access/App Review.
- `detail` berisi `message:stored` → inbound jalan; lanjut uji balasan kata kunci.
- `message:unknown account` → `entry.id` di `payload` tidak cocok dengan
  `accounts.platform_user_id` akun yang tersambung.
- `outcome=rejected` → `detail` menyebut secret yang tidak cocok; `payload` ikut disimpan
  (hanya untuk delivery yang ditolak atau gagal disimpan). Baris lebih tua dari 14 hari
  dibersihkan sesekali oleh server.

## 3. Meta: Unified Login, bukan sekadar ganti App ID

Konfigurasi eksternal sudah dibaca ulang:

- **Jawabin Testing** `1128649916573434`, **Published** (dipublikasikan 2026-11-16 lewat dashboard; sebelumnya Unpublished), terkait business Danu Budiarto
  `247027059222350` (bukan indo.explained).
- Tester `danubudiarto` diterima (Pending hilang). Status Business/Creator adalah
  keterangan pengguna; verifikasi independen masih pending.
- `instagram_basic`, `instagram_manage_comments`, `instagram_manage_messages`: Ready for testing.
  `public_profile` adalah default app, bukan izin yang sengaja ditambahkan ke konfigurasi.
- CUSTOM **Jawabin Comments DM Testing**, General, System-user access token,
  expiry 60 hari, hanya Instagram accounts wajib; Pages, ads, katalog, pixel tidak dipilih.
- Config `2478745309323339`; setup menunjukkan **Instagram Login Compatible Selected**.
- Redirect: `https://sosmio.my.id/api/instagram/callback` **terbukti** (OAuth selesai 2026-12-23) dan alamat lama
  `https://jawabin-kc75.vercel.app/api/instagram/callback`.

OAuth Unified `@danubudiarto` dan langganan webhook app sudah lolos (lihat audit);
komentar dan DM nyata yang masuk sudah terbukti (2026-11-16 dan 2026-12-23).
Kontrak implementasi Unified: Facebook dialog OAuth (`client_id`, `config_id`,
`redirect_uri`, `response_type=code`, state bertanda tangan), Graph Facebook v27.0,
pertukaran `/oauth/access_token`, `/me?fields=client_business_id` (bukan ID Instagram),
`/me/assigned_instagram_accounts` berhalaman, lalu profil masing-masing ID Instagram.
SUAT tidak memakai `ig_exchange_token`/`ig_refresh_token`; kedaluwarsa memerlukan reconnect.
DM memakai `POST /IG_ID/messages`; langganan akun memakai `/IG_ID/subscribed_apps`
untuk `comments,messages`, diikuti readback. Periksa kepemilikan semua akun sebelum
write/subscription; token terenkripsi dan metadata internal tidak dikirim ke browser.

Setelah gate tes/migrasi/deploy hijau, verifikasi OAuth dan subscription secara terpisah.
Callback webhook yang aktif: `https://jawabin-kc75.vercel.app/api/webhook/meta` (tetap jalan setelah pindah domain),
verify token harus cocok dengan env server. Simpan dan baca ulang konfigurasi sebelum
mengklaim webhook aktif. Tester/Standard access tidak menjamin event komentar terkirim:
dokumentasi persyaratan Live/Advanced masih perlu diselesaikan, bukan alasan mengubah app ke Live.

## 4. Verifikasi yang dapat direproduksi

```sh
# Dari root repo, Node sesuai package.json; tidak menghubungi Meta.
npm ci
npm test
npm run build
npm run test:e2e
# Jika bundled browser tidak tersedia tetapi Chrome sistem ada:
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
# Infrastruktur lokal terisolasi + Graph stub, bukan Meta nyata:
npm run test:integration
```

Suite integrasi memerlukan Supabase lokal dan env server yang diambil secara aman:
`JAWABIN_INTEGRATION=1`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
Salin seluruh migrasi terbaru ke proyek scratch sebelum reset **lokal**; pastikan output
menampilkan setiap migrasi yang diharapkan. Tanpa prasyarat, hasil skipped bukan pass.
Instruksi tes SQL migrasi dan gate review ada di audit; hasil Unified terbaru masih pending.

```sh
curl --fail-with-body https://sosmio.my.id/api/health
# Tanpa Authorization harus 401; jangan cetak JWT ke terminal/log.
curl -s -o /dev/null -w '%{http_code}\n' https://sosmio.my.id/api/chats
```

Login melalui UI, lalu lihat Network untuk `/api/profile`, `/api/dashboard`, `/api/chats`:
ketiganya sudah 200 pada onboarding dengan JWT valid; akses chats anonim sudah 401.
Jangan membagikan header Authorization atau callback yang mengandung code/state.

## 5. Batas izin pengujian

Belum disetujui: DM/komentar/post nyata, auto-reply nyata, permintaan AI berbayar,
Live mode, atau App Review. Jangan mengaktifkan aturan sebelum persetujuan akun/post,
isi balasan, dan dampak eksternal. OAuth sukses bukan bukti inbound/outbound end-to-end.

Struktur: `src/` UI, `api/index.js` router, `server/` backend,
`supabase/migrations/` skema. `npm run dev` untuk demo; `npx vercel dev` untuk API lokal.
Fitur mock dan rencana lanjutan tetap tercatat di [`PLAN.md`](PLAN.md).

## Penghapusan data (diminta Meta)

- Halaman publik instruksi: `https://ALAMAT-KAMU/data-deletion`. Isi alamat ini di Meta →
  **App settings → Basic → Data deletion instructions URL**.
- Pengguna menghapus akunnya sendiri dari **Pengaturan → Profil → Hapus akun**. Server memanggil
  `auth.admin.deleteUser`, dan semua tabel ikut terhapus lewat `ON DELETE CASCADE`.

## Rate limit

`supabase/migrations/0006_rate_limits.sql` membuat penghitung request. Karena sudah diterapkan di hosted, server membatasi
tiap pengguna: 120 request per menit secara umum, 10 per menit untuk simpan pengaturan AI, 30 per menit untuk
kirim balasan dan DM, 5 per jam untuk hapus akun; callback OAuth dibatasi 30 per menit per alamat IP.
Webhook Meta dan `/api/health` tidak dibatasi. **Selama migrasi ini belum dijalankan, pembatasan tidak aktif**
(request tetap dilayani dan log Vercel mencatat peringatan). Angkanya ada di `server/ratelimit.js`.

## Balasan tertunda (penjadwal)

Aturan dengan jeda masuk ke tabel `automation_jobs`. `pg_cron` memeriksanya tiap 10 detik dan memanggil `POST /api/cron/jobs` hanya bila
ada yang jatuh tempo. Rahasia yang sama disimpan di dua tempat: `JOB_RUNNER_SECRET` di Vercel (Production) dan `job_runner_secret` di
Supabase Vault. Untuk project baru: pasang migrasi 0012, isi kedua rahasia, lalu jalankan `supabase/scheduler.sql`.

## Konten terjadwal

Buat konfigurasi Facebook Login for Business kedua dengan izin yang sama ditambah `instagram_content_publish`, lalu isi ID-nya di
`META_PUBLISH_CONFIG_ID` (Vercel, Production) dan deploy ulang. Terpasang 2026-12-26: "Sosmio Posting" (`1156054630548631`), token system user
60 hari, aset akun Instagram wajib, empat izin. Tanpa itu halaman hanya bisa menyimpan draf. Akun harus dihubungkan ulang
lewat tombol **Izinkan posting**. Penjadwalnya sama dengan balasan tertunda; `supabase/scheduler.sql` aman dijalankan ulang.

### Penyimpanan file (Cloudflare R2)

Paket gratis Supabase berhenti di 50 MB per file, jadi file postingan memakai R2 (`server/storage.js`). Bucket privat `sosmio-posts`, CORS
hanya `PUT` dari `https://sosmio.my.id`, dan kunci "Sosmio posts" yang cuma berlaku untuk bucket itu. Empat variabel Vercel (Production):
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`. Tanpa semuanya, kode kembali ke bucket Supabase dan batas 50 MB.

## Threads

Threads memakai app ID dan secret sendiri (Use cases → Access the Threads API → Settings). Isi `THREADS_APP_ID` dan `THREADS_APP_SECRET` di
Vercel, daftarkan `https://sosmio.my.id/api/threads/callback` sebagai Redirect Callback URL, lalu jalankan ulang `supabase/scheduler.sql`.
Sebelum App Review hanya Threads Tester yang bisa terhubung, dan profilnya harus publik. Terpasang 2026-12-26: app ID `1172733842465822`,
callback, dan tester `@danubudiarto` (undangan sudah diterima).

## Facebook Page

Buat konfigurasi Facebook Login for Business ketiga: token system user 60 hari, aset **Pages** wajib, dan izin `pages_show_list`,
`pages_read_engagement`, `pages_read_user_content`, `pages_manage_metadata`, `pages_manage_engagement`, `pages_manage_posts`. Isi ID-nya di
`FACEBOOK_LOGIN_CONFIG_ID` (Vercel, Production), daftarkan `https://sosmio.my.id/api/facebook/callback` di Facebook Login for Business →
Settings, lalu deploy ulang. Webhook Page (`feed`) didaftarkan otomatis oleh server saat Page dihubungkan. Terpasang
2026-12-26: "Sosmio Facebook Page" (`1583068226987758`).

## YouTube

Project Google Cloud `sosmio` (akun `danubudiarto88@gmail.com`, tanpa tagihan) dengan YouTube Data API v3 dan client OAuth "Sosmio web".
Callback: `https://sosmio.my.id/api/youtube/callback`. Vercel (Production): `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`. Setelah migrasi 0019,
jalankan ulang `supabase/scheduler.sql`.

- Status app masih **Testing**: hanya pengguna uji yang terdaftar yang bisa terhubung, dan aksesnya berakhir tiap 7 hari. Untuk umum, app harus
  dipublikasikan dan diverifikasi Google.
- Kuota bawaan per hari untuk seluruh app: 100 unggahan dan 10.000 unit. Pengecekan komentar memakai sekitar 720 unit per channel dan tiap
  balasan 50 unit, jadi minta tambahan kuota sebelum mendekati 10 channel.

## Tombol DM

Ketukan tombol datang lewat field webhook `messaging_postbacks`. Field itu harus aktif di dashboard Meta (tingkat app) dan di tiap akun;
yang kedua dipasang otomatis saat akun terhubung atau dicek. Keduanya aktif sejak 2026-12-26 (akun `danubudiarto` dibaca ulang). Kalau Meta menolaknya, komentar dan DM biasa tetap jalan.

## Email pendaftaran (SMTP)

Terpasang 2026-12-23: Resend (`smtp.resend.com:465`, user `resend`), pengirim `Sosmio <noreply@sosmio.my.id>`, batas Supabase
30 email per jam. Kuota gratis Resend 100 email per hari dan 3.000 per bulan. API key hanya ada di Supabase.

- DNS di Sumopod: TXT `resend._domainkey` dan `_dmarc`, CNAME `rsend` dan `send`.
- Teks email: `supabase/email/confirmation.html` dan `recovery.html`. File ini salinan; perubahan harus dipasang juga di
  Supabase → **Authentication → Emails**. Subjek: "Konfirmasi email kamu di Sosmio" dan "Buat kata sandi baru untuk Sosmio".

## Tombol login Google

Tombol "Lanjutkan dengan Google" hanya tampil kalau `VITE_GOOGLE_LOGIN=1` di Vercel. Isi variabel itu setelah
penyedia Google aktif di Supabase (**Authentication → Providers → Google**); tanpa itu tombolnya gagal.

## App Review Meta

Jawaban formulir: [`docs/meta-app-review.md`](docs/meta-app-review.md). Naskah video:
[`docs/meta-review-video-script.md`](docs/meta-review-video-script.md).

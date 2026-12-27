# Sosmio

Balasan otomatis untuk komentar dan DM, plus jadwal posting, untuk orang yang mengelola banyak akun media sosial.
Live di [sosmio.my.id](https://sosmio.my.id). Nama lamanya, Jawabin, masih dipakai di repo dan project Vercel.

| Mau tahu | Baca |
| --- | --- |
| Untuk siapa dan apa yang dibuat | [`docs/PRD.md`](docs/PRD.md) |
| Yang sedang dan akan dikerjakan | [`PLAN.md`](PLAN.md) |
| Menyiapkan Supabase, Vercel, Meta, dan lainnya | [`SETUP.md`](SETUP.md) |
| Aturan menulis kode di sini | [Arsip rencana, bagian Konvensi](docs/archive/plan-2026-12-27.md#konvensi) |
| Yang sudah berubah | [`docs/changelog/CHANGELOG.md`](docs/changelog/CHANGELOG.md) |

## Menjalankan

Butuh Node 20.19+ atau 22.12+.

```
npm ci
npm run dev        # tanpa env: mode demo, data tiruan di browser, tanpa login
npm test           # tes unit
npm run test:e2e   # tes tampilan (PLAYWRIGHT_CHANNEL=chrome memakai Chrome sistem)
npm run build
```

## Isi repo

```
api/index.js            Satu-satunya Vercel Function: daftar semua rute /api
server/routes/          Handler tiap rute
server/platform.js      Aksi yang sama untuk semua platform
server/instagram.js, facebook.js, threads.js, youtube.js   Koneksi ke tiap platform
server/autoreply.js     Memilih aturan dan membalas komentar
server/chat.js          DM masuk, balasan otomatis, ambil alih
server/aireply.js       Jawaban AI beserta Bekal AI
server/posts.js         Menerbitkan konten terjadwal
server/jobs.js          Balasan tertunda, dipanggil penjadwal database
supabase/migrations/    Skema database, dipasang manual berurutan
supabase/scheduler.sql  Penjadwal di dalam database
src/api.js              Satu pintu data untuk tampilan, termasuk mode demo
src/pages/              Halaman
tests/                  unit, e2e, integration, sql
```

## Rilis

Branch utama adalah `claude/elegant-hamilton-vormhk`; tidak ada `main`. Setiap push ke sana langsung dirilis Vercel, jadi pasang migrasi
**sebelum** push dan pastikan semua tes lolos.

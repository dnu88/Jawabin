# Aturan kerja di repo ini

Baca `docs/PRD.md` sebelum menambah fitur, dan `PLAN.md` untuk urutan kerja. Fitur di luar "Rilis pertama" ditolak dulu, kecuali pemilik memintanya.

## Cara menulis kode

- Perubahan terkecil yang menyelesaikan masalah sampai tuntas. Pakai yang sudah ada di repo, lalu bawaan platform, baru kode baru. Jangan
  tambah dependensi untuk beberapa baris.
- Jangan pernah memangkas validasi input, keamanan, aksesibilitas, atau penanganan error yang mencegah data hilang.
- Logika baru yang tidak sepele punya satu tes kecil. Jalan pintas yang disengaja ditandai `// shortcut: <batasnya>, <kapan diganti>`.
- Komentar kode berbahasa Inggris dan hanya menjelaskan alasan. Pesan commit: `type: deskripsi singkat`.

## Server

- Server memakai service role, jadi RLS tidak melindungi. **Setiap query wajib difilter `user_id`.** Tabel baru: aktifkan RLS dan cabut akses
  `anon` serta `authenticated`.
- Tetap satu function. Rute baru = satu baris di `api/index.js`; rute yang mengubah data diberi `[modul, aksi]` dan teksnya di `src/locales/*.json`.
- Token dan kunci disimpan lewat `encrypt()`, tidak pernah dikirim ke browser, log, atau pesan error.
- Webhook: gagal menyimpan dijawab 500 supaya Meta mengirim ulang. Setelah tersimpan, error hanya dicatat. Jangan pernah mengirim ulang balasan otomatis.
- DM keluar hanya lewat `sendMessage` atau `sendPrivateReply`; jalur lain membuat bot mengira pemiliknya sudah menjawab.
- Jawaban AI hanya lewat `server/aireply.js`.
- Bentuk data platform diambil dari dokumentasi resminya, bukan ingatan. Fitur dianggap terbukti setelah berhasil di akun nyata.
- Batas teks DM adalah 1000 **byte** UTF-8 (`textBytes()`).

## Tampilan

- Data hanya lewat `src/api.js`, dengan cabang server dan cabang demo. Bila `seed()` berubah, naikkan `VERSION`.
- Teks lewat `t()` dengan versi Indonesia dan Inggris di `src/i18n.js`. Teks legal ada di `src/legal.js`; ubah kedua bahasa bersamaan, juga tanggalnya di `src/pages/Legal.vue`.
- Dipakai terutama dari HP: cek lebar 390 px. Tab bawah maksimal lima; halaman lain masuk ke Lainnya.
- Halaman baru didaftarkan di `builtPages` (`src/menu.js`).
- Jangan menyalin teks, tata letak, atau gaya dari produk lain.

## Rilis

1. `npm test`, `npm run build`, dan `npm run test:e2e` lolos.
2. Migrasi diuji di dalam transaksi yang dibatalkan, dipasang, dibaca ulang, baru kode di-push. Jangan `db reset` database hosted.
3. Setelah push, pastikan CI hijau, Vercel sukses, dan perubahannya terlihat di `sosmio.my.id`.
4. Perbarui changelog dan, bila statusnya berubah, `PLAN.md`.

Minta izin pemilik sebelum: memposting atau membalas secara publik, menghapus data, mengaktifkan tagihan, atau mengajukan App Review.

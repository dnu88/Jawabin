# Rencana kerja Sosmio

Hanya berisi yang sedang dan akan dikerjakan. Tujuan produk ada di [`docs/PRD.md`](docs/PRD.md), yang sudah selesai di
[`changelog`](docs/changelog/CHANGELOG.md), dan catatan sebelum 2026-12-27 di [`arsip`](docs/archive/plan-2026-12-27.md).

## Sekarang

1. **Membuktikan yang belum terbukti di akun nyata** (tabel di bawah).
2. **App Review Meta.** Selesai bila orang di luar daftar tester bisa menghubungkan Instagram dan komentarnya terjawab.

Setelah dua ini selesai, buka pendaftaran. Fitur baru menunggu masukan pengguna nyata.

## Bukti di akun nyata

| Fitur | Status |
| --- | --- |
| Instagram: balas komentar, DM, DM bertombol lalu link | Terbukti 2026-12-26 |
| Instagram, Threads, Facebook: satu gambar terjadwal sekaligus | Terbukti 2026-12-27 |
| Threads dan Facebook: balasan komentar otomatis | Terbukti 2026-12-26 |
| YouTube: koneksi dan baca komentar | Terbukti 2026-12-27 |
| YouTube: video terjadwal | Terbukti 2026-12-27 (MS102) |
| YouTube: balasan komentar otomatis | Belum: aturan "Tes balasan YouTube" aktif di video MS102 sejak 2026-12-30, matikan setelah tes |
| Ambil alih dari aplikasi Instagram | Terbukti 2026-12-27: balasan pemilik dikenali dan jeda 1 jam tercatat |
| Jawaban AI dan Bekal AI | Belum: belum ada kunci AI |
| Reaksi emoji pemilik mengeluarkan chat dari antrean | Terbukti 2026-12-27 |
| Pembuka DM | Membaca dari Instagram terbukti; menyimpan dan menjawab belum, menunggu teks dari pemilik |
| Mention di story | Belum: harus dibuat dari aplikasi Instagram, karena sebutan lewat API tidak menghasilkan mention. Aturan "Tes mention story" di `@danubudiarto` sudah siap dan nonaktif |
| Story terjadwal di Instagram | Terbukti 2026-12-27 di `@dapur.motion` |
| Komentar lama | Mencari terbukti 2026-12-27; membalas belum |
| Pengingat link dan pertanyaan email atau nomor HP | Belum: butuh akun lain yang mengetuk tombol |
| Wajib follow sebelum link | Belum: butuh akun yang belum follow |
| Video di Instagram, Threads, dan Facebook | Belum |
| Unggah video lewat formulir | Belum: browser uji tertutup saat mengunggah, penyebab belum diketahui |
| STOP dan MULAI lewat DM | Belum: butuh akun lain yang mengirim DM |
| Hapus akun | Belum dicoba dengan akun percobaan |

## Menunggu pihak lain

| Yang ditunggu | Untuk | Rujukan |
| --- | --- | --- |
| Verifikasi bisnis Meta: diminta dokumen yang memuat nama resmi dan nomor telepon | App Review | [verifikasi bisnis](docs/meta-business-verification.md) |
| Rekaman layar tiap izin, dibuat pemilik | App Review | [naskah video](docs/meta-review-video-script.md), [isi formulir](docs/meta-app-review.md) |
| Verifikasi app Google | YouTube untuk umum; sebelum itu koneksi putus tiap 7 hari | [`SETUP.md`](SETUP.md) |

## Tanggal penting

| Tanggal | Yang berakhir |
| --- | --- |
| 2027-01-03 | Koneksi YouTube Indo Explained |
| 2027-02-24 | Koneksi Threads dan Instagram `@dapur.motion` |
| 2027-02-25 | Koneksi Instagram dan Facebook `danubudiarto` |

Perpanjang dengan menghubungkan ulang. Jangan tekan **Putuskan**: aturan akun itu ikut terhapus.

## Risiko terbuka

- **Safe Browsing** pernah menandai domain lalu bersih lagi. Cek tepat sebelum mengirim App Review
  ([catatan](docs/audit/safe-browsing-remediation.md)).
- **Teks dari Repliz** masih tersisa di `src/locales/*.json`, sebagian besar di halaman yang hanya tampil di mode demo.
- **Halaman tiruan** di Pengaturan (sesi, 2FA, transaksi, API, webhook, dan lainnya) hanya tampil di mode demo. Hapus, bukan disambungkan,
  kecuali PRD memintanya.
- **Balasan AI dibuat sebelum webhook menjawab Meta.** Penyedia AI yang lambat bisa memicu kiriman ulang; duplikatnya sudah ditolak.
- **Daftar model AI** di `src/pages/setting/ai/providers.js` belum dicek ke penyedianya.
- **Kuota YouTube** cukup untuk kurang dari 10 channel.

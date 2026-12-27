# Rencana kerja Sosmio

Hanya berisi yang sedang dan akan dikerjakan. Tujuan produk ada di [`docs/PRD.md`](docs/PRD.md), yang sudah selesai di
[`changelog`](docs/changelog/CHANGELOG.md), dan catatan sebelum 2026-12-27 di [`arsip`](docs/archive/plan-2026-12-27.md).

## Sekarang

1. **Tampilan sendiri.** Beranda jadi antrean kerja lintas akun, aturan tampil sebagai contoh percakapan, dan warna, sudut, serta font yang
   sama dengan Repliz diganti. Selesai bila semua halaman memakai gaya baru di HP dan desktop, dan Beranda menampilkan komentar serta DM yang
   menunggu dari semua akun.
2. **Membuktikan yang belum terbukti di akun nyata** (tabel di bawah).
3. **App Review Meta.** Selesai bila orang di luar daftar tester bisa menghubungkan Instagram dan komentarnya terjawab.

Setelah tiga ini selesai, buka pendaftaran. Fitur baru menunggu masukan pengguna nyata.

## Bukti di akun nyata

| Fitur | Status |
| --- | --- |
| Instagram: balas komentar, DM, DM bertombol lalu link | Terbukti 2026-12-26 |
| Instagram, Threads, Facebook: satu gambar terjadwal sekaligus | Terbukti 2026-12-27 |
| Threads dan Facebook: balasan komentar otomatis | Terbukti 2026-12-26 |
| YouTube: koneksi dan baca komentar | Terbukti 2026-12-27 |
| YouTube: video terjadwal | Menunggu MS102, 2026-12-27 pukul 16.00 WIB |
| YouTube: balasan komentar otomatis | Belum |
| Ambil alih dari aplikasi Instagram | Belum: butuh satu DM dibalas dari Instagram |
| Jawaban AI dan Bekal AI | Belum: belum ada kunci AI |
| Wajib follow sebelum link | Belum: butuh akun yang belum follow |
| Video di Instagram, Threads, dan Facebook | Belum |
| Unggah video lewat formulir | Belum: browser uji tertutup saat mengunggah, penyebab belum diketahui |
| Hapus akun | Belum dicoba dengan akun percobaan |

## Menunggu pihak lain

| Yang ditunggu | Untuk | Rujukan |
| --- | --- | --- |
| NIB, lalu verifikasi bisnis Meta | App Review | [verifikasi bisnis](docs/meta-business-verification.md) |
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

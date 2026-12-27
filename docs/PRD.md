# PRD Sosmio

Versi 2026-12-27. Dokumen ini menjawab "untuk siapa, dan apa yang masuk". Urutan kerja ada di [`PLAN.md`](../PLAN.md).

## Masalah

Orang yang memegang banyak akun media sosial kehabisan waktu untuk pekerjaan berulang: menjawab pertanyaan yang sama di komentar dan DM,
berpindah-pindah akun, dan memposting konten yang sama ke beberapa platform. Komentar yang penting ikut tenggelam.

## Pengguna

| Pengguna | Yang paling dibutuhkan |
| --- | --- |
| **Pengelola media sosial** (admin, freelancer, agensi kecil), pengguna utama | Satu daftar kerja untuk semua akun |
| Kreator konten | Link terkirim otomatis lewat DM, dan sekali jadwal untuk banyak platform |
| UMKM | Pertanyaan harga, stok, dan ongkir terjawab saat mereka sibuk |

Bila kebutuhan mereka bertabrakan, pengelola banyak akun didahulukan. Semua dipakai terutama dari HP.

## Rilis pertama

Gratis, khusus akun Instagram profesional.

1. Menghubungkan beberapa akun Instagram.
2. Beranda berisi komentar dan DM yang menunggu dijawab, dari semua akun, dan bisa dikerjakan satu per satu.
3. Aturan balasan otomatis: kata kunci, teks sama, atau AI. Balas di komentar, kirim DM, atau link lewat tombol.
4. Ambil alih: bot berhenti di satu chat saat pemiliknya menjawab sendiri.
5. Bekal AI: fakta yang boleh dipakai AI, dengan kunci AI milik pengguna.
6. Jadwal posting gambar, video, dan story.
7. Laporan, kontak dengan catatan dan pengingat, dan hapus akun mandiri.

Threads, Facebook Page, dan YouTube sudah jalan untuk akun uji. Masing-masing dibuka untuk umum setelah izin platformnya lolos.

## Nanti, setelah ada pengguna nyata

Pertanyaan pembuka DM, balasan mention story, sinkronisasi komentar lama, template aturan, anggota tim, paket berbayar, TikTok, dan LinkedIn. Rincian:
[perbandingan dengan Repliz](audit/repliz-parity-2026-12-27.md).

## Tidak dibuat

- Membalas postingan orang lain secara otomatis, atau pesan massal dari akun pribadi: rawan spam dan membahayakan akun pengguna.
- Bayar kripto, afiliasi, dan pembuat gambar AI: bukan masalah yang diselesaikan produk ini.
- Tab keenam di HP. Fitur baru masuk ke halaman yang sudah ada.

## Prinsip

- **Tidak pernah mengirim dua kali.** Balasan yang hilang lebih baik daripada balasan ganda.
- **Manusia menang atas bot.** Begitu pemilik menjawab, bot mundur.
- **Kegagalan terlihat.** Pesan yang gagal tampil di tempatnya beserta alasannya.
- **Izin sesedikit mungkin**, dan token selalu tersimpan terenkripsi.
- **Tampilan dan teks buatan sendiri.**

## Ukuran berhasil

Angka di bawah adalah usulan awal, belum berdasarkan data pengguna. Tinjau ulang sebulan setelah rilis.

| Ukuran | Usulan target | Sumber |
| --- | --- | --- |
| Pendaftar yang menghubungkan minimal satu akun | 50% | `accounts` |
| Pengguna terhubung yang mendapat balasan otomatis pertama dalam 24 jam | 50% | `automation_logs` |
| Aksi otomatis yang berhasil terkirim | 95% | `automation_logs.status` |
| Pengguna yang masih memakai Sosmio di minggu keempat | 25% | `activities`, `automation_logs` |

## Syarat rilis

- App Review Meta dan verifikasi bisnis lolos.
- Setiap fitur di "Rilis pertama" terbukti di akun Instagram nyata, bukan hanya lolos tes.
- Tampilan yang berasal dari Repliz sudah diganti.
- Domain bersih di Google Safe Browsing.

# Perbandingan dengan Repliz — 2026-12-27

Sumber: changelog publik (281 perubahan, 3 April sampai 26 Desember 2026: 162 baru, 92 peningkatan, 27 perbaikan), dokumentasi publik, dan
analisis statis REA 6.8.0 atas 8 dari 217 file web publiknya. Tidak ada login, panggilan API, atau kode mereka yang dijalankan.
Bahan mentah ada di `~/riset-repliz/2026-12-27`, sengaja di luar repo.

Aturan: yang ditiru adalah **fungsi**. Teks, tata letak, gambar, dan kode ditulis sendiri.

## Belum ada di Sosmio, bisa dibuat tanpa izin Meta baru

| Urutan | Fitur | Yang terjadi sekarang di Sosmio | Catatan pembuatan |
| --- | --- | --- | --- |
| 1 | Jeda automasi saat pemilik membalas sendiri, plus jeda manual | Aturan tetap menjawab di chat yang sedang ditangani pemilik | Balasan dari aplikasi Instagram datang sebagai `is_echo`; bedakan dari kiriman Sosmio lewat id pesan |
| 2 | Pengetahuan untuk AI (teks dan tanya-jawab) dan AI membaca percakapan sebelumnya | AI hanya melihat satu pesan dan instruksi aturan | Mulai dari teks dan tanya-jawab; file dan situs web belakangan |
| 3 | Pengingat bila link belum diketuk | Klik dihitung, tetapi tidak ada tindak lanjut | Pakai `tracked_links` dan `automation_jobs`; hanya dalam 24 jam sejak pesan terakhir orang itu |
| 4 | Minta email atau nomor HP sebelum link | Tidak ada | Data pribadi: perbarui kebijakan privasi dan alur hapus data dulu |
| 5 | Kontak: tahap, tag, catatan, tindak lanjut, ekspor | Kontak hanya daftar orang | Butuh tabel sendiri; sekarang `contacts` adalah view |
| 6 | Kotak masuk lebih cepat: selesai lalu lanjut, penanda belum dibaca, balas beberapa kali per periode | Satu per satu; batas hanya sekali sehari | Kecil, bisa menumpang tahap lain |

Nomor 1 dan 2 dibuat 2026-12-27 (migrasi 0020). Nilai warna, sudut, dan font di `src/style.css` sama persis dengan CSS Repliz, dan susunan menunya
mirip; pemilik meminta tampilannya dibuat berbeda.

## Berikutnya

Duplikat jadwal ke akun lain, pertanyaan pembuka DM dan link chat, jawab mention story, carousel DM, proses komentar lama (sinkron), template
aturan, broadcast ke chat yang masih dalam 24 jam, operator, lalu TikTok, LinkedIn, dan Google Business Profile.

Membalas DM sampai 7 hari memakai fitur Human Agent Meta, yang perlu diajukan di App Review.

## Tidak ditiru

- Mencari postingan orang lain lalu membalasnya otomatis, dan broadcast lewat akun pribadi Telegram atau WhatsApp: rawan dianggap spam.
- Bayar kripto, program afiliasi, MCP, n8n, dan gambar AI: tidak menambah nilai inti sebelum ada pengguna.

## Batas temuan

- Perilaku fitur diambil dari dokumentasi mereka dan belum dicoba langsung di dalam akun Repliz.
- REA memeriksa 8 modul; keberadaan kode tidak membuktikan fitur itu berjalan.

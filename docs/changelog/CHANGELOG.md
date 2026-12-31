# Changelog

## 2026-12-31 — halaman legal berbahasa Inggris

- Kebijakan Privasi, Ketentuan Layanan, dan Penghapusan Data punya versi Inggris dengan tombol ID/EN. Link seperti `/privacy?lang=en`
  langsung terbuka dalam bahasa Inggris.
- Pilihan bahasa di beranda sekarang sama dengan bahasa aplikasi, jadi terbawa ke halaman lain.
- Beranda menyebut izin mengirim balasan dan menerbitkan postingan; sebelumnya tertulis hanya izin membaca.
- Kebijakan Privasi menyebut Vercel, Supabase, Cloudflare, dan Resend, serta caption yang dikirim ke AI bila diizinkan.

## 2026-12-30 — kata utuh, STOP, dan pesan gagal yang jelas

- Aturan baru mencocokkan **kata utuh**: "cod" tidak lagi kena "barcode", sedangkan "harga" tetap kena "harganya". Pilihan lain: di mana saja
  dalam teks, atau seluruh teks. Aturan lama tidak berubah. Pengecualian mengikuti cara yang sama.
- Orang yang mengirim **STOP** atau **BERHENTI** lewat DM tidak lagi menerima DM otomatis, termasuk dari aturan komentar, sampai mengirim
  **MULAI**. Balasan komentar publik dan balasan manual tetap jalan. Statusnya terlihat di Kontak.
- Kegagalan dari Meta tampil sebagai kalimat yang bisa ditindaklanjuti, dengan kodenya. Pesan yang belum dikenal tampil apa adanya.
- Migrasi 0024. Ide dari [perbandingan dengan Postiz](../audit/postiz-2026-12-30.md); kodenya ditulis sendiri.

## 2026-12-30 — bahan App Review disesuaikan

- Naskah rekaman dan isi formulir memakai nama menu yang sekarang, menyebut pengelola akun dan kreator, dan menjelaskan ambil alih, pengingat
  link, serta pertanyaan email atau nomor HP.
- Verifikasi bisnis: Meta meminta dokumen yang memuat nomor telepon.

## 2026-12-27 — nama operator

- Situs menyebut "Sosmio dioperasikan oleh Danu Luwih Budiarto", sama dengan nama di NIB.

## 2026-12-27 — percobaan sebut akun di story, dibatalkan

- Kolom untuk menyebut akun di story terjadwal sempat dirilis lalu dicabut. Meta menerima `user_tags` dan story-nya terbit, tetapi akun yang
  disebut tidak mendapat mention maupun webhook dalam 5 menit. Pengembang lain melaporkan hal yang sama:
  https://developers.facebook.com/community/threads/1056048044159742
- Story terjadwal di Instagram terbukti terbit (`@dapur.motion`).

## 2026-12-27 — pembuka DM, mention story, dan komentar lama

- **Pembuka DM** (Automasi): sampai 4 pertanyaan per akun Instagram yang tampil di chat kosong, masing-masing dengan jawabannya. Pertanyaan yang
  dibuat di luar Sosmio ditampilkan dulu sebelum diganti. Bila Instagram menolak, pertanyaan dan jawaban lama tetap berlaku.
- **Mention di story**: jenis aturan baru, memakai teks sama atau AI.
- **Cari komentar lama** (Pesan): memeriksa 50 komentar terbaru di satu postingan Instagram, menampilkan yang akan dibalas, lalu membalas satu per
  satu dengan jeda 90 detik. Komentar lebih dari 7 hari dilewati bila aturannya mengirim DM, karena Meta menolak DM-nya.
- Chat yang kamu jawab dengan reaksi emoji dikeluarkan dari antrean Beranda.
- Migrasi 0023.

## 2026-12-27 — pengingat link, minta kontak, dan catatan pelanggan

- **Pengingat:** aturan bertombol bisa mengingatkan sekali, 30 menit sampai 23 jam setelah link dikirim, bila link belum dibuka. Dilewati bila
  jendela 24 jam tutup, chat sedang diambil alih, atau orangnya sudah mendapat link yang lebih baru.
- **Minta email atau nomor HP** sebelum link. Jawaban disimpan di kontak, orang yang sudah pernah menjawab tidak ditanya lagi, dan setelah tiga
  jawaban yang tidak pas link tetap dikirim. Kebijakan privasi diperbarui.
- **Kontak:** tahap, tag, email, nomor HP, catatan, pengingat menghubungi lagi (muncul di Beranda), pencarian, dan ekspor CSV. Kartu yang sama
  terbuka dari DM.
- **DM:** saringan Belum dijawab dan Belum dibaca.
- **Batas balasan per orang:** 1 sampai 20 kali per jam, 6 jam, hari, minggu, atau 30 hari. Aturan "sekali sehari" lama ikut terbawa.
- Migrasi 0022. Belum terbukti di akun nyata: pengingat dan pertanyaan email atau nomor HP.

## 2026-12-27 — tab Pesan dan Jadwal

- Jadwal posting punya tab sendiri di HP. Komentar dan DM digabung di menu **Pesan**, dengan pilihan Komentar atau DM di atas halamannya.
- "Percakapan" sekarang bernama **DM**, dan "Konten Terjadwal" bernama **Jadwal**. Alamat halamannya tidak berubah.

## 2026-12-27 — tampilan sendiri dan antrean kerja

- Beranda menjadi antrean kerja: komentar dan DM dari semua akun yang menunggu jawaban, bisa disaring per akun, dibalas, atau ditandai selesai.
  Di laptop, antrean di kiri dan jawaban di kanan. DM keluar dari antrean setelah 24 jam karena Meta menolak balasannya.
- Chat yang ditandai selesai kembali muncul bila orangnya mengirim pesan baru (`chats.done_at`, `chats.waiting`, migrasi 0021).
- Aturan tampil sebagai contoh percakapan. Enam angka di Dashboard lama pindah ke Laporan.
- Gaya baru menggantikan gaya Repliz: teks nyaris hitam di atas biru-abu pucat, satu aksen amber, navy pekat di mode gelap, font Figtree, sudut
  bulat biasa, dan menu tanpa judul kelompok. Kontras teks minimal 4,5 banding 1 di kedua mode.
- Integrasi Akun: tombol hubungkan pindah ke bawah judul dan selalu bernama; sebelumnya menjepit judul di laptop.
- `CLAUDE.md` berisi aturan kode; bagian Konvensi di arsip tidak berlaku lagi.

## 2026-12-27 — dokumen dirapikan

- Baru: `docs/PRD.md` dan `README.md`.
- `PLAN.md` ditulis ulang jadi satu halaman. Isi lamanya utuh di `docs/archive/plan-2026-12-27.md`.

## 2026-12-27 — ambil alih chat dan Bekal AI

- Begitu pemilik membalas DM, dari Sosmio atau dari aplikasi Instagram, aturan berhenti menjawab di chat itu selama 1 jam. Bisa dimulai atau
  diakhiri lewat tombol di Percakapan. Aturan komentar dan link yang dijanjikan tombol DM tetap jalan.
- Balasan dari aplikasi Instagram kini ikut tampil di Percakapan. Kiriman Sosmio sendiri dikenali lewat `sent_messages`, supaya bot tidak
  menjeda dirinya.
- Bekal AI (Automasi → Bekal AI): sampai 100 catatan fakta, untuk semua akun atau satu akun, dibaca semua aturan AI.
- AI juga membaca sampai 12 pesan sebelumnya dalam percakapan. Kebijakan privasi diperbarui. Migrasi 0020.
- Belum terbukti: jeda dari balasan nyata di aplikasi Instagram, dan jawaban AI nyata (belum ada kunci AI).

## 2026-12-27 — perbandingan dengan Repliz

- Riset saja, tanpa perubahan aplikasi: `docs/audit/repliz-parity-2026-12-27.md`.

## 2026-12-27 — YouTube

- Channel Indo Explained terhubung dan komentarnya terbaca. Belum terbukti: unggah, terbit, dan balasan.
- Channel YouTube bisa dihubungkan, dijadwalkan (tepat satu video), dan komentarnya dibalas otomatis atau manual.
- Video diunggah privat lebih awal, bertahap 16 MB dan bisa dilanjutkan, lalu dijadikan publik pada jadwalnya. Baris pertama caption jadi judul.
- Komentar baru dicek tiap 2 menit bersama Threads (`server/replypoll.js`), karena YouTube tidak mengirim notifikasi komentar.
- Postingan yang diubah atau dihapus setelah videonya diunggah meninggalkan video privat di channel.
- `server/platform.js` memilih aksi berdasarkan nama. Migrasi 0019. Kebijakan privasi menyebut YouTube API Services.

## 2026-12-27 — satu postingan ke beberapa akun

- Postingan baru bisa dikirim ke sampai 10 akun sekaligus (Instagram, Threads, Facebook). Tiap akun mendapat postingannya sendiri, jadi satu
  yang gagal tidak menahan yang lain, dan masing-masing bisa diubah atau dihapus terpisah.
- Semua disimpan sekaligus atau tidak sama sekali. Batas tiap platform diperiksa sebelum disimpan.
- File bersama baru dihapus setelah tidak ada postingan belum terbit yang memakainya (`unused_post_files`, migrasi 0018). Kolom
  `post_uploads.post_id` tidak dipakai lagi.
- Terbukti: satu gambar dijadwalkan dari formulir dan terbit di Instagram, Threads, dan Facebook `danubudiarto` dalam 28 detik, lalu filenya
  terhapus. Belum terbukti: video.

## 2026-12-26 — Facebook Page

- Terbukti di Page `danubudiarto`: postingan teks terjadwal terbit untuk publik, dan satu komentar dijawab otomatis. Belum terbukti: gambar,
  video, dan formulir jadwalnya.
- Meta mengirim notifikasi komentar tanpa teksnya, jadi server mengambil teks itu lewat ID komentar.
- Page bisa dihubungkan, dijadwalkan (teks, sampai 10 gambar, atau satu video sebagai reel), dan komentarnya dibalas otomatis atau manual.
- Gambar diunggah tersembunyi lebih awal, lalu postingan dibuat saat jadwalnya: Meta menolak menerbitkan postingan tersembunyi (error 10).
  Bila jawaban Meta hilang, postingan ditandai gagal dan tidak dikirim ulang.
- Belum ada: story, DM Page (aturan yang mengirim DM dilewati), dan gambar bercampur video.
- Konfigurasi login Meta terpisah (`FACEBOOK_LOGIN_CONFIG_ID`); login Instagram tidak berubah. Migrasi 0017.

## 2026-12-26 — Threads

- Akun Threads bisa dihubungkan, dijadwalkan (teks, gambar, video, carousel), dan dibalas otomatis atau manual.
- Terbukti di `@danubudiarto`: postingan teks terjadwal terbit, dan balasan dari akun lain dijawab otomatis. Belum terbukti: gambar, video, dan
  formulir jadwalnya.
- Pengecekan yang gagal karena koneksi lama diulang 10 detik kemudian (`supabase/scheduler.sql`); sebelumnya setiap pengecekan kedua gagal.
- Balasan baru diambil tiap 2 menit dari 10 postingan terakhir, karena Meta baru mengirim webhook Threads setelah App Review. Balasan dari
  sebelum akun terhubung tidak pernah dijawab.
- Threads tidak punya DM, jadi aturan yang mengirim DM dilewati di sana.
- `server/platform.js` memilih konektor per akun. Migrasi 0016.
- App Meta mendapat use case Threads, Messenger, dan Pages. Izin `pages_read_engagement` ikut tercantum di use case Instagram; konfigurasi
  login Instagram tidak berubah.

## 2026-12-26 — semua halaman bisa dibuka dari HP

- Konten Terjadwal, Laporan, dan Kontak sebelumnya tidak punya tautan di layar HP. Tab kelima sekarang **Lainnya** dan memuat semua halaman
  yang tidak punya tab sendiri. Sebuah tes gagal bila halaman baru tidak terjangkau dari HP.

## 2026-12-26 — video sampai 300 MB

- File postingan terjadwal pindah ke Cloudflare R2 (privat). Reel sampai 300 MB, story 100 MB, sesuai batas Meta; file lama di Supabase tetap
  terbaca dan terhapus.
- Persentase unggahan tampil. Tiap pengguna maksimal 2 GB file yang belum terbit.
- Alamat unggah terikat pada jenis dan ukuran file. Kebijakan privasi menyebut Cloudflare. Migrasi 0015.

## 2026-12-26 — konten terjadwal

- Halaman Konten Terjadwal: gambar, reel, carousel sampai 10 file, dan story; draf, ubah, hapus, status, dan alasan gagal.
- Komentar pertama otomatis, dan salinan aturan balasan yang langsung aktif di postingan baru.
- Disiapkan 10 menit lebih awal. Tidak pernah diterbitkan ulang otomatis: bila jawaban Meta hilang, status container dicek dulu.
- Gambar diubah ke JPEG di browser. File disimpan di bucket privat `posts` dan dihapus setelah terbit. Video maksimal 50 MB.
- Izin posting memakai konfigurasi login Meta terpisah (`META_PUBLISH_CONFIG_ID`), supaya App Review izin balasan tidak berubah.
- Migrasi 0014. Belum terbukti di Instagram nyata.

## 2026-12-26 — hitung klik dan wajib follow

- Link dari aturan dikirim sebagai link pribadi `sosmio.my.id/l/...`; kartu aturan menampilkan berapa link yang dibuka. Pratinjau otomatis
  tidak dihitung, dan link tetap jalan walau aturannya dihapus. Kalau pencatatan gagal, link asli yang dikirim.
- Aturan bertombol bisa meminta follow dulu. Hanya jawaban "belum follow" yang jelas dari Meta yang menahan link.
- Kebijakan privasi menyebut keduanya. Migrasi 0013.
- Belum terbukti di Instagram nyata: status follow.

## 2026-12-26 — automasi tahap 2

- DM ke pengomentar bisa membawa tombol link, atau tombol yang harus diketuk dulu sebelum link dikirim.
- Aturan bisa khusus untuk satu postingan dan menang atas aturan umum. AI bisa membaca caption postingan.
- Jeda 10 detik sampai 60 menit. Balasan tertunda dibatalkan bila aturan dimatikan atau pemilik sudah membalas sendiri, dan tidak pernah
  dikirim ulang otomatis.
- Langganan webhook akun menambah `messaging_postbacks`; bila ditolak Meta, `comments,messages` tetap dipasang.
- Terbukti di Instagram nyata pada hari yang sama: aturan satu postingan, jeda, DM bertombol, dan link setelah diketuk. Belum terbukti: tombol
  link langsung dan caption untuk AI.

## 2026-12-26 — automasi tahap 1, Laporan, dan Kontak

- Aturan baru bisa: menjawab semua komentar dengan teks yang sama, cocok persis, melewati kata tertentu, mengirim DM ke pengomentar,
  menyembunyikan komentar, menjawab balasan story, dan membatasi balasan sekali sehari per orang. Teks mendukung `{name}` dan `{Hai|Halo}`.
- Halaman Laporan mencatat setiap tindakan otomatis; halaman Kontak mengumpulkan orang yang berkomentar atau mengirim pesan.
- Webhook juga menerima `comment_id`, bentuk yang didokumentasikan Meta untuk Facebook Login for Business.
- Migrasi 0011 terpasang di Supabase. Aturan lama tidak berubah perilakunya.
- Balasan komentar otomatis dan DM ke pengomentar diterima Meta pada tes nyata di hari yang sama. Belum terbukti: sembunyikan komentar dan
  aturan story.

## 2026-12-24 — naskah video dan formulir App Review

- `docs/meta-review-video-script.md`: tiga video (satu per izin) dengan caption bahasa Inggris.
- `docs/meta-app-review.md`: jawaban formulir, instruksi peninjau, fakta penanganan data, dan hal yang masih terbuka.
- Belum diajukan ke Meta. Menunggu NIB, verifikasi bisnis, akun demo, dan rekaman.

## 2026-12-23 — logo Sosmio

- Logo "J" diganti "S" di halaman publik, halaman masuk, halaman legal, sidebar, dan ikon tab (`src/components/Logo.vue`, `public/favicon.svg`).
- Ikon aplikasi Meta: `public/icon-1024.png` (1024×1024). Ikon layar utama iPhone: `public/apple-touch-icon.png`.

## 2026-12-23 — email lewat Resend

- Supabase mengirim email dari `noreply@sosmio.my.id` lewat Resend; batas naik dari 2 menjadi 30 email per jam.
- Email konfirmasi dan reset kata sandi memakai bahasa Indonesia dan nama Sosmio (salinan di `supabase/email/`).
- Email reset diterima pemilik dengan pengirim Sosmio. Emailnya masuk ke kotak masuk; email konfirmasi pendaftaran belum dipastikan.

## 2026-12-23 — nama Sosmio dan domain sendiri

- Nama yang dilihat pengguna, halaman legal, metadata, sitemap, dan robots memakai **Sosmio** dan `sosmio.my.id`.
- Domain terpasang di Vercel dengan HTTPS; alamat `jawabin-kc75.vercel.app` tetap aktif karena webhook dan OAuth Meta memakainya.
- Supabase: Site URL pindah ke domain baru; kedua alamat diizinkan untuk link email.
- Terbukti di domain baru: reset kata sandi dan OAuth Instagram (id akun dan aturan tetap, token diperbarui).
- Belum dikonfirmasi: URL legal dan nama tampilan di dashboard Meta. Safe Browsing domain baru masih kode 6, belum kode 1.

## 2026-12-23 — persiapan pendaftaran publik

- **Lupa kata sandi**: tautan di halaman masuk, email reset Supabase, dan halaman `/reset-password`. Link yang kedaluwarsa
  kini dijelaskan di halaman masuk. Konfigurasi Supabase tidak diubah (redirect memakai origin yang sudah diizinkan).
- Pengguna login tidak lagi melihat fitur yang belum ada: menu placeholder, verifikasi HP (menerima sembarang 6 angka),
  paket, add-on, token Jawabin, notifikasi email, dan tautan bantuan kosong. Mode demo tidak berubah.
- Di HP, Pengaturan memuat Integrasi Akun, bahasa, dan Keluar; tab bar tetap lima.
- Percakapan menampilkan username pengirim dan label Lampiran untuk DM tanpa teks.
- Teks Profil, Riwayat, AI, dan menu Pengaturan ditulis ulang. Kebijakan Privasi menyebut username pengirim.
- Tes baru `tests/e2e/signed-in.spec.js` menjalankan aplikasi dengan login aktif dan respons Supabase tiruan.
- Dikonfirmasi pemilik di production: username pengirim muncul dan balasan DM manual terkirim.
- Email reset saat itu belum terbukti; terbukti kemudian di hari yang sama (lihat entri Sosmio).
- Koreksi dokumen verifikasi Meta: KTP tidak cukup, perlu NIB perorangan.

## 2026-12-23 — DM nyata terbukti (dokumentasi)

- DM dari akun lain masuk lewat webhook Meta dan dibalas aturan kata kunci; pemilik mengonfirmasi hasilnya.
- Akun dihubungkan ulang tanpa Putuskan: token sampai 2027-02-21, id akun dan aturan tetap.
- Temuan: nama pengirim DM tidak pernah diisi, sehingga Percakapan menampilkan ID angka. Belum diperbaiki.

## 2026-12-23 — peringatan masa berlaku akses Instagram

- Halaman Akun menampilkan tanggal akses habis, memperingatkan mulai 14 hari sebelumnya, dan menyediakan
  **Hubungkan ulang**. Reconnect tanpa Putuskan mempertahankan id akun dan aturan (`on conflict do update`, migrasi 0005).
- `GET /api/accounts` menambah `tokenAutoRenews`, supaya token legacy yang memperpanjang diri tidak memicu peringatan
  palsu. Tidak ada migrasi, dan token tetap tidak dikirim ke browser.
- Peringatan hanya muncul di halaman Akun; belum ada email atau notifikasi.
- `PLAN.md` disamakan dengan bukti terbaru: komentar nyata terbukti, DM belum, Safe Browsing bersih tetapi naik turun.
- Verifikasi: 245 unit dan 36 e2e lolos (termasuk tiga status token di layar 390px), build sukses.
  Reconnect nyata ke Meta belum diuji ulang. Repo tidak memiliki `CLAUDE.md`; konvensi dicatat di `PLAN.md`.

## Dirilis di `fc5158a` — diagnostik webhook

Log runtime kini menandai saat handler menerima permintaan, sebelum membaca body. Kegagalan menulis hasil audit dilaporkan tanpa rincian database; tidak ada baris tambahan, perubahan status HTTP, atau perubahan parser DM.

## Kesiapan rilis — pengaturan produksi dan bukti review

- URL langsung ke sembilan pengaturan demo tidak lagi menampilkan kontrol semu saat Supabase aktif. Mode demo tetap tersedia. Bukti: `docs/audit/production-routes.md`.
- Pemeriksaan publik memvalidasi JSON health dan membedakan HTTP 200 dari halaman yang benar-benar tampil. Ringkasan untuk reviewer memisahkan komentar nyata dari DM sintetis. `CLAUDE.md` tidak diubah tanpa persetujuan pemilik.

## Belum dirilis — nama tampilan profil

Pengguna dapat mengganti nama di Pengaturan → Profil tanpa mengubah email login. Nama demo bertahan setelah reload. Tidak ada migrasi atau izin baru; [verifikasi lokal](../audit/profile-name.md).

## Belum dirilis — pemeriksaan langganan webhook otomatis

### Perubahan kode

- `GET /api/accounts/health`: memverifikasi langganan webhook tingkat akun
  (`subscribed_apps`) dengan token tersimpan, **memasang ulang bila kosong**, lalu
  membaca ulang untuk membuktikannya. Jawaban di-cache 5 menit; `?force=1` memaksa
  panggilan Graph baru. Halaman Akun menampilkan status itu per akun dan menyediakan
  tombol "Periksa lagi" saat bermasalah.
- `GET /api/cron/accounts` (Vercel cron harian, `authorization: Bearer $CRON_SECRET`):
  jalur yang sama untuk semua akun tanpa perlu membuka aplikasi. Endpoint tertutup
  bila `CRON_SECRET` tidak diset.
- Migrasi `0008_account_checks.sql`: riwayat hasil pemeriksaan
  (`subscribed`, `fields`, `action`, `error`), hanya `service_role`.
- `server/instagram.js`: `subscriptionState()` dipakai bersama oleh alur connect dan
  pemeriksaan, sehingga pembacaan ulang langganan hanya punya satu implementasi.
- Pemeriksaan tidak pernah melempar: kegagalan Graph disimpan sebagai `action=failed`
  dengan pesan yang sudah diredaksi, dan kegagalan menulis riwayat tidak mengubah
  jawaban.

- `server/accounthealth.js` juga membaca tipe akun profesional (`account_type`, dengan fallback
  `professional_account_type`) dan menyimpannya di `account_checks` (migrasi 0009). Halaman Akun
  memberi peringatan bila tipenya bukan `BUSINESS`. Pembacaan tipe bersifat best-effort: gagal
  membaca tipe tidak boleh menghentikan pemeriksaan langganan.

### Verifikasi

- `npm test`: **222 passed** (18 file). `npx playwright test`: **32 passed**.
  `npm run build`: sukses.
- Migrasi 0008 dan 0009 diterapkan hosted dalam satu transaksi masing-masing; readback: RLS aktif,
  0 policy, `account_checks` 8 kolom, 2 indeks.
- **DM end-to-end diuji dengan event sintetis bertanda tangan sah:** percakapan dibuat, pesan masuk
  tersimpan, aturan kata kunci jalan, dan kegagalan kirim tercatat jelas di thread
  (`Instagram error 100/2534014`). Baris uji dihapus setelah verifikasi. Sisa hambatannya murni izin Meta.
- **Komentar end-to-end:** komentar masuk dari `@trasistydevi` → tersimpan → dibalas dari aplikasi →
  `resolved` dengan `replied_by=manual` dan `error=''`; balasan terbit ke Instagram. Inbound dan
  outbound komentar berjalan dengan Standard Access.
- **Jejak delivery pertama yang asli** tercatat di produksi: komentar dari akun pemilik sendiri
  masuk sebagai `handled`/`own comment` (id 5, 200, tanda tangan valid). Konektivitas webhook dan
  parsing entri terbukti; sisa masalah ada di akun pengirim, bukan di endpoint.
- Setelah akun diubah ke Bisnis dan dihubungkan ulang, DM uji tetap menghasilkan 0 baris di
  `webhook_deliveries`; kesimpulan: kewenangan pengiriman Meta (Advanced Access/App Review).
- Temuan produk: reconnect membuat baris `accounts` baru dan aturan lama terhapus lewat cascade;
  aturan uji sudah dibuat ulang untuk akun baru (lihat PLAN).
- Pemeriksaan produksi setelah deploy `839b3af`: `subscribed=true`, `fields=[comments,messages]`,
  `action=checked`. Field tipe akun tidak tersedia lewat Graph v27.0 di node ini (error 100), jadi
  tipe akun belum bisa dibaca server-side.
- `CRON_SECRET` dibuat di environment Production Vercel (encrypted).
- Pemeriksaan pertama: langganan tingkat akun `danubudiarto` **aktif**
  (`subscribed=true`, `comments,messages`).
- Bug yang ketahuan dari pemeriksaan itu: pembacaan ulang `subscribed_apps` mencocokkan `app.id`
  sementara Meta mengirim `app_id`, sehingga langganan yang sehat selalu dilaporkan gagal
  (alur connect memakai pembacaan yang sama). Kini menerima `id` maupun `app_id`, dan pesan
  gagal menyertakan bentuk mentah jawaban Meta agar tidak ada lagi tebakan.

## Belum dirilis — jejak delivery webhook

### Perubahan kode

- `server/webhooklog.js` + migrasi `0007_webhook_deliveries.sql`: setiap POST ke
  `/api/webhook/meta` meninggalkan satu baris (hasil, status, mode tanda tangan,
  jumlah entry, alasan per event, dan body hanya untuk delivery yang ditolak/gagal
  disimpan). Tabel hanya untuk `service_role`, RLS tanpa policy, baris lebih tua
  dari 14 hari dibersihkan sesekali oleh server.
- `server/routes/webhook.js`: handler kini mengembalikan alasan singkat
  (`stored`, `duplicate`, `unknown account`, `mode mismatch`, `own comment`,
  `ignored`) yang ikut dicatat, sehingga "Meta tidak memanggil kami" dan
  "Meta memanggil untuk akun yang tidak terhubung" tidak lagi terlihat sama.
- Pencatatan bersifat best-effort: kegagalan menulis baris audit tidak mengubah
  status yang diterima Meta.

### Verifikasi

- `npm test`: **210 passed** (17 file). `npx playwright test`: **32 passed**.
  `npm run build`: sukses.
- Migrasi 0007 diterapkan ke hosted `nfxuugjcvqxjdqvrajum` dalam satu transaksi;
  readback katalog: tabel ada, RLS aktif, 0 policy, 12 kolom, 2 indeks.
  Uji tulis+baca dengan `service_role` berhasil, kunci `anon` membaca `[]`
  (RLS menahan), dan baris uji sudah dihapus.
- Langganan app Meta dibaca ulang lewat Graph API hari ini:
  `object=instagram`, callback `https://jawabin-kc75.vercel.app/api/webhook/meta`,
  `active=true`, field `comments` dan `messages` versi v27.0.
- Google Safe Browsing untuk domain ini **masih** ditandai (Transparency Report
  `sb.ssr` status 2); jadi langkah 1 daftar "menuju live" belum selesai.

## 2026-11-16 — serah-terima

- Dokumen disamakan dengan kondisi hosted: migrasi 0006 diterapkan (readback ulang), app Meta Published.
- Inbound komentar/DM dari akun tester masih belum masuk; temuan dan langkah berikutnya ada di PLAN.md "Serah-terima terakhir".

## Belum dirilis — halaman publik dan perbaikan keamanan

### Perubahan kode

- Halaman publik `/` menjelaskan layanan, operator, dan pemakaian akses Instagram
  sebelum pengunjung diminta masuk; `/privacy` dan `/terms` berisi kebijakan nyata.
  Rute lain tetap memerlukan sesi.
- `server/ai.js`: endpoint AI kustom kini divalidasi lewat resolusi DNS (menolak
  hostname yang mengarah ke loopback/privat, link-local metadata, IPv6 privat, dan
  hasil DNS campuran), permintaan tidak mengikuti redirect, dan pesan galat
  penyedia diredaksi sebelum dikirim ke klien.

### Verifikasi

- `npm test`: **190 passed** (17 file). `npx playwright test` (Chrome sistem):
  **32 passed**. `npm run build`: sukses. `npm audit`: 0 kerentanan.
- Domain `jawabin-kc75.vercel.app` sedang berstatus **unsafe** di Google Safe
  Browsing; rincian bukti, hipotesis pemicu, dan langkah pemilik ada di
  `docs/audit/safe-browsing-remediation.md`. Status ini **belum** selesai.

## Belum dirilis — Unified Login dan onboarding hosted

### Dokumentasi

- SETUP dan PLAN membedakan onboarding hosted terverifikasi, implementasi di working
  tree, serta gate tes/review/migrasi/deploy/Meta runtime yang masih pending.
- Audit baru: `docs/audit/unified-login-migration.md` berisi target non-rahasia,
  bukti readback, kontrak Graph Facebook v27.0/SUAT, reproduksi tes, dan ACL migration.
- Supabase hosted 0001–0004, Auth signup/konfirmasi/login dan API profil/dashboard/chats
  telah diverifikasi dalam sesi onboarding; tidak dianggap bukti Meta end-to-end.
- App Meta Jawabin Testing tetap Unpublished. Config `2478745309323339`, tiga izin
  Instagram dan redirect telah disimpan/readback; belum token, OAuth atau webhook.

### Perubahan kode yang sedang direview (bukan klaim rilis)

- Mode OAuth baru eksplisit `INSTAGRAM_LOGIN_MODE=unified` dengan env Meta terpisah.
  Akun legacy mempertahankan credentials dan routing/lifecycle per `auth_mode`.
- Migrasi additive 0005: metadata login dan RPC service-role-only untuk batch akun
  dengan ownership atomik. Discovery berhalaman, subscription dengan readback,
  DM Unified memakai ID Instagram; metadata/token tidak masuk DTO publik.

### Verifikasi dan batas izin

- Operator menjalankan ulang working tree: unit **184 passed**, SQL PostgreSQL terisolasi
  **6 passed**, integrasi Supabase scratch + Graph stub **12 passed**, e2e demo **31 passed**,
  serta build sukses. Ini belum klaim CI/rilis atau Meta end-to-end.
- Review keamanan selesai dengan dua P1 diperbaiki: penolakan transisi antarjenis login
  sebelum write, dan compare-and-swap pada refresh token legacy. Akun yang sudah
  terhubung harus diputus dulu untuk berpindah jenis login.
- Penerapan hosted 0005, env Meta runtime, deployment Unified, serta OAuth/subscription
  nyata masih pending.
- `CLAUDE.md` belum dibuat: penulisan file instruksi terlindungi ditolak karena approval timeout;
  tidak dicoba lewat jalur lain. Dokumentasi operasional tetap tersedia di SETUP/PLAN/audit.
- Outbound DM/komentar/post, AI berbayar, Live mode dan App Review tidak diizinkan
  dalam lingkup sekarang. OAuth/subscription/inbound/outbound dilaporkan terpisah.

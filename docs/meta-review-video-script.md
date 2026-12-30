# Naskah video App Review — Sosmio

Tiga video, satu per izin. Instruksi untuk pemilik dalam bahasa Indonesia; **caption ditempel di video dalam bahasa Inggris**.
Acuan: [panduan rekaman Meta](https://developers.facebook.com/docs/app-review/submission-guide/screen-recordings) dan
[syarat tiap izin](https://developers.facebook.com/docs/permissions), dibaca 2026-12-24.

## Persiapan

- Pakai laptop, layar penuh, resolusi rekam minimal 1080p, lebar layar maksimal 1440. Tanpa suara. Perbesar kursor.
- Pakai akun Instagram **demo** (Business), bukan akun pribadi. Halaman Inbox → DMs menampilkan nama dan isi DM semua orang,
  dan data mereka tidak boleh ikut terekam.
- Siapkan satu akun Instagram lain sebagai "pelanggan", dibuka di HP. Pemiliknya harus setuju nama akunnya terlihat.
- Akun demo punya minimal satu postingan.
- Matikan semua aturan lain di akun demo, supaya tidak ada balasan otomatis yang ikut muncul di rekaman.
- Bahasa Inggris: klik **en** di kanan atas halaman login Sosmio. Atur juga Facebook dan Instagram ke English.
- Matikan notifikasi. Jangan rekam kata sandi yang terlihat, kode 2FA, atau email pribadi; potong atau blur bagian itu.
- Mulai dalam keadaan **logout dari Sosmio**.
- Jangan tekan **Disconnect** pada akun yang sudah punya aturan. Untuk mengulang alur izin, tekan **Connect Instagram** lagi.

## Bagian A — login dan pemberian izin (rekam sekali, pasang di awal ketiga video)

| # | Yang dilakukan | Caption |
| --- | --- | --- |
| A1 | Buka `https://sosmio.my.id`, diam 3 detik | `Sosmio: one place to answer Instagram comments and direct messages` |
| A2 | Buka halaman login, isi email dan kata sandi, klik **Log in** | `The account owner logs in with a Sosmio email and password (not a Meta login)` |
| A3 | Klik **Account Integration** di sidebar | `Account Integration: where the owner connects an Instagram professional account` |
| A4 | Klik **Connect Instagram** | `"Connect Instagram" opens Facebook Login for Business` |
| A5 | Di jendela Meta: login, pilih bisnis, pilih akun Instagram demo. Jangan dipercepat | `The owner selects the business and the Instagram account to share` |
| A6 | Berhenti 4 detik di layar daftar izin, lalu setujui. Kalau Meta hanya menampilkan "Reconnect", pilih opsi edit agar daftar izinnya terlihat | `The owner grants the requested Instagram permissions` |
| A7 | Kembali ke Sosmio, akun muncul di daftar | `The account is now connected` |

## Video 1 — `instagram_basic`

Bagian A, lalu:

| # | Yang dilakukan | Caption |
| --- | --- | --- |
| 1 | Zoom ke baris akun: foto, `@username`, nama | `instagram_basic: Sosmio reads the username, name, profile picture and account ID` |
| 2 | Buka **Automation → New rule**, buka pilihan **Account**, tunjukkan username, lalu **Cancel** | `The username lets the owner choose which account a rule applies to` |

## Video 2 — `instagram_manage_comments`

Bagian A, lalu:

| # | Yang dilakukan | Caption |
| --- | --- | --- |
| 1 | Di HP pelanggan, tulis komentar di postingan demo: `Hi, is this still available?` | `A customer comments on the business's Instagram post` |
| 2 | Di Sosmio buka **Inbox** (tab **Comments**), muat ulang sampai komentarnya muncul | `instagram_manage_comments: Sosmio reads the new comment` |
| 3 | Klik **Reply**, ketik `Yes, it is available. Thank you!`, klik **Send** | `The owner writes a reply and sends it from Sosmio` |
| 4 | Tunjukkan label **Replied** dan **Replied by you** | `Sosmio marks the comment as replied` |
| 5 | Buka postingan di Instagram, tunjukkan balasannya | `The same reply is now visible on Instagram` |

## Video 3 — `instagram_manage_messages`

Bagian A, lalu. Meta meminta pengiriman dan penerimaan pesan terlihat **dalam rekaman**, bukan tangkapan layar.

| # | Yang dilakukan | Caption |
| --- | --- | --- |
| 1 | Dari HP pelanggan, kirim DM ke akun demo: `Hi, what time do you open?` | `A customer sends a direct message to the business` |
| 2 | Di Sosmio buka **Inbox → DMs**, klik percakapannya | `instagram_manage_messages: Sosmio shows the incoming message` |
| 3 | Ketik `We are open from 9 AM to 5 PM.`, klik **Send**, tunjukkan **Sent by you** | `The owner replies from Sosmio within the 24-hour window` |
| 4 | Tunjukkan DM di Instagram pelanggan menerima balasan itu | `The customer receives the reply in Instagram` |
| 5 | Di percakapan yang sama klik **Hand back to the bot**, karena bot berhenti 1 jam setelah balasan manual. Lalu **Automation → New rule**: Name `Price question`, Reply to **Direct messages**, Reply with **Keyword**, Account akun demo, Keywords `price`, Reply `Our prices start at Rp50,000.`, nyalakan **Active**, **Save** | `Optional: the owner writes a keyword rule for common questions` |
| 6 | Kembali ke **Inbox → DMs**. Pelanggan kirim `What is the price?`, tunjukkan balasan di Instagram dan label **Sent by a rule** di Sosmio | `The rule the owner wrote answers automatically` |
| 7 | Matikan aturannya | `The owner can turn the rule off at any time` |

Layar HP bisa direkam dengan perekam layar bawaan lalu disambung, atau buka Instagram pelanggan di jendela browser terpisah.

## Periksa sebelum mengunggah

- [ ] Video tiap izin menampilkan login, layar izin Meta, lalu pemakaian datanya.
- [ ] Alamat `sosmio.my.id`, nama Sosmio, dan ikon terlihat; tidak ada nama Jawabin di layar Meta.
- [ ] Teks antarmuka berbahasa Inggris dan caption terbaca.
- [ ] Tidak ada kata sandi, kode, email pribadi, atau DM orang lain.
- [ ] Aturan uji sudah dimatikan.

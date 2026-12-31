// Both languages say the same thing: change them together, and the date in Legal.vue.
// Meta asks every app for a public page that says how a person gets their data deleted.
export const legal = {
  id: {
    privacy: [
      {
        title: 'Data yang kami kumpulkan',
        body: 'Saat Anda mendaftar, kami menyimpan alamat email dan nama yang Anda isi. Saat Anda menghubungkan akun Instagram profesional, kami menyimpan nama pengguna, ID akun, foto profil, token akses terenkripsi, serta komentar dan pesan langsung yang diterima akun tersebut, termasuk nama pengguna Instagram pengirimnya. Jika aturan balasan Anda mengirim link, kami mencatat apakah penerima membukanya. Jika aturan itu meminta email atau nomor HP, jawaban yang diketik penerima disimpan di kontak Anda, bersama tahap, tag, catatan, dan pengingat yang Anda tulis tentang orang itu. Jika aturan itu meminta follow, kami menanyakan status follow penerima ke Meta saat itu juga dan tidak menyimpan jawabannya. File dan caption yang Anda jadwalkan disimpan sampai postingannya terbit; file dihapus dari server kami setelah terbit, atau dalam sekitar dua hari setelah Anda menghapus jadwalnya.',
      },
      {
        title: 'Cara kami memakai data',
        body: 'Data dipakai hanya untuk menampilkan komentar dan percakapan di dasbor Anda, menjalankan aturan balasan otomatis yang Anda buat, dan mencatat pemakaian AI. Kami tidak menjual data Anda dan tidak memakainya untuk iklan. Email dan nomor HP kontak hanya terlihat oleh Anda; Anda yang bertanggung jawab memakainya sesuai tujuan yang Anda sebutkan kepada orangnya.',
      },
      {
        title: 'Penyimpanan dan keamanan',
        body: 'Data disimpan di Supabase (PostgreSQL) dengan aturan akses per pengguna. File postingan terjadwal disimpan di penyimpanan privat Cloudflare R2. Jika Anda menghubungkan Threads, kami menyimpan token aksesnya secara terenkripsi serta balasan pada postingan Anda beserta nama pengguna pengirimnya. Jika Anda menghubungkan Facebook Page, kami menyimpan token Page secara terenkripsi serta komentar pada postingan Page beserta nama pengirimnya. Jika Anda menghubungkan YouTube, Sosmio memakai YouTube API Services: kami menyimpan token akses secara terenkripsi, nama dan ID channel, serta komentar pada video Anda beserta nama pengirimnya, dan mengunggah video hanya atas jadwal yang Anda buat. Kebijakan Privasi Google (https://policies.google.com/privacy) dan Ketentuan Layanan YouTube (https://www.youtube.com/t/terms) ikut berlaku. Akses bisa dicabut kapan saja lewat tombol Putuskan atau di https://myaccount.google.com/connections. Token Instagram dan kunci API disimpan terenkripsi; kata sandi dikelola Supabase dengan hashing. Setiap permintaan API pengguna diverifikasi di server.',
      },
      {
        title: 'Berbagi dengan pihak ketiga',
        body: 'Kami mengirim permintaan ke Meta (Instagram Graph API) untuk membaca komentar/pesan dan mengirim balasan yang Anda setujui. Jika Anda memilih penyedia AI, isi pesan yang perlu dibalas, sampai 12 pesan sebelumnya dalam percakapan itu, instruksi, dan catatan Bekal AI Anda dikirim ke penyedia yang Anda pilih dengan kunci API Anda sendiri. Caption postingan ikut dikirim hanya jika Anda mengizinkannya di aturan itu. Penyedia yang menjalankan layanan ini untuk kami adalah Vercel (hosting), Supabase (basis data dan login), Cloudflare (penyimpanan file), dan Resend (email akun).',
      },
      {
        title: 'Masa penyimpanan dan penghapusan',
        body: 'Anda dapat memutuskan akun Instagram kapan saja dari halaman Integrasi Akun, dan menghapus akun Sosmio beserta seluruh datanya dari Pengaturan → Profil → Hapus akun, atau dengan menghubungi kami (lihat halaman Penghapusan Data). Setelah pemutusan, token akses dihapus sehingga Sosmio tidak bisa lagi membaca komentar atau pesan baru. Orang yang mengirim STOP atau BERHENTI lewat DM ke akun yang terhubung tidak lagi menerima DM otomatis dari akun itu, sampai ia mengirim MULAI.',
      },
      {
        title: 'Kontak',
        body: 'Pertanyaan tentang data Anda: danubudiarto88@gmail.com. Kami menanggapi permintaan akses atau penghapusan data dalam waktu wajar.',
      },
    ],
    terms: [
      {
        title: 'Layanan',
        body: 'Sosmio adalah alat bantu untuk membalas komentar dan pesan langsung pada akun Instagram profesional. Layanan disediakan apa adanya; Anda tetap bertanggung jawab atas isi balasan yang dijalankan atas nama akun Anda.',
      },
      {
        title: 'Akun dan keamanan',
        body: 'Anda wajib menjaga kerahasiaan kata sandi akun Sosmio dan kunci API penyedia AI milik Anda. Laporkan segera jika mencurigai akses tidak sah.',
      },
      {
        title: 'Penggunaan yang dilarang',
        body: 'Dilarang memakai Sosmio untuk spam, penipuan, meniru identitas pihak lain, menyebarkan konten melanggar hukum, atau melanggar Ketentuan Platform Meta.',
      },
      {
        title: 'Ketersediaan',
        body: 'Layanan bergantung pada Meta, Supabase, Vercel, dan Cloudflare sebagai penyedia pihak ketiga. Kami tidak menjamin layanan bebas gangguan dan dapat menghentikan fitur dengan pemberitahuan yang wajar.',
      },
      {
        title: 'Perubahan ketentuan',
        body: 'Ketentuan dapat diperbarui. Versi terbaru selalu tersedia di halaman ini, dan perubahan penting akan diumumkan di aplikasi.',
      },
      {
        title: 'Kontak',
        body: 'Pertanyaan tentang ketentuan ini: danubudiarto88@gmail.com.',
      },
    ],
    'data-deletion': [
      {
        title: 'Hapus sendiri dari dalam aplikasi',
        body: 'Masuk ke Sosmio, buka Pengaturan → Profil, lalu pilih Hapus akun dan ketik email akun Anda untuk konfirmasi. Akun langsung dihapus bersama semua data yang tersimpan: akun Instagram yang terhubung beserta token aksesnya, komentar, pesan, aturan balasan, kontak beserta email, nomor HP, dan catatannya, catatan Bekal AI, pengaturan dan kunci AI, riwayat pemakaian, dan log aktivitas. Penghapusan ini permanen.',
      },
      {
        title: 'Hanya memutuskan akun Instagram',
        body: 'Kalau Anda hanya ingin Sosmio berhenti mengakses satu akun Instagram, buka Integrasi Akun lalu pilih Putuskan. Token akses dan komentar serta pesan dari akun itu dihapus, sedangkan akun Sosmio Anda tetap ada. Anda juga bisa mencabut akses Sosmio dari pengaturan akun Meta/Instagram Anda.',
      },
      {
        title: 'Minta lewat email',
        body: 'Kalau Anda tidak bisa masuk, kirim permintaan dari alamat email yang terdaftar ke danubudiarto88@gmail.com dengan subjek “Hapus data Sosmio”. Kami menghapus akun dan datanya paling lambat 30 hari setelah permintaan diverifikasi, lalu mengirim konfirmasi.',
      },
      {
        title: 'Yang tidak bisa kami hapus',
        body: 'Komentar, pesan, dan balasan yang sudah tampil di Instagram berada di sistem Meta dan tetap ada di sana; hapus langsung dari Instagram. Cadangan basis data pada penyedia infrastruktur kami terhapus mengikuti jadwal retensi penyedia tersebut.',
      },
    ],
  },
  en: {
    privacy: [
      {
        title: 'Data we collect',
        body: 'When you sign up, we store the email address and name you enter. When you connect a professional Instagram account, we store its username, account ID, profile picture and encrypted access token, and the comments and direct messages that account receives, including the Instagram username of the sender. If your reply rule sends a link, we record whether the recipient opened it. If the rule asks for an email address or phone number, the answer the recipient types is saved in your contacts, together with the stage, tags, notes and reminders you write about that person. If the rule asks for a follow, we ask Meta for the recipient’s follow status at that moment and do not store the answer. Files and captions you schedule are kept until the post is published; files are deleted from our servers after publishing, or within about two days after you delete the schedule.',
      },
      {
        title: 'How we use data',
        body: 'We use data only to show comments and conversations in your dashboard, to run the automatic reply rules you create, and to record AI usage. We do not sell your data or use it for advertising. The email addresses and phone numbers of contacts are visible only to you; you are responsible for using them for the purpose you told the person about.',
      },
      {
        title: 'Storage and security',
        body: 'Data is stored in Supabase (PostgreSQL) with per-user access rules. Files for scheduled posts are kept in private Cloudflare R2 storage. If you connect Threads, we store its access token encrypted, and the replies to your posts with the username of the sender. If you connect a Facebook Page, we store the Page token encrypted, and the comments on the Page’s posts with the name of the sender. If you connect YouTube, Sosmio uses YouTube API Services: we store the access token encrypted, the name and ID of your channel, and the comments on your videos with the name of the sender, and we upload videos only on a schedule you create. The Google Privacy Policy (https://policies.google.com/privacy) and the YouTube Terms of Service (https://www.youtube.com/t/terms) also apply. You can revoke access at any time with the Disconnect button or at https://myaccount.google.com/connections. Instagram tokens and API keys are stored encrypted; passwords are managed by Supabase and hashed. Every user API request is verified on the server.',
      },
      {
        title: 'Sharing with third parties',
        body: 'We send requests to Meta (Instagram Graph API) to read comments and messages and to send the replies you approve. If you choose an AI provider, the message to be answered, up to 12 earlier messages in that conversation, your instructions and your AI facts are sent to the provider you choose, using your own API key. The caption of the post is included only if you allow it in that rule. The providers that run this service for us are Vercel (hosting), Supabase (database and login), Cloudflare (file storage) and Resend (account emails).',
      },
      {
        title: 'Retention and deletion',
        body: 'You can disconnect an Instagram account at any time on the Account Integration page, and delete your Sosmio account with all its data under Settings → Profile → Delete account, or by contacting us (see the Data Deletion page). After you disconnect, the access token is deleted, so Sosmio can no longer read new comments or messages. Anyone who sends STOP or BERHENTI by direct message to a connected account no longer receives automatic direct messages from that account until they send START or MULAI.',
      },
      {
        title: 'Contact',
        body: 'Questions about your data: danubudiarto88@gmail.com. We respond to requests to access or delete data within a reasonable time.',
      },
    ],
    terms: [
      {
        title: 'The service',
        body: 'Sosmio is a tool for replying to comments and direct messages on professional Instagram accounts. The service is provided as is; you remain responsible for the content of the replies sent on behalf of your account.',
      },
      {
        title: 'Account and security',
        body: 'You must keep your Sosmio password and your AI provider API keys confidential. Report any suspected unauthorised access immediately.',
      },
      {
        title: 'Prohibited use',
        body: 'You may not use Sosmio for spam, fraud, impersonating others, spreading unlawful content, or violating the Meta Platform Terms.',
      },
      {
        title: 'Availability',
        body: 'The service depends on Meta, Supabase, Vercel and Cloudflare as third-party providers. We do not guarantee uninterrupted service and may discontinue features with reasonable notice.',
      },
      {
        title: 'Changes to these terms',
        body: 'These terms may be updated. The latest version is always available on this page, and important changes will be announced in the app.',
      },
      {
        title: 'Contact',
        body: 'Questions about these terms: danubudiarto88@gmail.com.',
      },
    ],
    'data-deletion': [
      {
        title: 'Delete it yourself in the app',
        body: 'Sign in to Sosmio, open Settings → Profile, choose Delete account and type your account email to confirm. The account is deleted immediately together with all stored data: connected Instagram accounts and their access tokens, comments, messages, reply rules, contacts with their email addresses, phone numbers and notes, AI facts, AI settings and keys, usage history and activity logs. This deletion is permanent.',
      },
      {
        title: 'Only disconnect an Instagram account',
        body: 'If you only want Sosmio to stop accessing one Instagram account, open Account Integration and choose Disconnect. The access token and the comments and messages from that account are deleted, while your Sosmio account stays. You can also revoke Sosmio’s access in your Meta/Instagram account settings.',
      },
      {
        title: 'Ask by email',
        body: 'If you cannot sign in, send a request from your registered email address to danubudiarto88@gmail.com with the subject “Delete Sosmio data”. We delete the account and its data no later than 30 days after the request is verified, and then send a confirmation.',
      },
      {
        title: 'What we cannot delete',
        body: 'Comments, messages and replies already published on Instagram are held in Meta’s systems and stay there; delete them directly on Instagram. Database backups at our infrastructure provider are removed on that provider’s retention schedule.',
      },
    ],
  },
}

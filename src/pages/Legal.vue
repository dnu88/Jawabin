<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import Logo from '../components/Logo.vue'

const route = useRoute()
const isPrivacy = computed(() => route.name === 'privacy')
const isDeletion = computed(() => route.name === 'data-deletion')
const heading = computed(() => (isDeletion.value ? 'Penghapusan Data' : isPrivacy.value ? 'Kebijakan Privasi' : 'Ketentuan Layanan'))

// Meta asks every app for a public page that says how a person gets their data deleted.
const deletionSections = [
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
]


const sections = computed(() =>
  isDeletion.value
    ? deletionSections
    : isPrivacy.value
    ? [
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
          body: 'Kami mengirim permintaan ke Meta (Instagram Graph API) untuk membaca komentar/pesan dan mengirim balasan yang Anda setujui. Jika Anda memilih penyedia AI, isi pesan yang perlu dibalas, sampai 12 pesan sebelumnya dalam percakapan itu, instruksi, dan catatan Bekal AI Anda dikirim ke penyedia yang Anda pilih dengan kunci API Anda sendiri.',
        },
        {
          title: 'Masa penyimpanan dan penghapusan',
          body: 'Anda dapat memutuskan akun Instagram kapan saja dari halaman Integrasi Akun, dan menghapus akun Sosmio beserta seluruh datanya dari Pengaturan → Profil → Hapus akun, atau dengan menghubungi kami (lihat halaman Penghapusan Data). Setelah pemutusan, token akses dihapus sehingga Sosmio tidak bisa lagi membaca komentar atau pesan baru. Orang yang mengirim STOP atau BERHENTI lewat DM ke akun yang terhubung tidak lagi menerima DM otomatis dari akun itu, sampai ia mengirim MULAI.',
        },
        {
          title: 'Kontak',
          body: 'Pertanyaan tentang data Anda: danubudiarto88@gmail.com. Kami menanggapi permintaan akses atau penghapusan data dalam waktu wajar.',
        },
      ]
    : [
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
)
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-10">
    <div class="flex items-center justify-between gap-3">
      <RouterLink class="flex items-center gap-2" to="/">
        <Logo class="size-9 text-base-content" />
        <span class="text-lg font-semibold">Sosmio</span>
      </RouterLink>
      <RouterLink class="link text-sm" to="/">Kembali</RouterLink>
    </div>

    <h1 class="mt-8 text-2xl font-semibold">{{ heading }}</h1>
    <p class="mt-2 text-sm text-base-content/70">Diperbarui 27 Desember 2026 · Berlaku untuk sosmio.my.id</p>

    <div class="mt-6 space-y-5">
      <section v-for="section in sections" :key="section.title">
        <h2 class="text-base font-semibold">{{ section.title }}</h2>
        <p class="mt-1 text-sm leading-relaxed text-base-content/70">{{ section.body }}</p>
      </section>
    </div>

    <p class="mt-8 border-t border-base-300 pt-4 text-sm text-base-content/70">
      Sosmio dioperasikan oleh Danu Luwih Budiarto (pengembang independen, Indonesia) ·
      <a class="link" href="mailto:danubudiarto88@gmail.com">danubudiarto88@gmail.com</a>
    </p>
  </div>
</template>

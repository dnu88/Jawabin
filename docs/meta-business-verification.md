# Verifikasi bisnis Meta — berkas yang perlu disiapkan

App: `1128649916573434` (Jawabin Testing). Verifikasi bisnis diminta Meta sebelum Advanced Access
untuk messaging biasanya diproses, dan antreannya harian — jadi ini yang paling awal harus jalan.

## Status

Dikirim 2026-12-27 dengan NIB. Dibaca 2026-12-30: **Needs more information**. Meta memeriksa nomor telepon, dan dokumennya harus memuat
nama resmi **dan** nomor telepon itu. Yang diterima menurut layar Meta: akta, izin usaha, rekening koran atau surat bank, dan tagihan air,
gas, listrik, atau telepon. Lanjutkan lewat **Security Centre → Learn more → Continue**.

## Dokumen

**NIB perorangan sudah terbit 2026-12-27** (usaha mikro, KBLI 62199, Sertifikat Standar terbit otomatis). Berkasnya disimpan pemilik.
Repo ini publik: jangan tulis nomor NIB, alamat, atau telepon di sini.

- Nama resmi di NIB: **Danu Luwih Budiarto**. "Sosmio" tidak tercantum, jadi hanya dipakai sebagai merek.
- NIB memuat dua alamat berbeda, alamat kantor dan lokasi usaha; pemilik memastikan keduanya benar. Pakai **alamat kantor**.
- Kolom telepon di NIB kosong. Karena itu NIB saja ditolak; butuh NIB yang sudah memuat telepon atau dokumen lain di atas.
- Meta menyarankan menutup data pribadi yang tidak diperlukan sebelum dokumen diunggah.

## Isian

- Nama resmi: **Danu Luwih Budiarto**, persis seperti di NIB
- Alamat: alamat kantor, persis seperti di NIB. Tidak ditampilkan di situs; pasang hanya bila Meta memintanya
- Negara: **Indonesia**
- Kontak: **danubudiarto88@gmail.com**
- Situs: `https://sosmio.my.id`, yang menyebut "Sosmio dioperasikan oleh Danu Luwih Budiarto"
- Kebijakan privasi: `https://sosmio.my.id/privacy`
- Ketentuan layanan: `https://sosmio.my.id/terms`
- Instruksi penghapusan data: `https://sosmio.my.id/data-deletion`

## Urutan singkat

1. Buka **Business settings → Business info** di https://business.facebook.com/settings/info/ dan
   lengkapi nama, alamat, telepon, situs.
2. Buka **Security Center → Start verification** (atau tautan verifikasi yang muncul di App
   Dashboard) dan unggah dokumen.
3. Tunggu email Meta. Sambil menunggu, jangan ubah nama/alamat bisnis — perubahan membatalkan antrean.
4. Setelah terverifikasi, baru ajukan Advanced Access (`docs/meta-app-review.md`).

## Yang tidak perlu diulang

- Halaman legal sudah berisi identitas operator dan kontak (bukan placeholder).
- Domain belum bersih dari tanda Safe Browsing; itu urusan terpisah dan dipantau
  `scripts/review-readiness.py` + cron harian.

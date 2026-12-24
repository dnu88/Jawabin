# Verifikasi bisnis Meta — berkas yang perlu disiapkan

App: `1128649916573434` (Jawabin Testing). Verifikasi bisnis diminta Meta sebelum Advanced Access
untuk messaging biasanya diproses, dan antreannya harian — jadi ini yang paling awal harus jalan.

## Kenyataan yang harus dijawab dulu

Sosmio dijalankan sebagai **pengembang independen** (Danu Budiarto), bukan badan usaha berbadan
hukum. Meta punya dua jalur dan pilihannya menentukan dokumen:

- **Punya badan usaha** (PT/CV/UD dengan NIB): pilih verifikasi badan usaha, unggah NIB + akta, dan
  pastikan **nama serta alamat** di dokumen sama dengan yang diisi di Business Manager.
- **Belum ada badan usaha (kondisi sekarang, dikonfirmasi pemilik 2026-12-23)**: buat **NIB perorangan** di
  https://oss.go.id. [Daftar dokumen Meta](https://www.facebook.com/business/help/159334372093366) meminta bukti bahwa
  usaha **terdaftar** (registrasi/izin usaha, dokumen pajak terbitan pemerintah, atau rekening koran bisnis);
  **KTP tidak ada di daftar itu**. Catatan lama yang menyebut KTP cukup adalah keliru.

**Keputusan pemilik 2026-12-23:** NIB perorangan atas nama Danu Budiarto, nama usaha **Sosmio**, KBLI utama **58290**
(KBLI 2025, Penerbitan Perangkat Lunak Lainnya). Pemilik mengurus NIB dan verifikasi Meta.

Hasil baca [OSS](https://oss.go.id/id/kbli/detail/0de3375f-b492-5462-a961-8f430081803e) 2026-12-23: kode dan uraiannya cocok
(aplikasi siap pakai buatan sendiri, termasuk AI). Ruang lingkup "Seluruh" hanya menampilkan skala **Kecil/Menengah/Besar**; skala
Kecil berisiko Menengah Rendah dan butuh Sertifikat Standar. Skala Mikro hanya tampil pada ruang lingkup PPMSE (perdagangan
elektronik), yang bukan kegiatan Sosmio. Pilihan untuk usaha mikro harus dipastikan ke OSS.

**Apakah harus NIB?** (dibaca 2026-12-24) Yang wajib adalah [verifikasi bisnis](https://developers.facebook.com/docs/development/release/business-verification),
bukan NIB secara khusus. Dokumen lain di daftar Meta: dokumen pajak usaha terbitan pemerintah atau rekening koran **bisnis**. Pemilik
belum punya keduanya, jadi NIB tetap jalur utama. Tanpa verifikasi, hanya orang yang punya peran di app yang bisa menghubungkan
Instagram, tanpa App Review. [Aturan peran Meta](https://developers.facebook.com/docs/development/build-and-test/app-roles) membatasi tester
untuk karyawan atau orang yang sepakat menguji atas nama pemilik, jadi ini **bukan** jalan untuk melayani pelanggan biasa.

Setelah NIB terbit: samakan nama, alamat, dan telepon di website dengan NIB.

Kalau keduanya belum ada, jangan mengarang data: verifikasi yang ditolak karena data tidak cocok
lebih lambat daripada menunggu dokumen siap.

## Isian yang sudah konsisten dengan situs

Nilai-nilai ini sudah terpasang di halaman publik dan sebaiknya dipakai apa adanya saat mengisi form:

- Nama operator: **Danu Budiarto**
- Negara: **Indonesia**
- Kontak: **danubudiarto88@gmail.com**
- Situs: `https://sosmio.my.id`
- Kebijakan privasi: `https://sosmio.my.id/privacy`
- Ketentuan layanan: `https://sosmio.my.id/terms`
- Instruksi penghapusan data: `https://sosmio.my.id/data-deletion`

Meta mencocokkan nama dan alamat pada dokumen dengan yang diisi. Isi nama dan alamat
persis seperti di NIB, bukan nama merek.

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

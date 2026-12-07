# RPH Smart Cloudflare V1

V1 ini memfokuskan Kalendar Praktikum dengan aliran input ringkas: pilih tarikh > kategori > catatan. Rekod lewat (contohnya masukkan 17hb selepas merekod 26hb) akan disusun mengikut tarikh aktiviti menaik, bukan masa dimasukkan.

## Fungsi siap
- React + TypeScript frontend.
- Kalendar bulanan, pilih tarikh, tambah/edit/padam rekod.
- Kategori: Aktiviti sekolah, Pengajaran, Kokurikulum, Mesyuarat, Pencerapan, Cuti, Lain-lain.
- Masa pilihan, carian, penapis kategori dan eksport CSV.
- Auto-save ke localStorage browser.
- Cloudflare Pages Functions: `/api/health` dan `/api/ai` (Gemini proxy asas).

Menu lain disediakan sebagai ruang untuk fasa seterusnya; ia belum mempunyai fungsi penuh dalam V1 ini.

## Local run
1. Install Node.js LTS.
2. `npm install`
3. `npm run dev`

## Cloudflare Pages deploy
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Connect GitHub repository to Cloudflare Pages.

Set Cloudflare Pages > Settings > Variables and Secrets:
- `GEMINI_API_KEY` as Secret
- `GEMINI_MODEL` as variable (contoh model yang tersedia pada API key anda)

## Storage
Tiada D1 atau R2 digunakan. Data kalendar disimpan dalam browser melalui localStorage; ia tidak sync ke peranti lain. Export CSV untuk backup. Multi-device/multi-user sync memerlukan storan awan tambahan pada fasa seterusnya.


## Integrasi versi laptop untuk Generator dan PBD
RPH Akademik, Template & Dokumen, dan PBD membuka modul daripada versi laptop HTML terdahulu melalui `public/local-modules.html`. Ini mengekalkan fungsi asal:
- Upload template RPH sendiri → analisis AI → masukkan maklumat PdP → jana ikut format → edit dan export.
- AI Idea Assistant untuk bahagian aktiviti kosong.
- Jana semua aktiviti berdasarkan SK, SP dan objektif.
- PBD kelas/murid/SP dengan TP1–TP6 sahaja, tanpa tanda ✓.
Gemini dipanggil melalui `/api/ai` Cloudflare Pages Function. Tetapkan `GEMINI_API_KEY` sebagai Cloudflare Pages Secret. Jangan simpan API key dalam frontend.

Kalendar utama Cloudflare kekal seperti asal: pilih tarikh → kategori → catatan, termasuk backdate dan susunan mengikut tarikh aktiviti. Data kalendar disimpan dalam localStorage browser. Modul RPH/PBD versi laptop juga menggunakan localStorage browser pada domain yang sama.


## Build fix (Cloudflare Pages)
The TypeScript build setup includes React type packages and a Pages Functions context declaration in `functions/global.d.ts`. This resolves the reported missing `PagesFunction`, React JSX, and CSS module type errors. Cloudflare Pages still builds the Vite app with `npm run build` and publishes `dist`.


## Penyatuan navigasi dan layout
- React/Cloudflare menjadi shell utama dengan satu sidebar dan satu header.
- Modul RPH Generator, PBD, Template & Dokumen, RPH Tersimpan, Refleksi/Jurnal dan Tetapan dimuatkan di dalam iframe tanpa sidebar/header kedua.
- Kalendar Praktikum kekal sebagai modul React asal.
- Dashboard kini mempunyai ringkasan dan akses pantas.
- Navigasi utama menggunakan React state; tiada lagi pertukaran ke halaman standalone `local-modules.html`.


## RPH Kokurikulum khusus
- Menu RPH Kokurikulum kini modul berasingan.
- Modul ini hanya untuk bina, jana dengan Gemini, simpan, lihat dan cetak RPH aktiviti kokurikulum.
- Pilihan jenis: Kelab dan Persatuan, Unit Beruniform, Sukan dan Permainan.
- RPH Kokurikulum tidak lagi menjadi pilihan dalam Refleksi Harian/Jurnal Mingguan.

## Firebase Cloud Save
V2 menggunakan Firebase Authentication (email/password) dan Cloud Firestore untuk menyimpan:
- `users/{uid}/data/calendar` — rekod Kalendar Praktikum.
- `users/{uid}/data/modules` — RPH akademik, template, dokumen rujukan, PBD, jurnal dan RPH kokurikulum.

### Setup wajib dalam Firebase Console
1. Buka projek `rph-smart-praktikum`.
2. Authentication > Sign-in method > aktifkan **Email/Password**.
3. Firestore Database > Create database.
4. Buka tab Rules dan salin kandungan fail `firestore.rules` dari repository ini, kemudian Publish.
5. Pastikan domain Cloudflare Pages anda dibenarkan dalam Authentication > Settings > Authorized domains.
6. Deploy semula Cloudflare Pages.

Firebase API configuration dalam frontend ialah konfigurasi web Firebase (bukan Gemini secret). Kekalkan `GEMINI_API_KEY` sebagai Cloudflare Pages Secret untuk panggilan AI. Jangan masukkan Gemini API key ke dalam source code.

Data disimpan ke Firestore selepas pengguna log masuk. localStorage kekal sebagai cache setempat dan fallback sementara jika sambungan terputus. Data yang disimpan pada akaun Firebase boleh diakses semula pada peranti lain dengan log masuk menggunakan e-mel dan kata laluan yang sama.


## Gemini AI settings fix
- Tetapan Gemini menyimpan API Key dan model ke browser laptop melalui localStorage.
- API Key dihantar melalui HTTPS kepada Cloudflare Pages Function `/api/ai` semasa permintaan AI.
- Pages Function menggunakan API Key daripada browser; `GEMINI_API_KEY` Cloudflare Secret kekal sebagai pilihan fallback.
- API Key tidak dimasukkan ke dokumen Firestore `users/{uid}/data/modules`; hanya model dan data kerja disegerakkan.
- Butang Uji Sambungan menjalankan permintaan Gemini sebenar dan memaparkan kejayaan atau mesej ralat.
- Oleh sebab API Key berada dalam browser dan request pengguna, gunakan hanya pada peranti peribadi dan jangan kongsi akaun/browser.


## Refleksi PdP dan format eksport
- Refleksi harian kini mempunyai medan bilangan murid mencapai objektif, jumlah murid dan bilangan murid belum mencapai objektif.
- Ruangan tambahan: rumusan pencapaian, Kelebihan, Kekurangan, Cadangan Penambahbaikan, serta Ulasan Guru Pembimbing / Pensyarah Penyelia.
- Editor RPH Akademik menggunakan struktur refleksi yang sama dan memasukkan semua medan ke dalam eksport.
- Eksport Word menggunakan Arial 11 pt dan jarak baris 1.5.
- Eksport PDF melalui dialog cetakan pelayar dengan tetapan A4, Arial 11 pt dan jarak baris 1.5. Pilih 'Save as PDF'.
- Cetakan RPH Kokurikulum juga menggunakan Arial 11 pt dan jarak baris 1.5.

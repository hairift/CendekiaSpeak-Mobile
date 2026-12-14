# Rencana Pengembangan & Master Prompt: CendekiaSpeak Mobile

Dokumen ini menjadi panduan resmi perombakan total proyek dari aplikasi web menjadi aplikasi mobile **CendekiaSpeak Mobile (React Native + Expo)** bagi mahasiswa lintas program studi di **Universitas Catur Insan Cendekia**, terhubung penuh dengan backend **Sela AI (`sela-ai-backend/`)** dan **Supertonic Female TTS**.

---

## A. Master Prompt Pengerjaan Aplikasi Mobile

```text
Peran: Principal Mobile App Developer (React Native / Expo), 3D/WebRTC Audio Engineer, & UI/UX Designer.
Institusi: Universitas Catur Insan Cendekia, Cirebon, Indonesia.
Target: Mahasiswa non-Bahasa Inggris lintas program studi (Bisnis, Ekonomi, Sains, Kesehatan, Hukum, Komunikasi, Informatika) yang membutuhkan aplikasi mobile belajar bahasa Inggris siap pakai tanpa biaya langganan.

Spesifikasi Inti:
1. Stack Mobile JS/TS Gratis & Lintas Platform:
   - Aplikasi mobile pada `aplikasi-mobile/` menggunakan React Native + Expo (Android, iOS, dan Web Preview).
   - Seluruh nama variabel, fungsi, komponen, berkas, dan komentar wajib memakai bahasa Indonesia yang bersih dan mudah dipelihara.
2. Desain Tenang Tanpa AI Slop (Antislop + Hallmark Floor):
   - Tanpa landing page promosi; pengguna langsung disambut layar Masuk/Daftar nyata lalu masuk ke 5 tab utama: Beranda, Belajar, Sela 3D, TOEFL, dan Profil.
   - Bebas slogan bertele-tele, bebas label kapital berjarak, bebas tombol menumpuk, bebas kartu di dalam kartu, bebas emoji sebagai ikon.
   - Mode Terang (kertas hangat #F8F7F4, teks arang #181A1F, kobalt #1446A0) dan Mode Gelap (#101318, teks #EEF1F6, aksen #6EA8FE) lolos WCAG AA.
3. Sela 3D Real-Time (`sela-ai-backend/` + Three.js + Wawa Lip-Sync):
   - Pencahayaan studio hangat dan seimbang (ACESFilmic tone mapping exposure 0.90, bebas silau berlebih).
   - Tanpa tombol pause/play animasi: saat diam Sela berdiri tenang dengan napas/kedip halus; saat berbicara menjawab pengguna, animasi percakapan dan lip-sync A-I-U-E-O bergerak real-time, lalu kembali tenang saat selesai.
   - Identitas suara dijaga penuh sebagai "Sela" melalui Sela Voice Guard dan Supertonic Female TTS (F1-F5).
4. Materi Lengkap Siap Pakai (Bukan Demo):
   - Akun nyata (daftar, masuk, ubah profil, simpan progres) berbasis SQLite di `sela-ai-backend/`.
   - 140 soal TOEFL ITP standar resmi (50 Listening Supertonic TTS, 40 Structure & Written Expression, 50 Academic Reading across 5 wacana) dengan skor skala 310-677, CEFR, timer 115 menit, mode latihan per seksi, pembahasan, dan riwayat skor.
   - 240+ video pembelajaran bahasa Inggris aktif (22 klip MP4 lokal + 220+ video YouTube edukasi terverifikasi oEmbed).
   - 645.534+ lema bahasa Inggris terindeks lokal + kamus EN-ID + flashcard tersimpan per akun.
   - 51 unit kurikulum (3 semester modul resmi Universitas Catur Insan Cendekia + jalur lintas fakultas).
5. Riset Terpisah via Google Form:
   - Pre-Test, Post-Test, Kuesioner Pengalaman Pengguna (SUS), Pengujian Aplikasi (UAT/ISO 25010), dan Validasi Dosen ditempatkan terpisah pada menu Kuesioner Penelitian di Profil dengan tautan Google Form terpusat serta naskah instrumen siap salin di `docs/instrumen-gform/`.
```

---

## B. Alur Metodologi R&D & SDLC Aplikasi Mobile (8 Tahap)
1. **Penelitian Awal**: Identifikasi kebutuhan mahasiswa non-Inggris lintas fakultas Universitas Catur Insan Cendekia, tinjauan literatur 26 jurnal terkurasi, serta perbandingan objektif terhadap Duolingo.
2. **Analisis Kelayakan**: Evaluasi teknis (React Native Expo + Python WebRTC + Supertonic ONNX), ekonomi (gratis tanpa biaya API berbayar), operasional (UX mobile sederhana untuk non-IT), legal/privasi, dan jadwal.
3. **Perancangan Sistem**: Arsitektur 2-lapis (`aplikasi-mobile` <-> `sela-ai-backend`), ERD SQLite terpadu, spesifikasi 5 layar utama, dan desain visual berstandar Hallmark/Antislop.
4. **Pengembangan**: Implementasi autentikasi nyata, 51 unit kurikulum, 140 soal TOEFL ITP, 240+ video, 645.534+ kamus, serta Sela 3D real-time berpencahayaan studio seimbang.
5. **Pengujian & Validasi**: Pengujian sintaks Python/TypeScript, integrasi API SQLite/TTS/TOEFL/Leksikon, pengujian E2E Playwright pada viewport mobile `390x844` (Terang & Gelap, 0 error, 0 overflow), serta instrumen pengujian pengguna berbasis Google Form (SUS, UAT, Pre/Post-Test).
6. **Evaluasi & Revisi**: Pengumpulan umpan balik mahasiswa non-Inggris, non-IT, dan dosen melalui Google Form terpisah untuk penyempurnaan rilis.
7. **Kesiapan Rilis & Distribusi**: Build Expo Android/iOS/Web, konfigurasi backend lokal/VPS, reset riwayat repositori bersih dari `v1.0.0`.
8. **Pemeliharaan**: Pembaruan katalog video, bank soal TOEFL, dan sinkronisasi dokumentasi serta tangkapan layar secara berkala.

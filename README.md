# CendekiaSpeak Mobile

Aplikasi mobile pembelajaran bahasa Inggris lintas fakultas yang dibangun menggunakan **React Native (Expo SDK 52)** untuk mahasiswa non-jurusan Bahasa Inggris di **Universitas Catur Insan Cendekia**, Cirebon, Indonesia.

Aplikasi ini dirancang **100% All-in-One dan gratis tanpa perlu menyalakan laptop/server lokal**: cukup unduh berkas **Android `.APK`** dari halaman Releases, pasang di ponsel Android, dan hubungkan ke internet. Seluruh akun pengguna, progres 51 unit kurikulum, 362 video belajar, 140 soal TOEFL ITP, kamus Inggris-Indonesia, suara pelafalan perempuan (`expo-speech`), dan percakapan **Tutor 3D Sela AI** bekerja langsung dari ponsel.

---

## Unduh & Pasang Aplikasi Android (`.APK`)

1. Buka halaman **GitHub Releases**: https://github.com/hairift/CendekiaSpeak-Mobile/releases/latest
2. Unduh berkas **`CendekiaSpeak-Mobile-v1.2.0.apk`** (bertanda tangan rilis v1+v2+v3 & kompatibel Android 7 hingga Android 16).
3. Buka berkas `.apk` di ponsel Android Anda (aktifkan izin *Install unknown apps* bila diminta), lalu buka **CendekiaSpeak** dan buat akun langsung di aplikasi.
4. Tidak memerlukan laptop menyala, tidak memerlukan kunci API berbayar, dan tidak memerlukan pengaturan server manual.

---

## Pratinjau Tampilan Aplikasi Mobile (`390 x 844`)

| Autentikasi Akun | Beranda (Terang) | Beranda (Gelap) | Tutor 3D Sela (Terang) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/01-masuk-mobile-light.png" alt="Layar Masuk CendekiaSpeak Mobile" width="190" /> | <img src="docs/screenshots/02-beranda-mobile-light.png" alt="Beranda Mode Terang" width="190" /> | <img src="docs/screenshots/11-beranda-mobile-dark.png" alt="Beranda Mode Gelap" width="190" /> | <img src="docs/screenshots/06-sela-3d-mobile-light.png" alt="Tutor 3D Sela Mode Terang" width="190" /> |

| Tutor 3D Sela (Gelap) | Kurikulum 51 Unit | 362 Video Belajar | Kamus 645.534 Kata |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/10-sela-3d-mobile-dark.png" alt="Tutor 3D Sela Mode Gelap" width="190" /> | <img src="docs/screenshots/03-belajar-materi-mobile.png" alt="Kurikulum 51 Unit" width="190" /> | <img src="docs/screenshots/04-video-362-mobile.png" alt="Perpustakaan 362 Video" width="190" /> | <img src="docs/screenshots/05-kamus-645k-mobile.png" alt="Kamus Leksikon 645rb+" width="190" /> |

| Menu TOEFL ITP 140 Soal | Ruang Ujian TOEFL | Profil & Kuesioner Google Form |
| :---: | :---: | :---: |
| <img src="docs/screenshots/07-toefl-140-mobile.png" alt="Menu Simulasi TOEFL ITP" width="190" /> | <img src="docs/screenshots/08-toefl-ujian-mobile.png" alt="Ujian Listening TOEFL 140 Soal" width="190" /> | <img src="docs/screenshots/09-profil-gform-mobile.png" alt="Profil dan Kuesioner Google Form" width="190" /> |

---

## Fitur Utama (All-in-One Tanpa Server Laptop)

1. **Akun & Progres Langsung di Perangkat (Tanpa Landing Page)**
   - Pendaftaran akun, masuk akun, progres unit, riwayat skor TOEFL, dan kartu kosakata tersimpan permanen di perangkat pengguna (`AsyncStorage`) sehingga langsung siap pakai meski laptop dimatikan.
2. **Tutor Percakapan 3D Sela AI Langsung ke Cloud (`Sela 3D`)**
   - Terhubung langsung dari aplikasi Android ke layanan suara Sela AI Cloud (WebSocket Opus + WebCodecs `AudioEncoder`/`AudioDecoder`) lengkap dengan pelindung identitas suara Sela di perangkat.
   - Pencahayaan studio potret cerah alami (`RoomEnvironment` PBR + `ACESFilmicToneMapping`, eksposur `1.12`) nyaman dilihat pada Mode Terang maupun Mode Gelap.
   - Tanpa tombol jeda animasi: Sela berdiri tenang pada pose `Idle` saat tidak ditanya, lalu bergerak real-time (`Talking`/`Nodding`) dengan sinkronisasi bibir A-I-U-E-O ketika menjawab.
3. **Simulasi TOEFL ITP 140 Soal (Skor 310 - 677)**
   - 140 soal unik terbundel langsung di dalam APK: **50 Listening Comprehension** (suara perempuan bawaan `expo-speech` / Supertonic opsional), **40 Structure & Written Expression** (15 Completion + 25 Error Spotting), dan **50 Reading Comprehension** (5 wacana universitas lintas fakultas).
   - Mendukung Simulasi Penuh (115 menit), Tes Diagnostik Cepat (30 soal), latihan per bagian, pembahasan bahasa Indonesia, dan riwayat skor tersimpan.
4. **Kurikulum 51 Unit, 362 Video Terverifikasi, dan Kamus 645.534+ Kata (`Belajar`)**
   - **Materi**: 51 unit terstruktur (3 semester modul resmi UCIC + tautan PDF + 4 modul lanjutan + 6 jalur lintas fakultas).
   - **Video**: 362 video belajar terverifikasi (22 klip MP4 Creative Commons via CDN + 340 video YouTube edukasi terverifikasi oEmbed) dilengkapi latihan shadowing subtitel.
   - **Kamus**: 1.542 terjemahan cepat EN-ID luring terbundel + pencarian 645.534+ kosakata Inggris online (Datamuse & Free Dictionary API) + tombol suara pelafalan + Kartu Kosakata pribadi.
5. **Instrumen Penelitian Terpisah melalui Google Form (`Profil`)**
   - Pre-Test, Post-Test, System Usability Scale (SUS), Pengujian Aplikasi (UAT & ISO/IEC 25010 vs Duolingo), dan Lembar Validasi Dosen ditempatkan terpisah melalui 5 tautan Google Form eksternal.

---

## Perbandingan Singkat dengan Duolingo

| Aspek | CendekiaSpeak Mobile | Duolingo |
| :--- | :--- | :--- |
| Percakapan Suara 3D AI | Gratis dua arah langsung ke Cloud dengan avatar 3D Sela | Dibatasi paket berbayar (Max), tanpa avatar 3D |
| Simulasi TOEFL ITP | 140 soal penuh terstandar (skor 310-677 + CEFR) | Tidak tersedia (tes DET terpisah & berbayar) |
| Perpustakaan Video Shadowing | 362 video terverifikasi (22 klip MP4 + 340 YouTube) | Latihan kalimat singkat tanpa pustaka video panjang |
| Cakupan Kamus | 645.534+ kata Inggris + terjemahan Indonesia + TTS | Terbatas pada kata per unit kursus |
| Keselarasan Kampus | 51 unit lintas fakultas + 3 modul PDF resmi UCIC | Kurikulum umum konsumen |
| Kemandirian Instalasi | 1 berkas APK all-in-one siap pasang (tanpa biaya) | Freemium dengan batasan hati & paywall |

---

## Mode Pengembang (Opsional)

Untuk menjalankan atau memodifikasi kode sumber dari komputer:

```powershell
# 1. Jalankan pratinjau mobile di peramban (port 8081) atau Expo Go:
cd aplikasi-mobile
npm install
npx expo start

# 2. Build ulang Android APK release secara lokal (memerlukan JDK 17 & Android SDK):
npx expo prebuild --platform android --clean
cd android
.\gradlew.bat assembleRelease --no-daemon

# 3. (Opsional) Jalankan backend Python Sela AI lokal untuk Supertonic ONNX F1-F5:
cd sela-ai-backend
.\.venv\Scripts\python.exe main.py
```

---

## Dokumentasi & Naskah Penelitian
- Dokumentasi Arsitektur, ERD, dan Pengujian: [docs/DOKUMENTASI_SISTEM.md](docs/DOKUMENTASI_SISTEM.md)
- Rencana & Prompt Pembangunan Mobile: [docs/RENCANA_DAN_PROMPT_MOBILE.md](docs/RENCANA_DAN_PROMPT_MOBILE.md)
- Panduan & Soal 5 Google Form Penelitian: [docs/instrumen-gform/PANDUAN_GOOGLE_FORM.md](docs/instrumen-gform/PANDUAN_GOOGLE_FORM.md)
- Naskah Jurnal Ilmiah (Template Resmi): [Jurnal/Manuscript_CendekiaSpeak_UCIC.docx](Jurnal/Manuscript_CendekiaSpeak_UCIC.docx)

## Tim Penulis
**Universitas Catur Insan Cendekia, Cirebon, Indonesia**
- **Muhammad Arif Triayana** (`arif.triyana.25@gmail.com`)
- **Pranaja Gathan Aqila**
- **Julian Atha Maulana**
- **Arya Wijaya**

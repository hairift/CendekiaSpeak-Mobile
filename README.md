# CendekiaSpeak Mobile

Aplikasi mobile pembelajaran bahasa Inggris lintas fakultas yang dibangun menggunakan **React Native (Expo)** dan backend suara real-time **Sela AI (Python WebRTC + SQLite + Supertonic ONNX TTS)** untuk mahasiswa non-jurusan Bahasa Inggris di **Universitas Catur Insan Cendekia**, Cirebon, Indonesia.

Seluruh fitur berjalan tanpa biaya langganan berbayar dan tanpa kunci API berbayar: pembuatan akun dan progres tersimpan nyata di SQLite lokal, avatar 3D Sela bergerak real-time saat menjawab pertanyaan suara, tersedia 51 unit kurikulum kampus, 362 video belajar terverifikasi, leksikon 645.534 kata Inggris, serta simulasi TOEFL ITP 140 soal (skala skor 310 sampai 677).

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

## Fitur Utama

1. **Langsung Masuk Akun Nyata (Tanpa Landing Page)**
   - Pendaftaran dan masuk akun tersimpan permanen di basis data SQLite (`PBKDF2-SHA256` + token Bearer `HMAC-SHA256`).
   - Menyimpan progres unit, riwayat skor TOEFL, kartu kosakata pribadi, dan target belajar harian per akun.
2. **Tutor Percakapan 3D Sela AI (`Sela 3D`)**
   - Percakapan suara dua arah real-time melalui WebRTC (`sela-ai-backend/`) lengkap dengan pelindung identitas suara Sela.
   - Pencahayaan studio hangat terkalibrasi (`ACESFilmicToneMapping`, eksposur `0.86`) agar nyaman dipandang pada Mode Terang dan Mode Gelap.
   - Tanpa tombol jeda animasi: Sela berdiri tenang pada pose `Idle` ketika tidak ditanya, lalu bergerak alami (`Talking` & `Nodding`) dengan sinkronisasi bibir A-I-U-E-O (`wawa-lipsync`) saat menjawab.
3. **Simulasi TOEFL ITP 140 Soal (Skor 310 - 677)**
   - Struktur penuh 140 soal unik: **50 Listening Comprehension** (suara perempuan Supertonic ONNX TTS), **40 Structure & Written Expression** (15 Completion + 25 Error Identification), dan **50 Reading Comprehension** (5 wacana universitas lintas fakultas).
   - Mendukung Simulasi Penuh (115 menit), Tes Diagnostik Cepat (30 soal), dan latihan per bagian lengkap dengan pembahasan bahasa Indonesia serta riwayat skor tersimpan.
4. **Kurikulum 51 Unit, 362 Video Terverifikasi, dan Kamus 645.534 Kata (`Belajar`)**
   - **Materi**: 51 unit terstruktur mencakup 3 semester modul resmi UCIC (terhubung PDF), 4 modul lanjutan, dan 6 jalur lintas fakultas (Bisnis, Ekonomi, Sains, Kesehatan, Hukum, Komunikasi).
   - **Video**: 362 video belajar terverifikasi (22 klip MP4 luring Creative Commons + 340 video YouTube edukasi terverifikasi oEmbed) dilengkapi latihan shadowing subtitel.
   - **Kamus**: 645.534 entri kata Inggris terindeks lokal + 1.542 terjemahan cepat bahasa Indonesia + audio pelafalan Supertonic Perempuan (`F1` sampai `F5`) + Kartu Kosakata pribadi.
5. **Instrumen Penelitian Terpisah melalui Google Form (`Profil`)**
   - Pre-Test, Post-Test, System Usability Scale (SUS), Pengujian Aplikasi (UAT & ISO/IEC 25010 vs Duolingo), dan Lembar Validasi Dosen ditempatkan terpisah melalui tautan eksternal Google Form agar layar belajar tetap bersih.

---

## Perbandingan Singkat dengan Duolingo

| Aspek | CendekiaSpeak Mobile | Duolingo |
| :--- | :--- | :--- |
| Percakapan Suara 3D AI | Gratis dua arah WebRTC dengan avatar 3D Sela | Dibatasi paket berbayar (Max), tanpa avatar 3D |
| Simulasi TOEFL ITP | 140 soal penuh terstandar (skor 310-677 + CEFR) | Tidak tersedia (tes DET terpisah & berbayar) |
| Perpustakaan Video Shadowing | 362 video terverifikasi (22 luring + 340 YouTube) | Latihan kalimat singkat tanpa pustaka video panjang |
| Cakupan Kamus | 645.534 kata Inggris + audio Supertonic TTS F1-F5 | Terbatas pada kata per unit kursus |
| Keselarasan Kampus | 51 unit lintas fakultas + 3 modul PDF resmi UCIC | Kurikulum umum konsumen |
| Instrumen Penelitian | 5 tautan Google Form terpisah (Pre/Post, SUS, UAT) | Tidak tersedia |

---

## Struktur Proyek

```text
.
├── aplikasi-mobile/          # Aplikasi React Native (Expo SDK 52, TypeScript, variabel Indonesia)
│   ├── App.tsx               # Navigasi 5 tab bawah (Beranda, Belajar, Sela 3D, TOEFL, Profil)
│   └── src/
│       ├── konfigurasi/      # Tautan eksternal 5 Google Form penelitian
│       ├── layanan/          # Klien API REST, AsyncStorage, pemutar Supertonic TTS lintas platform
│       ├── layar/            # 6 layar utama mobile bersih & responsif
│       ├── tema/             # Palet warna Mode Terang & Gelap (WCAG AA)
│       └── tipe/             # Model tipe TypeScript
├── sela-ai-backend/          # Backend Python terpadu (WebRTC Sela AI, Supertonic TTS, SQLite, API)
│   ├── src/
│   │   ├── __init__.py       # Server aiohttp, WebRTC offer/ICE, STT, Supertonic TTS
│   │   ├── mobile_api.py     # Auth SQLite, progres, 140 TOEFL, 362 video, kamus 645.534 kata
│   │   ├── server.py         # Jembatan percakapan Sela AI + Identity Voice Guard
│   │   └── tts_supertonic.py # Mesin Supertonic ONNX suara perempuan F1-F5
│   ├── static_3d/            # Panggung WebGL 3D Sela luring (Three.js + wawa-lipsync)
│   └── data_statis/          # JSON kurikulum 51 unit, 362 video, 140 soal TOEFL, kamus EN-ID
├── aset-media/               # Model ai-sela.glb, 22 klip MP4 luring, 3 modul PDF UCIC, maskot
├── data-lexicon/             # Indeks terkompresi 645.534 kata Inggris (english-600k.txt.gz)
├── docs/                     # Dokumentasi sistem, rencana mobile, panduan GForm, tangkapan layar
└── Jurnal/                   # 26 referensi jurnal terkurasi + naskah DOCX sesuai Template Journal
```

---

## Cara Menjalankan (100% Gratis)

### 1. Jalankan Backend Sela AI (Port `51000`)
```powershell
cd sela-ai-backend
.\.venv\Scripts\python.exe main.py
```
Backend otomatis menginisialisasi basis data SQLite (`sela-ai-backend/data/cendekiaspeak_mobile.db`), memuat 645.534 kata leksikon, dan menghangatkan mesin suara perempuan Supertonic ONNX.

### 2. Jalankan Aplikasi Mobile (`aplikasi-mobile/`)
```powershell
cd aplikasi-mobile
npm install

# Jalankan di Android / iOS lewat aplikasi Expo Go (pindai QR di terminal):
npx expo start

# Atau jalankan pratinjau mobile di peramban (port 8081):
npm run web
```
> **Catatan untuk perangkat ponsel fisik (Expo Go)**: Pastikan ponsel dan laptop berada pada jaringan Wi-Fi yang sama, lalu buka tombol **Atur Alamat Server Lokal** pada layar Masuk (atau menu **Profil**) dan isi alamat IP Wi-Fi laptop, misalnya `http://192.168.1.10:51000`.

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

# Dokumentasi Sistem CendekiaSpeak Mobile

Dokumen teknis ini merangkum arsitektur perangkat lunak, rancangan basis data SQLite, alur percakapan WebRTC 3D Sela AI, skala konten akademik, serta hasil verifikasi pengujian otomatis pada aplikasi **CendekiaSpeak Mobile** (Universitas Catur Insan Cendekia).

---

## 1. Arsitektur Sistem Mobile

Aplikasi memisahkan antarmuka pengguna mobile lintas platform (`aplikasi-mobile/`) dari layanan pemrosesan suara real-time, sintesis ucapan neural, indeks kamus masif, dan penyimpanan basis data (`sela-ai-backend/`).

```mermaid
flowchart LR
    Pengguna["Mahasiswa & Dosen (Android / iOS / Mobile Web)"] --> App["aplikasi-mobile (React Native + Expo SDK 52)"]
    App -->|"REST JSON + Bearer Token"| Api["sela-ai-backend/src/mobile_api.py (Port 51000)"]
    App -->|"WebView / IFrame"| Studio3D["Studio 3D Sela (/studio-3d-sela: Three.js + wawa-lipsync)"]
    Studio3D -->|"WebRTC Audio + DataChannel"| WebRTC["SelaAiServer + Identity Voice Guard"]
    Api --> DB[("SQLite cendekiaspeak_mobile.db")]
    Api --> Lex[("english-600k.txt.gz (645.534 kata)")]
    Api --> Statis["Data Statis (51 Unit, 362 Video, 140 TOEFL)"]
    Api --> TTS["Supertonic ONNX Female TTS (F1-F5)"]
    App -->|"Tautan Eksternal"| GForm["5 Google Form Penelitian (Pre/Post, SUS, UAT, Validasi)"]
```

---

## 2. Rancangan Basis Data Relasional (SQLite)

Seluruh data pengguna nyata disimpan pada `sela-ai-backend/data/cendekiaspeak_mobile.db` dengan integritas kunci asing (`PRAGMA foreign_keys = ON`) dan hash sandi `PBKDF2-HMAC-SHA256` (120.000 iterasi + garam acak 16-byte).

```mermaid
erDiagram
    PENGGUNA ||--o{ PROGRES_UNIT : menyelesaikan
    PENGGUNA ||--o{ HASIL_TOEFL : mencatat
    PENGGUNA ||--o{ KARTU_KOSAKATA : menyimpan
    PENGGUNA ||--o{ AKTIVITAS_HARIAN : melacak

    PENGGUNA {
        int id PK
        text nama
        text email UK
        text kata_sandi_hash
        text garam
        text program_studi
        text level_bahasa
        int target_menit
        text suara_tts
        text dibuat_pada
    }
    PROGRES_UNIT {
        int id PK
        int pengguna_id FK
        text slug_unit
        int selesai
        int skor_kuis
        text diperbarui_pada
    }
    HASIL_TOEFL {
        int id PK
        int pengguna_id FK
        text mode
        int benar_listening
        int benar_structure
        int benar_reading
        int total_soal
        int skor_skala
        text level_cefr
        int durasi_detik
        text dibuat_pada
    }
    KARTU_KOSAKATA {
        int id PK
        int pengguna_id FK
        text kata
        text arti_id
        text contoh
        text status_hafal
        text dibuat_pada
    }
    AKTIVITAS_HARIAN {
        int id PK
        int pengguna_id FK
        text tanggal
        int menit_belajar
        int sesi_selesai
    }
```

---

## 3. Diagram Urutan Percakapan Suara 3D Sela AI

```mermaid
sequenceDiagram
    participant M as LayarTutorSela (Mobile)
    participant S3D as Studio 3D Sela (Three.js + wawa-lipsync)
    participant BE as sela-ai-backend (aiortc + Supertonic)

    Note over S3D: Kondisi awal: Pose Idle tenang, pencahayaan hangat 0.86, tanpa tombol jeda
    M->>S3D: postMessage(perintah: mulai_bicara)
    S3D->>BE: GET /api/ice & POST /api/offer (SDP + Mikrofon)
    BE-->>S3D: SDP Answer + DataChannel chat terbuka
    S3D-->>M: status_koneksi: terhubung (tetap tenang di pose Idle hingga ditanya)
    M->>S3D: Mahasiswa berbicara atau mengetik pertanyaan bahasa Inggris
    S3D->>BE: Audio mikrofon / DataChannel wake
    BE-->>S3D: Event tts sentence_start + Stream Audio 48kHz (Voice Guard Sela aktif)
    Note over S3D: Animasi Talking/Nodding aktif realtime + lip-sync morph target A-I-U-E-O
    BE-->>S3D: Event tts stop
    Note over S3D: Transisi crossFadeTo halus kembali ke pose Idle tenang
```

---

## 4. Rekapitulasi Skala Data & Endpoint Backend

| Endpoint | Metode | Deskripsi & Hasil Verifikasi |
| :--- | :---: | :--- |
| `/api/auth/daftar`, `/api/auth/masuk` | `POST` | Pembuatan akun & masuk nyata dengan token Bearer `HMAC-SHA256` |
| `/api/auth/profil` | `GET`, `PUT` | Ambil & ubah profil lintas fakultas + statistik belajar harian |
| `/api/kurikulum` | `GET` | 51 unit kurikulum (3 semester UCIC + PDF + 4 lanjutan + 6 lintas fakultas) |
| `/api/progres` | `GET`, `POST` | Simpan kelulusan kuis & status selesai unit ke SQLite |
| `/api/video` | `GET` | 362 video terverifikasi (22 klip MP4 luring + 340 YouTube oEmbed aktif) |
| `/api/kamus/jelajah`, `/api/kamus/detail` | `GET` | 645.534 kata Inggris lokal + 1.542 terjemahan Indonesia + Free Dictionary |
| `/api/kosakata/kartu` | `GET`, `POST`, `DELETE` | Manajemen kartu kosakata pribadi per pengguna |
| `/api/toefl/bank` | `GET` | 140 soal TOEFL ITP unik (50 Listening, 40 Structure, 50 Reading) |
| `/api/toefl/simpan`, `/api/toefl/riwayat` | `POST`, `GET` | Penyimpanan & riwayat skor skala `310 - 677` + tingkat CEFR |
| `/api/tts` | `GET`, `POST` | Sintesis ucapan perempuan Supertonic ONNX (`F1` sampai `F5`, RIFF WAV) |
| `/studio-3d-sela`, `/media/model/ai-sela.glb` | `GET` | Panggung WebGL 3D Sela luring (bundel `studio3d.bundle.js` 616 KB) |

---

## 5. Hasil Verifikasi Otomatis (Mobile `390 x 844`, Terang & Gelap)

1. **Kompilasi & Pemeriksaan Tipe**: `py_compile` (0 galat), `tsc --noEmit` (0 galat), `expo export --platform web` (426 modul terbundel bersih).
2. **Pengujian E2E Headless Chromium (`390 x 844`, `deviceScaleFactor: 2`)**:
   - **0 `console.error`**, **0 `pageerror`**, dan **0 overflow horizontal** (`scrollWidth === 390` pada seluruh 11 tangkapan layar).
   - Verifikasi visual memastikan pencahayaan 3D Sela tidak silau pada Mode Terang maupun Mode Gelap, tombol jeda animasi telah dihapus total, dan 5 tautan Google Form penelitian terpisah rapi pada layar Profil.

### Galeri Tangkapan Layar Verifikasi

| Layar | Berkas Tangkapan Layar |
| :--- | :--- |
| Masuk & Daftar Akun | [01-masuk-mobile-light.png](screenshots/01-masuk-mobile-light.png) |
| Beranda Mode Terang | [02-beranda-mobile-light.png](screenshots/02-beranda-mobile-light.png) |
| Beranda Mode Gelap | [11-beranda-mobile-dark.png](screenshots/11-beranda-mobile-dark.png) |
| Kurikulum 51 Unit | [03-belajar-materi-mobile.png](screenshots/03-belajar-materi-mobile.png) |
| 362 Video Belajar | [04-video-362-mobile.png](screenshots/04-video-362-mobile.png) |
| Kamus 645.534 Kata | [05-kamus-645k-mobile.png](screenshots/05-kamus-645k-mobile.png) |
| Tutor 3D Sela (Terang) | [06-sela-3d-mobile-light.png](screenshots/06-sela-3d-mobile-light.png) |
| Tutor 3D Sela (Gelap) | [10-sela-3d-mobile-dark.png](screenshots/10-sela-3d-mobile-dark.png) |
| Menu TOEFL ITP 140 Soal | [07-toefl-140-mobile.png](screenshots/07-toefl-140-mobile.png) |
| Ruang Ujian Listening TOEFL | [08-toefl-ujian-mobile.png](screenshots/08-toefl-ujian-mobile.png) |
| Profil & Kuesioner Google Form | [09-profil-gform-mobile.png](screenshots/09-profil-gform-mobile.png) |

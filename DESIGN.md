# Sistem Desain CendekiaSpeak Mobile

Dokumen ini menetapkan aturan visual dan pengalaman pengguna aplikasi mobile **CendekiaSpeak** (Universitas Catur Insan Cendekia).

## Prinsip Inti
1. **Tenang dan Langsung Pakai**: Tanpa halaman promosi (landing page), langsung membuka layar masuk/daftar lalu beranda belajar.
2. **Satu Aksi Utama per Layar**: Hindari tombol berlebihan, kartu bersarang di dalam kartu, atau hiasan visual yang mengganggu mahasiswa non-TI.
3. **Kontras WCAG AA Penuh**: Mode Terang (`#F8F7F4` / `#FFFFFF` / `#1446A0`) dan Mode Gelap (`#101318` / `#181D25` / `#6EA8FE`) dengan rasio kontras teks >= 4.5:1.
4. **Target Sentuh Nyaman Mobile**: Seluruh tombol utama dan navigasi bawah memiliki tinggi minimal `44px - 50px`.
5. **Panggung 3D Sela Terkalibrasi**: Pencahayaan studio hangat seimbang (`ACESFilmicToneMapping`, eksposur `0.86`), tanpa tombol jeda animasi, diam tenang di pose `Idle` saat tidak ditanya, dan bergerak sinkron bibir A-I-U-E-O secara realtime saat menjawab.

## Palet Warna
| Token | Mode Terang | Mode Gelap | Fungsi |
| :--- | :--- | :--- | :--- |
| `latar` | `#F8F7F4` | `#101318` | Latar layar utama |
| `permukaan` | `#FFFFFF` | `#181D25` | Permukaan panel dan daftar |
| `permukaanHalus` | `#EFECE6` | `#212834` | Latar segmen dan lencana netral |
| `garis` | `#E3DFD7` | `#2A3342` | Garis pemisah halus 1px |
| `teksUtama` | `#181A1F` | `#EEF1F6` | Judul dan isi bacaan utama |
| `teksSekunder` | `#525866` | `#A6B0BF` | Deskripsi dan metadata |
| `utama` | `#1446A0` | `#6EA8FE` | Aksi primer dan indikator aktif |
| `sukses` | `#166534` | `#4ADE80` | Status selesai dan jawaban benar |
| `bahaya` | `#B42318` | `#F87171` | Pesan galat dan tombol henti |

## Struktur Navigasi Mobile (5 Tab Bawah)
1. **Beranda**: Ringkasan target harian, capaian unit/TOEFL/kartu, dan 4 pintasan utama.
2. **Belajar**: Segmen `Materi` (51 unit + PDF UCIC), `Video` (362 video terverifikasi + shadowing), dan `Kamus` (645.534+ kata + kartu kosakata).
3. **Sela 3D**: Percakapan suara WebRTC dengan avatar 3D realtime.
4. **TOEFL**: Simulasi TOEFL ITP 140 soal (skala 310-677) dan riwayat skor.
5. **Profil**: Pengaturan akun, tema, suara Supertonic F1-F5, alamat server lokal, dan tautan terpisah Kuesioner Penelitian (Google Form).

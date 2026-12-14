# Panduan Instrumen Penelitian Google Form - CendekiaSpeak Mobile

Seluruh instrumen pengumpulan data penelitian untuk mahasiswa non-jurusan Bahasa Inggris dan dosen non-TI **Universitas Catur Insan Cendekia** dipisahkan dari layar belajar utama melalui tautan **Google Form** eksternal (dapat diakses dari menu `Profil -> Kuesioner Penelitian (Google Form)` di aplikasi mobile). Pemisahan ini menjaga antarmuka belajar tetap ringan, bebas gangguan, sekaligus menghasilkan rekapan spreadsheet Google Sheets/Excel yang siap dianalisis secara statistik (Uji Wilcoxon/Paired t-test, Normalized N-Gain, dan Skor SUS).

Setelah Anda membuat 5 formulir di Google Forms dari cetak biru di bawah, perbarui alamat URL pada berkas [tautanRiset.ts](file:///d:/01.%20Kampus_UCIC/Semester%203/02_English%20For%20Specific/English_Web_Project/aplikasi-mobile/src/konfigurasi/tautanRiset.ts).

---

## Formulir 1: Pre-Test Kemampuan Bahasa Inggris
- **Sasaran**: Mahasiswa lintas fakultas (sebelum memakai aplikasi).
- **Identitas Responden**: Nama Lengkap, NIM, Program Studi, Semester, Pengalaman Menggunakan Aplikasi Belajar Inggris Sebelumnya (contoh: Duolingo / Lainnya / Belum Pernah).
- **Struktur Soal (20 Butir Pilihan Ganda, Skor 0-100, bobot 5 poin/soal)**:
  - 7 soal Vocabulary & Academic Reading Context (A2-B2)
  - 7 soal Grammar & Written Expression (Subject-Verb Agreement, Conditionals, Parallel Structure, Tenses)
  - 6 soal Practical Campus & Workplace Dialogue Inference
- **Kolom Ekspor Excel/Sheets**: `Timestamp`, `Nama`, `NIM`, `Program_Studi`, `Skor_PreTest`, `Aplikasi_Pembanding`.

---

## Formulir 2: Post-Test Kemampuan Bahasa Inggris
- **Sasaran**: Peserta yang sama setelah 1-2 minggu menggunakan CendekiaSpeak Mobile (materi kurikulum, video shadowing, Tutor 3D Sela, dan simulasi TOEFL ITP).
- **Struktur Soal**: 20 butir paralel setara tingkat kesulitan Pre-Test (skor 0-100) untuk menghitung **Normalized Gain (Hake, 1998)**:
  $$g = \frac{\text{Skor Post-Test} - \text{Skor Pre-Test}}{100 - \text{Skor Pre-Test}}$$
- **Pertanyaan Tambahan**: Skor Simulasi TOEFL ITP tertinggi yang dicapai di aplikasi (310-677) dan jumlah unit kurikulum yang diselesaikan.

---

## Formulir 3: Kuesioner Pengalaman Pengguna (System Usability Scale / SUS)
- **Skala**: Likert 1 (Sangat Tidak Setuju) sampai 5 (Sangat Setuju).
- **10 Pernyataan Baku Brooke (1996) yang Disesuaikan Bahasa Indonesia**:
  1. Saya merasa akan sering menggunakan aplikasi mobile CendekiaSpeak untuk berlatih bahasa Inggris.
  2. Saya merasa aplikasi ini terlalu rumit padahal seharusnya bisa lebih sederhana. *(item genap/negatif)*
  3. Saya merasa aplikasi CendekiaSpeak mudah digunakan sejak pertama kali dibuka.
  4. Saya merasa membutuhkan bantuan orang teknis (IT) untuk bisa memakai aplikasi ini. *(item genap/negatif)*
  5. Saya merasa berbagai fitur (Kurikulum, Video, Kamus, Sela 3D, TOEFL) terintegrasi dengan rapi.
  6. Saya merasa terlalu banyak ketidakonsistenan tampilan di dalam aplikasi ini. *(item genap/negatif)*
  7. Saya yakin sebagian besar mahasiswa non-TI dapat mempelajari cara memakai aplikasi ini dengan cepat.
  8. Saya merasa aplikasi ini terasa membingungkan atau merepotkan saat dipakai di ponsel. *(item genap/negatif)*
  9. Saya merasa percaya diri saat berlatih menggunakan aplikasi ini.
  10. Saya perlu mempelajari banyak hal teknis terlebih dahulu sebelum bisa menggunakan aplikasi ini. *(item genap/negatif)*
- **Rumus Penilaian di Excel/Google Sheets**:
  - Item ganjil (1, 3, 5, 7, 9): `Nilai - 1`
  - Item genap (2, 4, 6, 8, 10): `5 - Nilai`
  - **Total Skor SUS** = `(Jumlah seluruh skor hasil konversi) x 2.5` (rentang 0-100; target layak >= 68, kategori Baik/Excellent >= 80).

---

## Formulir 4: Pengujian Aplikasi (UAT, ISO/IEC 25010 & Perbandingan dengan Duolingo)
- **Skala**: Likert 1 (Sangat Kurang) sampai 5 (Sangat Baik).
- **Dimensi ISO/IEC 25010 & Fungsionalitas**:
  1. **Functional Suitability**: Pembuatan akun, login, penyimpanan progres unit, dan riwayat skor TOEFL berjalan akurat.
  2. **Performance Efficiency**: Pencarian kamus 645.534+ kata, pemutaran 362 video, dan suara Supertonic TTS merespons cepat.
  3. **Usability & Visual Comfort**: Pencahayaan avatar 3D Sela nyaman dilihat (tidak silau) serta tata letak layar ponsel tidak padat/membingungkan.
  4. **Interactive Speaking Realism**: Avatar 3D Sela diam tenang saat tidak ditanya dan bergerak sinkron bibir secara realtime saat menjawab pertanyaan suara.
  5. **TOEFL & Academic Depth**: Simulasi TOEFL ITP 140 soal (Listening, Structure, Reading) terasa nyata dan relevan bagi mahasiswa lintas fakultas.
- **Bagian Pembanding terhadap Aplikasi Existing (Duolingo)**:
  6. Dibandingkan Duolingo, seberapa membantu fitur **percakapan suara 3D realtime gratis (Sela AI)** dalam melatih keberanian berbicara bahasa Inggris?
  7. Dibandingkan Duolingo, seberapa bermanfaat integrasi **simulasi TOEFL ITP 140 soal lengkap + 362 video belajar + leksikon 645.534+ kata** tanpa batasan hati (hearts) atau biaya langganan?
  8. Dibandingkan Duolingo, apakah keselarasan materi dengan **kurikulum 3 semester universitas** membantu perkuliahan Anda?
  9. *(Isian Singkat)* Fitur apa yang paling Anda sukai dari CendekiaSpeak Mobile?
  10. *(Isian Singkat)* Saran perbaikan untuk versi berikutnya.

---

## Formulir 5: Lembar Validasi Ahli Materi & Dosen Non-TI
- **Sasaran**: Dosen pengampu mata kuliah Bahasa Inggris dan dosen program studi non-TI di Universitas Catur Insan Cendekia.
- **Indikator Penilaian (Skala 1-5)**:
  1. Kesesuaian 51 unit kurikulum dengan RPS 3 semester dan kebutuhan lintas fakultas (bisnis, ekonomi, kesehatan, sosial, teknologi).
  2. Akurasi isi dan tingkat kesulitan bank 140 soal simulasi TOEFL ITP (Listening, Structure, Reading).
  3. Kualitas kejelasan pelafalan suara perempuan Supertonic TTS untuk latihan menyimak mandiri.
  4. Kemudahan navigasi aplikasi bagi mahasiswa dan dosen dengan latar belakang non-TI.
  5. Kelayakan aplikasi untuk diuji coba langsung di kelas (Pilihan: *Layak Tanpa Revisi* / *Layak dengan Revisi Kecil* / *Perlu Revisi Mayor*).

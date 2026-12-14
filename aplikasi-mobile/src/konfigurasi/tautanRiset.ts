// Tautan terpisah Google Form untuk instrumen penelitian Universitas Catur Insan Cendekia.
// Ganti URL di bawah ini dengan tautan Google Form resmi yang diterbitkan tim peneliti.

export interface ItemKuesionerRiset {
  id: string;
  judul: string;
  ringkasan: string;
  tahap: string;
  tautanGform: string;
}

export const DAFTAR_KUESIONER_GFORM: ItemKuesionerRiset[] = [
  {
    id: "pre-test",
    judul: "Pre-Test Kemampuan Bahasa Inggris",
    ringkasan: "Diisi peserta sebelum menggunakan CendekiaSpeak Mobile untuk mengukur skor dasar.",
    tahap: "Sebelum Uji Coba",
    tautanGform: "https://docs.google.com/forms/d/e/PRETEST_CENDEKIASPEAK_UCIC/viewform",
  },
  {
    id: "post-test",
    judul: "Post-Test Kemampuan Bahasa Inggris",
    ringkasan: "Diisi setelah menyelesaikan sesi belajar mandiri dan simulasi TOEFL di aplikasi.",
    tahap: "Setelah Uji Coba",
    tautanGform: "https://docs.google.com/forms/d/e/POSTTEST_CENDEKIASPEAK_UCIC/viewform",
  },
  {
    id: "sus-pengalaman",
    judul: "Kuesioner Pengalaman Pengguna (SUS)",
    ringkasan: "10 pernyataan standar System Usability Scale untuk menilai kemudahan pemakaian.",
    tahap: "Evaluasi UX",
    tautanGform: "https://docs.google.com/forms/d/e/SUS_PENGALAMAN_CENDEKIASPEAK_UCIC/viewform",
  },
  {
    id: "uat-pengujian",
    judul: "Kuesioner Pengujian Aplikasi (UAT & ISO 25010)",
    ringkasan: "Penilaian kelayakan fungsi, kecepatan respon, keandalan audio 3D, dan pembanding Duolingo.",
    tahap: "Uji Kelayakan",
    tautanGform: "https://docs.google.com/forms/d/e/UAT_ISO25010_CENDEKIASPEAK_UCIC/viewform",
  },
  {
    id: "validasi-dosen",
    judul: "Lembar Validasi Ahli & Dosen Non-TI",
    ringkasan: "Instrumen validasi kelayakan materi lintas fakultas dan kesesuaian pedagogik dosen.",
    tahap: "Validasi Ahli",
    tautanGform: "https://docs.google.com/forms/d/e/VALIDASI_DOSEN_CENDEKIASPEAK_UCIC/viewform",
  },
];

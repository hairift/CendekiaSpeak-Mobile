# Penelitian CendekiaSpeak

Gunakan lima formulir terpisah sesuai urutan di menu **Profil → Penelitian**. Salin butir dari buku kerja internal tim. Simpan kunci, naskah, respons, identitas peserta dan rekaman di ruang yang dibatasi aksesnya.

1. **Pre-test** memuat persetujuan, kode peserta, prodi, kebiasaan latihan, delapan soal listening dan instruksi speaking. Jika tidak setuju, akhiri tanpa merekam. Tim menjelaskan tujuan, cara menarik diri, penggunaan suara, siapa yang dapat mengakses data, dan tanggal penghapusan sebelum merekrut.
2. **Post-test** mengulang soal, audio, tugas dan kondisi tes awal untuk peserta yang sama. Gunakan A01–A08 dan urutan AA. Paket B tersedia untuk pilot atau pengganti satu rangkaian penuh dengan kode BB. Jangan tampilkan jawaban benar di antara sesi. Catat kemungkinan efek ingatan.
3. **Pengalaman pengguna** memakai skala 1–5 dari sangat tidak setuju sampai sangat setuju, dengan opsi tidak mencoba dan pertanyaan terbuka. Jangan hitung tidak mencoba sebagai angka nol. Instrumen ini rancangan tim dan perlu uji validitas.
4. **Uji fungsi** berisi sepuluh skenario. Catat perangkat, keberhasilan, bantuan dan kendala. Laporan bug hanya perlu diuji sampai draf.
5. **Validasi ahli** menilai isi, suara, kesetaraan, rubrik, dan kuesioner sebelum pengambilan data utama.

## Pelaksanaan

Transkripsi otomatis parsial rekaman 8 Desember sekitar menit 20–27 mengindikasikan soal sama, minimal 20 responden dan skala Likert. Konfirmasi kembali bagian yang kurang jelas dengan dosen. Usulan durasi 14 hari dan dosis 10 menit per hari berasal dari rancangan tim. Jangan menganggap jumlah minimum sebagai perhitungan daya statistik.

Pengawas memutar tiap MP3 dua kali dengan perangkat dan volume yang setara. Rekam tugas lisan terpisah dari latihan aplikasi. Dua penilai menggunakan empat aspek berskala 0–4. Pindahkan jumlah benar listening dan total speaking tiap penilai ke Rekap. Periksa duplikasi dan nilai kosong. Laporkan perubahan per keterampilan, sebaran skor, data hilang, latihan lain, dan kesepakatan penilai. Desain satu kelompok tidak cukup untuk menyimpulkan sebab akibat.

Setelah formulir diterbitkan, masukkan URL responden HTTPS ke [forms.json](../../aplikasi-mobile/src/data/forms.json), push ke cabang main lalu uji akses sebagai peserta. Aplikasi memeriksa tautan Google Forms ketika halaman Penelitian dibuka. Kuesioner lokal tetap bisa diisi tanpa internet. Gunakan hanya satu jalur pengisian per peserta agar data tidak terhitung dua kali. Saat URL kosong, aplikasi tidak mengirim data atau membuka tautan palsu.


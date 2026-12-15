# CendekiaSpeak 1.0 untuk Android

## Dasar pembelajaran

Materi asli untuk mahasiswa lintas prodi mengikuti [deskriptor CEFR](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors-search) secara informal. A1 melatih pengenalan detail dan perkenalan, A2 melatih pertukaran informasi rutin, B1 melatih kesimpulan, penjelasan dan pendapat. Tiap tingkat memiliki enam unit. Penyelesaian unit memerlukan pemutaran contoh, jawaban benar, rekaman dan pemutaran ulang jawaban. Aplikasi tidak mengeluarkan sertifikat tingkat CEFR atau menilai aksen secara otomatis.

Pemilihan 6 Minute English didukung studi kuasi-eksperimental [Rifai, Syafrizal dan Rima](https://doi.org/10.55583/jkip.v6i4.1693) pada siswa SMA. Hasil pada populasi tersebut tidak menjamin dampak di UCIC. Tim perlu mengukur hasil listening dan speaking secara terpisah. Lihat [rancangan instrumen](instrumen-gform/PANDUAN_GOOGLE_FORM.md).

## Media dan audio

- Katalog memuat 978 judul berbeda dari [indeks video VOA Learning English](https://learningenglish.voanews.com/sitemap_428_videos.xml.gz) serta 22 klip beratribusi di folder aset-media/klip. Sebanyak 353 episode merujuk [RSS BBC](https://podcasts.files.bbci.co.uk/p02pc9tn.rss). Katalog merupakan cuplikan statis. Hak dan ketersediaan media eksternal mengikuti penyedia. Berkas video VOA dan audio BBC tidak dibundel atau diunggah ulang.
- Teks Inggris dan Indonesia mengikuti posisi pemutar pada 22 klip. Sentuh baris untuk mengulang segmen. Teks VOA mengikuti tayangan sumber dan bisa tidak tersedia. Tidak ada transkrip rekaan untuk episode BBC.
- Kamus berisi 1.542 entri Inggris–Indonesia dan definisi 16.729 lema Inggris terpilih dari [WordNet](WordNet-LICENSE.txt). Sebagian lema beririsan. Definisi tambahan melalui [Free Dictionary API](https://dictionaryapi.dev/) mengirim kata yang dicari saat diminta.
- [Expo Speech](https://docs.expo.dev/versions/latest/sdk/speech/) memanfaatkan mesin yang terpasang. Tidak ada bobot model TTS tambahan di APK. [Android Voice](https://developer.android.com/reference/android/speech/tts/Voice) mendeskripsikan kualitas dan kebutuhan jaringan. Gender tidak tersedia secara seragam. Pilih berdasarkan contoh. Kualitas alami dan latensi perlu didengarkan di tiap perangkat.
- Sela memakai model GLB asli dan modul Three.js yang disertakan dalam aplikasi. Berkas model diambil dari CDN. Satu respons suara berasal dari jalur AI. Sediakan Android System WebView terbaru dengan WebGL dan dukungan kodek Opus. Tanpa dukungan tersebut gunakan latihan rekam lokal.

## Data dan batas privasi

Tidak ada backend yang harus dijalankan pengguna. Akun berada pada instalasi yang sama. Email adalah pengenal lokal tanpa verifikasi email. Akun lama perlu masuk kembali agar aplikasi mengganti pemeriksa kata sandi dan memberikan kode pemulihan. Simpan kode secara terpisah. Pemulihan memakai kode satu kali yang diganti setelah dipakai. Tidak ada pemulihan setelah kehilangan kode sekaligus kata sandi atau setelah menghapus data perangkat.

Pada Android, sesi dan rahasia acak yang menyertai pemeriksaan sandi menggunakan SecureStore. Profil, foto, data latihan dan daftar akun menggunakan AsyncStorage lokal. Penyimpanan profil tidak dienkripsi menyeluruh. Rekaman latihan lokal disimpan sementara dalam cache. Hapus cache perangkat bila diperlukan. Jangan memasukkan data sensitif. Saat mengaktifkan Sela, suara dan teks dikirim ke penyedia eksternal. Identitas integrasi lama dipakai bersama. Tinjau isolasi sesi, syarat penyedia, retensi, persetujuan peserta dan keamanan sebelum penggunaan luas. Jangan gunakan percakapan tersebut untuk mengumpulkan data identitas atau skor penelitian.

Progres menghitung satu aktivitas per unit atau URL per tanggal lokal. Media harus diputar setidaknya 10 detik atau separuh durasi bila lebih pendek. Unit kurikulum lama tidak dipetakan ke unit baru. Riwayat berbeda dari nilai tes.

## Pengembangan dan rilis

Dari aplikasi-mobile jalankan `npm ci`, `npm run typecheck`, `node check.cjs` lalu `npm run web` untuk pratinjau. Percakapan suara Sela memerlukan aplikasi Android. Untuk membuat proyek Android baru jalankan `npx expo prebuild --platform android`. Gunakan JDK 17 dan SDK 35. Sebelum rilis pastikan signingConfigs.release memakai keystore privat pemilik di luar Git. Proyek Android hasil prebuild tidak memuat kunci rilis. Jangan menjalankan prebuild --clean pada satu-satunya salinan proyek bertanda tangan.

Untuk menyesuaikan studio, bundel sela-ai-backend/static_3d/src/studioSela.mjs dengan esbuild 0.28.2, three 0.187.0 dan wawa-lipsync 0.0.2, format ESM minified. Simpan hasil sebagai studio3d.bundle.js dan string JSON di aplikasi-mobile/src/data/studio.json. Folder backend lama tidak dibutuhkan saat aplikasi digunakan.

Dari direktori android jalankan `gradlew.bat :app:assembleRelease`. Periksa `apksigner verify --verbose --print-certs` dan `aapt dump badging`. Gunakan [versionCode lebih tinggi](https://developer.android.com/studio/publish/versioning) untuk setiap rilis. Uji peningkatan dari versi terpasang tanpa menghapus data.

### Catatan Windows

Jika Ninja terus membangun ulang build.ninja pada jalur panjang, jalankan `node prepare-windows.cjs` di aplikasi-mobile setelah npm ci sebelum menjalankan Gradle. Skrip menonaktifkan regenerasi otomatis CMake pada dua dependensi lokal untuk build ini. Ulangi konfigurasi Gradle bila mengubah sumber native. Gunakan folder checkout singkat bila memungkinkan.

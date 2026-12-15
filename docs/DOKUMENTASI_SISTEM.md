# CendekiaSpeak 1.0 untuk Android

## Pembaruan 1.0 build 6

- Android memproses latihan menirukan kalimat dengan [Vosk small English US 0.15](https://alphacephei.com/vosk/models), audio mono 16 kHz dan model bebas kosakata target. Pada penggunaan pertama, aplikasi mengekstrak model bawaan ke penyimpanan internal. Ucapan diproses di memori selama maksimal 20 detik. Hasil parsial bisa berubah. Setelah jeda atau tombol Akhiri ucapan, aplikasi membandingkan hasil akhir dengan teks contoh. Kebisingan dan aksen dapat memengaruhi hasil. Tombol pengenal suara HP setelah kegagalan menggunakan layanan sistem yang bisa memerlukan internet.
- Vosk Android 0.3.47, model bahasa dan JNA 5.13.0 disertakan berdasarkan [Apache 2.0](Apache-2.0.txt). Lihat [pemberitahuan komponen](Speech-NOTICE.txt) dan [lisensi JNA](JNA-LICENSE.txt). Untuk build baru, jalankan `python prepare-speech.py` dari aplikasi-mobile **sesudah** Expo prebuild dan **sebelum** Gradle. Skrip memeriksa SHA-256 ketiga dependensi. Plugin withAndroid menambahkan paket native, konfigurasi Gradle dan file Java.
- Pemutar rekaman mengikuti status audio dan menampilkan progres. Suara contoh, kamus dan pratinjau dapat dihentikan. Saat berganti halaman, pemutaran berhenti. Sela menyaring pantulan pesan cepat dan pengulangan teks jawaban dalam satu giliran.
- Pemilih foto Android membuka galeri tanpa editor pangkas eksternal. Aplikasi memproses orientasi foto dan menyimpan salinan JPEG persegi 420 × 420 di profil setelah pengguna menyimpan perubahan.

## Pembaruan 1.0 build 5

- Ikon antarmuka menggunakan gambar PNG dari [Ionicons](Ionicons-LICENSE.txt) yang tertanam dalam aplikasi tanpa memuat font.
- 3.000 pasang kalimat dari [Tatoeba melalui ManyThings](https://www.manythings.org/anki/) dibagikan menurut [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/). Nomor kalimat dan kontributor tercantum di setiap latihan serta di [data sumber](../aplikasi-mobile/src/data/sentences.json). Kalimat disaring lalu diurutkan menurut panjang. Lima kelas ini belum melalui kalibrasi CEFR. Pilihan pengecoh dibuat otomatis dan terjemahan komunitas perlu ditinjau sebelum dijadikan soal ujian.
- [SpeechRecognizer Android](https://developer.android.com/reference/android/speech/SpeechRecognizer) memakai layanan yang tersedia pada perangkat. Aplikasi meminta hasil sementara dan akhir. Setelah normalisasi kata dan beberapa singkatan, skor = 100 × maks(0, 1 − jarak edit kata / jumlah kata contoh), dibulatkan. Skor dapat dipengaruhi mikrofon dan kesalahan pengenal. Gunakan rubrik manusia untuk penelitian speaking. [SpeechOcean762](https://www.openslr.org/101/) merupakan referensi evaluasi pelafalan, belum digunakan untuk melatih atau memvalidasi model aplikasi.
- Nama suara adalah alias ramah pengguna. Kelompok suara mengikuti petunjuk nama dan kode yang dikenal dari [dokumentasi RT-Voice](https://crosstales.com/media/data/assets/rtvoice/RTVoice-doc.pdf#page=43). Kelompok dapat keliru saat mesin berubah. Suara tak dikenal tetap tersedia di Lainnya.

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

## Pengujian build 6

- Emulator Android 12 API 31 x86_64, layar 320 × 640. Akun lokal yang dibuat pada build 5 masih masuk setelah pembaruan. Pengujian memakai akun sintetis. Pemilih Android berhasil mengambil PNG dari Downloads. Sesudah menyimpan dan membuka ulang aplikasi, foto masih tercatat di Edit profil.
- Setelah izin mikrofon diberikan dan saat izin sudah ada, pemeriksa mencapai tahap siap bicara. Menghentikan masukan hening menghasilkan petunjuk untuk mencoba ulang. Emulator menggunakan masukan tanpa suara. Belum ada validasi mikrofon HP fisik.
- Model Vosk yang sama dijalankan di komputer terhadap 16 berkas audio latihan, menghasilkan transkrip parsial dan akhir. Pengujian ini memeriksa adanya hasil dan tidak menentukan akurasi. Kesalahan pengenalan masih mungkin.
- Skenario web mencakup jeda, lanjut, akhir rekaman, pergantian suara dan simpan/hapus foto. Uji pesan ganda menggunakan simulasi peristiwa layanan, tanpa percakapan langsung. Jalankan `node check.cjs` untuk pemeriksaan otomatis lokal.

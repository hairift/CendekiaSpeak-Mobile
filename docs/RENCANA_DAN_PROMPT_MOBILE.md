# Rencana pengujian rilis 1.0

1. Jalankan npm run typecheck dan node check.cjs dari aplikasi-mobile. Pastikan URL unik, baris teks bertanda waktu, respons lokal Sela tidak muncul, dan kode pemulihan hanya dapat digunakan sekali.
2. Verifikasi tanda tangan APK terhadap rilis sebelumnya. Uji pembaruan di Android 7, 10, 13 dan 15 atau lebih baru dengan izin mikrofon ditolak serta diberikan. Pastikan pengguna lama bisa masuk kembali dan kata tersimpan tetap ada.
3. Di layar 320 dan 390 dp, uji gulir dengan pembesaran teks, akses TalkBack, tema gelap, kontras, navigasi kembali, rotasi kode pemulihan dan foto galeri.
4. Uji satu latihan sampai selesai, putar ulang klip pada baris yang dipilih, cek statistik setelah membuka ulang aplikasi. Putus jaringan saat memutar media dan saat sesi Sela. Pastikan mikrofon berhenti ketika aplikasi masuk latar.
5. Lakukan validasi ahli dan pilot instrumen. Setelah tim memublikasikan Google Forms, masukkan URL dan periksa dari akun peserta. Jangan mengunggah data responden ke GitHub.

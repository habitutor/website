# Buku Soal Salahku: rancangan singkat

Tanggal: 8 Des 2026. Usulan tambahan A di brief CMO (Fase 1, kalau sempat). Disetujui pengguna lewat prototipe.

## Tujuan
Soal yang dijawab salah terkumpul otomatis di satu tempat dan bisa dikerjakan ulang sampai benar, lengkap dengan pembahasan.

## Keputusan pengguna
- Khusus Premium (dan admin). Siswa gratis melihat jumlah soal salahnya dan ajakan upgrade.
- Tanda "sudah dikuasai" disimpan di perangkat (localStorage) dulu; dipindah ke akun setelah migrasi Tupai masuk.
- Pintu masuk: kartu di "Progres belajar" dashboard, dan tombol di halaman hasil try out. Tidak di navbar.

## Sumber dan aturan
- Try out: sesi berstatus selesai, soal pilihan ganda tunggal yang dijawab salah. Dihitung per soal dari sesi terbaru.
- Bank soal: latihan kelas (percobaan yang masih berjalan), Brain Gym (percobaan yang sudah dikirim), paket latihan (percobaan selesai). Per soal dipakai jawaban terbaru dari ketiganya; masuk daftar kalau jawaban itu salah.
- Soal yang dijawab kosong tidak dimasukkan. Maksimal 300 soal terbaru.
- Tanpa migrasi database.

## Dari builder
- Satu endpoint ringkasan (kunci soal, untuk kartu dashboard dan halaman siswa gratis) dan satu endpoint isi soal (khusus Premium).
- Mengulang soal dicek di perangkat; tidak mengubah riwayat jawaban asli.
- Kalau API belum diperbarui, kartu dashboard disembunyikan tanpa notifikasi error.

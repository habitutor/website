# Habit Harian — rancangan singkat

Tanggal: 3 Des 2026 · Brief Fase 1 poin 6 ("tekankan fitur habit")

## Kenapa
Brief CMO meminta streak, Brain Gym, dan program habit dikemas jadi satu "sistem habit" sebagai pembeda Habitutor, tampil di dashboard, onboarding, dan landing page. Yang ada di web baru streak (dengan 3 penyelamat streak) dan Brain Gym. Reading Habits dan Mabok Vocab hanya program di komunitas, bukan fitur aplikasi.

Tujuannya: siswa punya alasan membuka Habitutor setiap hari dan tahu persis apa yang dikerjakan hari itu.

## Pendekatan
- A. Kemas ulang tampilan saja: satu kartu streak dan Brain Gym, copy landing dan onboarding. Murah, tapi tidak memberi arahan harian.
- **B. A + checklist Habit Harian (dipilih).** Status dihitung dari data yang sudah ada, tanpa migrasi. Jadi fondasi untuk "misi harian" di Januari.
- C. Misi harian personal dari target PTN dan subtes terlemah, penyelamat streak didapat dari misi. Butuh tabel baru, dijadwalkan Fase 2.

## Yang dibuat
1. **Kartu Habit Harian** di dashboard, di atas "Progres belajar":
   - streak, penyelamat streak tersisa, dan 7 hari minggu ini (dari `GET /streak`)
   - checklist 3 habit, tiap baris bisa diklik ke tempatnya:
     - Brain Gym hari ini → `/dashboard/flashcard`
     - Belajar 1 materi → materi terakhir yang dibuka (`subtest.content.recent`), kalau belum ada ke `/classes`
     - Kerjakan latihan soal kelas → latihan materi yang sama
   - hitungan "x/3" dan pesan singkat saat semuanya selesai
2. **Endpoint `GET /habit/today`** (authed), batas hari Asia/Jakarta seperti streak:
   - Brain Gym: `user.last_completed_flashcard_at` hari ini
   - Materi: ada `user_progress` dengan video atau catatan selesai yang `updated_at`-nya hari ini
   - Latihan: ada `content_practice_answer` dengan `answered_at` hari ini
3. **Onboarding**: satu layar penjelasan cara kerja habit, setelah pertanyaan profil. Tidak menambah isian.
4. **Landing page**: bagian fitur menyebut sistem habit (streak, penyelamat streak, Brain Gym, Habit Harian). Reading Habits dan Mabok Vocab ditulis sebagai program di komunitas WA/Discord.

## Bukan bagian ini
- Misi personal, streak freeze yang didapat dari misi, liga, notifikasi (Fase 2)
- Fitur Reading Habits / Mabok Vocab di aplikasi
- Perubahan aturan streak

## Batasan
- Tanpa migrasi; deploy web dan API.
- Hari mengikuti Asia/Jakarta, sama dengan streak.
- "Materi" ikut terhitung kalau siswa membuka ulang materi yang sudah selesai hari ini; diterima, karena tetap aktivitas belajar.
- Kalau API belum berganti saat deploy, kartu disembunyikan, dashboard tetap jalan.

## Diputuskan oleh builder
- Posisi dan gaya kartu mengikuti komponen dashboard yang ada.
- Teks persis di kartu, onboarding, dan landing.

## Revisi 3 Des (disetujui pengguna)
- Kartu tidak menampilkan streak (sudah ada di ikon api header). Isinya hanya misi: progress bar dan 3 langkah.
- Kartu besar Brain Gym di "Progres belajar" dilebur ke langkah Brain Gym (menampilkan total skor). Kartu besarnya baru muncul kalau `/habit/today` gagal dimuat.
- Checklist mengarah ke materi dan latihan berikutnya yang belum selesai; kalau habis, ditawarkan untuk diulang.
- Data habit diambil ulang saat dashboard dibuka, bukan saat pindah tab.

## Revisi 4 Des (disetujui pengguna, menggantikan dua poin revisi 3 Des)
- Streak harian kembali sebagai pita ringkas di atas kartu habit (angka, penyelamat streak, titik mingguan), tanpa maskot.
- Brain Gym tetap punya kartu sendiri di "Progres belajar", seukuran kartu Materi, berisi total skor. Langkah Brain Gym di misi tidak menulis skor.
- Aturannya: Habit hari ini = apa yang dikerjakan hari ini; Progres belajar = capaian dan pintu fitur; Kelas terakhirmu = lanjut materi terakhir.

## Koreksi 5 Des
Anggapan bahwa Reading Habits dan Mabok Vocab berjalan di komunitas WA/Discord salah. Menurut CMO, keduanya ada di kelas LBI/LBE dan akan diberi fitur khusus (timer membaca, latihan kosakata) sebagai pekerjaan terpisah. Teks landing dikembalikan ke aslinya.

# Reading Habits dan Mabok Vocab: rancangan singkat

Tanggal: 5 Des 2026. Permintaan CMO: dua program di kelas LBI/LBing diberi fitur khusus, bukan teks biasa.

## Data sekarang
Reading Habits (5, LBI) dan Mabok Vocab (9, LBing) hanya catatan. Mabok Vocab menulis "waktu maksimal 50 menit (set timer mandiri)" dan punya daftar "Vocabulary Check" berisi `● kata :` tanpa arti, beberapa daftar per materi, total sekitar seribu kata.

## Pendekatan (disetujui: A)
Tanpa migrasi, tanpa halaman admin baru. B (tabel sendiri) lebih lama dan harus menunggu migrasi Tupai. C (arti otomatis dari AI saat dipakai) berbiaya dan tidak diperiksa.

- Tiap daftar kata di catatan berubah menjadi latihan kartu di tempatnya.
- Arti: yang ditulis di catatan (`● kata : arti`) diutamakan; kalau kosong dipakai kamus draf di web. Keputusan builder, karena menempel seribu arti ke materi terlalu berat.
- Kata tanpa arti tetap ditampilkan sebagai daftar.
- "Hafal" disimpan di perangkat (localStorage).
- Mabok Vocab: hitung mundur 50 menit. Reading Habits: stopwatch. Dikenali dari judul materi.
- Tahap ini kamus hanya mencakup sebagian materi untuk uji tampilan; sisanya setelah disetujui, dan semua arti diperiksa tim akademik sebelum deploy.

## Sistem habit (brief Fase 1 poin 6), disetujui 5 Des
- Dashboard: baris "Program habit lainnya" berisi tautan ke kelas LBI, LBing, dan HAB; Reading Habits dan Mabok Vocab bertanda Premium untuk siswa gratis.
- Onboarding: satu kalimat tentang ketiga program.
- Landing: satu blok "Sistem Habit Habitutor" memuat lima unsur, menggantikan kartu Streak, Reading Habits/Mabok Vocab, dan Brain Gym supaya tidak dobel.
- Deploy landing harus bersamaan dengan fitur timer dan kartu kosakata, karena teksnya menyebut keduanya.

## Revisi: satu sistem (disetujui 5 Des)
- Program habit menjadi misi ke-4, bergiliran per hari Jakarta: Reading Habits, Mabok Vocab, Anti Burnout (kelas LBI, LBing, HAB). Membuka program mana pun mencentangnya.
- Materi program tidak dihitung dan tidak disarankan sebagai "Belajar 1 materi".
- Siswa tanpa program yang bisa diakses tidak mendapat misi ke-4.
- Baris "Program habit lainnya" dihapus. Kartu Brain Gym di "Progres belajar" hanya muncul kalau API habit gagal; skornya tampil di misi Brain Gym.

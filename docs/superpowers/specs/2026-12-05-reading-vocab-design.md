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

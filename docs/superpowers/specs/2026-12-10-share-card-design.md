# Share card hasil Try Out dan streak

Usulan B brief Fase 1. Disetujui 10 Des 2026.

## Kenapa
Viral loop gratis yang nyambung ke program afiliasi: siswa memamerkan hasil try out atau streak di IG Story / WA Status, dan teman yang melihat bisa daftar dengan diskon lewat kode siswa itu.

## Yang dibangun
- Gambar 1080×1920 (rasio IG Story) digambar di perangkat siswa dengan canvas browser. Tanpa library baru dan tanpa beban server.
- **Gaya visual:** "Poster Ceria" (latar kuning bersinar, angka besar bergaris tebal, maskot), dipilih dari tiga mockup pada 11 Des 2026.
- **Kartu hasil Try Out:** skor total dan subtes terbaik ("Jago di Penalaran Umum: 720"). Tidak menampilkan semua subtes, supaya isinya selalu positif.
- **Kartu streak:** jumlah hari beruntun (belajar atau Brain Gym) dan titik hari minggu ini.
- Keduanya memuat ajakan, diskon dari aturan afiliasi, kode afiliasi siswa, dan `habitutor.id/r/KODE`. Nama siswa tidak ditampilkan.
- Angka tanpa koma ditulis besar; skor berkoma sedikit lebih kecil.
- Tombol "Bagikan" membuka pratinjau kartu dulu, lalu:
  - HP dengan Web Share API berkas: menu share bawaan (IG Story, WA, dll.).
  - Selain itu: gambar diunduh.
- Lokasi tombol: header halaman hasil try out, dialog streak, dan perayaan streak.

## Bukan cakupan
- Gambar buatan server / pratinjau tautan (OG image).
- Statistik berapa kali dibagikan.

## Keputusan pembuat
- Kalau kode afiliasi gagal dimuat, kartu tetap dibuat dengan `habitutor.id` tanpa kode.
- Domain di kartu selalu `habitutor.id`, bukan domain tempat halaman dibuka.

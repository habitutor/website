function pesan(persen: number) {
  if (persen === 100) return "Semua benar. Pertahankan.";
  if (persen >= 70) return "Sudah bagus. Cek pembahasan soal yang masih meleset.";
  return "Baca pembahasan soal yang salah, lalu coba ulangi.";
}

/** Skor akhir latihan, muncul setelah semua soal dijawab. */
export function RingkasanLatihan({ benar, total }: { benar: number; total: number }) {
  if (total === 0) return null;

  const persen = Math.round((benar / total) * 100);

  return (
    <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sr-md bg-sr-blue-50 p-4">
      <p className="text-3xl leading-none font-extrabold text-sr-ink tabular-nums">{persen}%</p>
      <div className="min-w-52 flex-1">
        <p className="text-sm font-bold text-sr-ink">
          Latihan selesai: {benar} dari {total} benar
        </p>
        <p className="text-sm text-sr-ink-2">{pesan(persen)}</p>
      </div>
    </div>
  );
}

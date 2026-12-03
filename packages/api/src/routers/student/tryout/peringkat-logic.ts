/** Di bawah jumlah ini persentil tidak bermakna ("masuk 34% teratas" dari 3 orang). */
export const MIN_PESERTA_PERSENTIL = 10;

/** adaJawaban: minimal satu soal dijawab. Percobaan yang dibuka lalu ditinggal tidak dianggap mengerjakan. */
export type SesiPeserta = { sesiId: string; userId: string; mulaiAt: Date; totalSkor: number; adaJawaban: boolean };

const lebihAwal = (a: SesiPeserta, b: SesiPeserta) =>
  a.mulaiAt.getTime() - b.mulaiAt.getTime() || a.sesiId.localeCompare(b.sesiId);

/**
 * Peringkat satu sesi di antara sesi yang SUDAH berakhir pada try out yang sama.
 *
 * - Percobaan tanpa satu pun jawaban diabaikan: tidak jadi peserta dan tidak dianggap percobaan pertama.
 * - Satu siswa dihitung sekali, memakai percobaan pertama yang dikerjakan: percobaan ulang sudah tahu soal.
 * - Skor sama mendapat posisi sama (1, 1, 3).
 * - Persentil hanya diberikan untuk setengah teratas, supaya angka kecil tidak membuat siswa minder.
 *
 * Mengembalikan null kalau sesi itu belum berakhir atau tidak ada jawabannya.
 */
export function hitungPeringkat(semuaSesiBerakhir: SesiPeserta[], sesiId: string) {
  const sesiBerakhir = semuaSesiBerakhir.filter((sesi) => sesi.adaJawaban);
  if (!sesiBerakhir.some((sesi) => sesi.sesiId === sesiId)) return null;

  const pertamaPerSiswa = new Map<string, SesiPeserta>();
  for (const sesi of sesiBerakhir) {
    const tersimpan = pertamaPerSiswa.get(sesi.userId);
    if (!tersimpan || lebihAwal(sesi, tersimpan) < 0) pertamaPerSiswa.set(sesi.userId, sesi);
  }

  const target = sesiBerakhir.find((sesi) => sesi.sesiId === sesiId)!;
  const acuan = pertamaPerSiswa.get(target.userId)!;
  const peserta = [...pertamaPerSiswa.values()];
  const posisi = peserta.filter((sesi) => sesi.totalSkor > acuan.totalSkor).length + 1;
  const jumlahPeserta = peserta.length;
  const diSetengahAtas = posisi <= jumlahPeserta / 2;

  return {
    posisi,
    jumlahPeserta,
    persenTeratas:
      jumlahPeserta >= MIN_PESERTA_PERSENTIL && diSetengahAtas
        ? Math.max(1, Math.ceil((posisi / jumlahPeserta) * 100))
        : null,
    dariPercobaanPertama: acuan.sesiId === sesiId,
    skorAcuan: acuan.totalSkor,
  };
}

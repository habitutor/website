const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

type TargetUtbk = { tanggal: string; perkiraan: boolean };

/**
 * Hari pertama UTBK-SNBT 2027. Belum ada jadwal resmi dari SNPMB (dicek 14 Desember 2026),
 * jadi ini perkiraan dari pola 2026 (21-30 April). Setelah snpmb.id mengumumkan tanggalnya,
 * ganti `tanggal` dan ubah `perkiraan` jadi false.
 */
export const TARGET_UTBK: TargetUtbk = { tanggal: "2027-04-21", perkiraan: true };

/** Awal hari pertama UTBK (jam 00.00 WIB) sebagai waktu absolut, untuk hitung mundur per detik. */
export function awalHariUtbk(target: TargetUtbk = TARGET_UTBK) {
  return `${target.tanggal}T00:00:00+07:00`;
}

export function tanggalUtbkTeks(target: TargetUtbk = TARGET_UTBK) {
  const [tahun, bulan, tanggal] = target.tanggal.split("-").map(Number);
  return `${tanggal} ${NAMA_BULAN[bulan - 1]} ${tahun}`;
}

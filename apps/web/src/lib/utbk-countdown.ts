const DAY_MS = 24 * 60 * 60 * 1000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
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

/** Hari kalender WIB menuju hari pertama UTBK. Null kalau tanggalnya sudah lewat. */
export function hitungMundurUtbk(sekarang: Date, target: TargetUtbk = TARGET_UTBK) {
  const [tahun, bulan, tanggal] = target.tanggal.split("-").map(Number);
  const hariTarget = Date.UTC(tahun, bulan - 1, tanggal) / DAY_MS;
  const hariIni = Math.floor((sekarang.getTime() + WIB_OFFSET_MS) / DAY_MS);
  const hari = hariTarget - hariIni;
  if (hari < 0) return null;
  return { hari, tanggalTeks: `${tanggal} ${NAMA_BULAN[bulan - 1]} ${tahun}`, perkiraan: target.perkiraan };
}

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

type TargetUtbk = { tanggal: string; terakhir: string; perkiraan: boolean };

/**
 * Hari pertama UTBK-SNBT 2027 (pelaksanaan 20-29 April), sesuai jadwal resmi di
 * https://snpmb.id/jadwal-penting, dicek 16 Desember 2026. Ganti tiap tahun.
 */
export const TARGET_UTBK: TargetUtbk = { tanggal: "2027-04-20", terakhir: "2027-04-29", perkiraan: false };

/** Awal hari pertama UTBK (jam 00.00 WIB) sebagai waktu absolut, untuk hitung mundur per detik. */
export function awalHariUtbk(target: TargetUtbk = TARGET_UTBK) {
  return `${target.tanggal}T00:00:00+07:00`;
}

export function tanggalUtbkTeks(target: TargetUtbk = TARGET_UTBK) {
  const [tahun, bulan, tanggal] = target.tanggal.split("-").map(Number);
  return `${tanggal} ${NAMA_BULAN[bulan - 1]} ${tahun}`;
}

export type TahapUtbk = "biasa" | "dekat" | "mingguTerakhir" | "besok" | "berlangsung" | "selesai";

const SEHARI = 86_400_000;

/** Tahap tampilan hitung mundur. Batasnya mengikuti angka hari yang dilihat siswa (dibulatkan ke bawah). */
export function tahapUtbk(sekarang: number, target: TargetUtbk = TARGET_UTBK): TahapUtbk {
  const mulai = new Date(awalHariUtbk(target)).getTime();
  const selesai = new Date(`${target.terakhir}T00:00:00+07:00`).getTime() + SEHARI;
  if (sekarang >= selesai) return "selesai";
  if (sekarang >= mulai) return "berlangsung";
  const hari = Math.floor((mulai - sekarang) / SEHARI);
  if (hari < 1) return "besok";
  if (hari <= 7) return "mingguTerakhir";
  return hari <= 30 ? "dekat" : "biasa";
}

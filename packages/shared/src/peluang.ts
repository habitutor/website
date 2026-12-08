const SKOR_MINIMUM = 200;
const SKOR_MAKSIMUM = 800;

export type PengaturanPeluang = {
  /** Label hanya tampil ke siswa kalau admin menyalakannya. */
  aktif: boolean;
  /** Aman kalau skor minimal passing grade ditambah angka ini. */
  selisihAman: number;
  /** Waspada kalau skor paling rendah passing grade dikurangi angka ini. Di bawahnya: berat. */
  selisihWaspada: number;
  /** Prodi dianggap sangat ketat kalau daya tampung dibagi peminat paling tinggi sekian persen. */
  persenSangatKetat: number;
  /** Kedua batas dinaikkan sekian poin untuk prodi sangat ketat. */
  tambahanSangatKetat: number;
  /** Jumlah try out UTBK minimal sebelum label ditampilkan. */
  minTryout: number;
};

export const PENGATURAN_PELUANG_BAWAAN: PengaturanPeluang = {
  aktif: false,
  selisihAman: 30,
  selisihWaspada: 30,
  persenSangatKetat: 5,
  tambahanSangatKetat: 20,
  minTryout: 2,
};

export type LabelPeluang = "aman" | "waspada" | "berat";

const BATAS = [
  ["selisihAman", "Selisih aman", 0, 300],
  ["selisihWaspada", "Selisih waspada", 0, 300],
  ["persenSangatKetat", "Batas keketatan (persen)", 0, 100],
  ["tambahanSangatKetat", "Tambahan prodi sangat ketat", 0, 200],
  // Maksimal 3 karena skor siswa dirata-rata dari paling banyak 3 try out terakhir.
  ["minTryout", "Jumlah try out minimal", 1, 3],
] as const;

/** Pesan kesalahan pertama, atau null kalau pengaturan sah. Dipakai form admin dan server. */
export function periksaPengaturan(pengaturan: PengaturanPeluang): string | null {
  for (const [kunci, nama, min, max] of BATAS) {
    const nilai = pengaturan[kunci];
    if (!Number.isInteger(nilai) || nilai < min || nilai > max) {
      return `${nama} harus bilangan bulat ${min} sampai ${max}`;
    }
  }
  return null;
}

/** Persentase kursi dibanding peminat, satu angka desimal. Makin kecil makin ketat. */
export function hitungKeketatan(dayaTampung?: number | null, peminat?: number | null): number | null {
  if (!dayaTampung || !peminat || dayaTampung < 0 || peminat < 0) return null;
  return Math.round((dayaTampung / peminat) * 1000) / 10;
}

const dalamSkala = (skor: number) => Math.min(Math.max(skor, SKOR_MINIMUM), SKOR_MAKSIMUM);

/**
 * Perkiraan peluang dari skor try out siswa. Mengembalikan null (tidak menampilkan label) kalau label
 * dimatikan, data prodi belum lengkap, atau try out belum cukup: lebih baik diam daripada menebak.
 */
export function nilaiPeluang({
  skor,
  jumlahTryout,
  passingGrade,
  dayaTampung,
  peminat,
  pengaturan,
}: {
  skor: number;
  jumlahTryout: number;
  passingGrade: number;
  dayaTampung?: number | null;
  peminat?: number | null;
  pengaturan: PengaturanPeluang;
}) {
  const keketatan = hitungKeketatan(dayaTampung, peminat);
  if (!pengaturan.aktif || keketatan === null || passingGrade <= 0 || jumlahTryout < pengaturan.minTryout) return null;

  const sangatKetat = keketatan <= pengaturan.persenSangatKetat;
  const tambahan = sangatKetat ? pengaturan.tambahanSangatKetat : 0;
  const skorAman = dalamSkala(passingGrade + pengaturan.selisihAman + tambahan);
  const skorWaspada = dalamSkala(passingGrade - pengaturan.selisihWaspada + tambahan);
  const label: LabelPeluang = skor >= skorAman ? "aman" : skor >= skorWaspada ? "waspada" : "berat";

  return { label, selisih: skor - passingGrade, keketatan, sangatKetat, skorAman, skorWaspada };
}

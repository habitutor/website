// Nama subtes try out diketik bebas oleh admin, sedangkan kelas punya kode baku (PU, PK, ...).
// Pencocokan sengaja ketat: hanya nama lengkap atau singkatan yang dikenal. Tautan yang salah kelas
// lebih merugikan daripada tidak ada tautan.
const ALIAS_PER_KODE: Record<string, readonly string[]> = {
  PU: ["penalaran umum", "kemampuan penalaran umum", "pu"],
  PPU: ["pengetahuan dan pemahaman umum", "ppu"],
  PBM: ["pemahaman bacaan dan menulis", "memahami bacaan dan menulis", "kemampuan memahami bacaan dan menulis", "pbm"],
  PK: ["pengetahuan kuantitatif", "pk"],
  LBI: ["literasi bahasa indonesia", "literasi dalam bahasa indonesia", "lbi"],
  LBING: ["literasi bahasa inggris", "literasi dalam bahasa inggris", "lbing", "lbe", "lbig"],
  PM: ["penalaran matematika", "pm"],
};

const KODE_PER_ALIAS = new Map(
  Object.entries(ALIAS_PER_KODE).flatMap(([kode, alias]) => alias.map((nama) => [nama, kode] as const)),
);

function rapikan(teks: string) {
  return teks
    .toLowerCase()
    .replaceAll("&", " dan ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Kode kelas (persis seperti di server) untuk nama subtes try out, atau null kalau tidak yakin. */
export function cocokkanKelas(namaSubtes: string, kelas: ReadonlyArray<{ shortName: string }>): string | null {
  const dalamKurung = namaSubtes.match(/\(([^)]+)\)\s*$/)?.[1];
  const kode =
    KODE_PER_ALIAS.get(rapikan(namaSubtes.replace(/\([^)]*\)\s*$/, ""))) ??
    (dalamKurung ? KODE_PER_ALIAS.get(rapikan(dalamKurung)) : undefined);
  if (!kode) return null;

  return kelas.find((item) => item.shortName.toUpperCase() === kode)?.shortName ?? null;
}

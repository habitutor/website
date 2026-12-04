export const MAX_PASSING_GRADE = 1000;
export const MAX_COUNT = 1_000_000;
export const MAX_IMPORT_ROWS = 3000;

export const IMPORT_HEADER = ["Universitas", "Program Studi", "Passing Grade", "Daya Tampung", "Peminat"] as const;

export type ImportRow = {
  universitas: string;
  nama: string;
  passedGrade: number;
  /** null berarti kolomnya dikosongkan, dan nilai lama dipertahankan. */
  dayaTampung: number | null;
  peminat: number | null;
};

export type ExistingUniversity = {
  id: number;
  namaUniv: string;
  programStudi: Array<{
    id: number;
    nama: string;
    passedGrade: number;
    dayaTampung?: number | null;
    peminat?: number | null;
  }>;
};

export type ParsedLine = { line: number; row: ImportRow } | { line: number; row: null; text: string; reason: string };

export type PlannedRow = ImportRow & {
  universityId: number | null;
  prodiId: number | null;
  status: "baru" | "berubah" | "sama";
  oldGrade: number | null;
};

export const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

const rowKey = (row: ImportRow) => `${normalizeName(row.universitas)}\u0000${normalizeName(row.nama)}`;

/** Angka bulat, boleh dengan titik ribuan ala Excel Indonesia ("2.500"). Kosong = null, selain itu undefined. */
export function parseCount(text: string) {
  if (!text) return null;
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(text)) return undefined;
  const value = Number(text.replaceAll(".", ""));
  return value <= MAX_COUNT ? value : undefined;
}

// Baris judul tidak punya angka di kolom passing grade; baris berangka selalu dianggap data.
const isHeader = ([first = "", second = "", third = ""]: string[]) =>
  /univ|ptn|kampus/i.test(first) && /prodi|program|jurusan/i.test(second) && !/\d/.test(third);

/** Membaca teks tempelan: Universitas, Program Studi, Passing Grade, lalu (opsional) Daya Tampung dan Peminat. */
export function parseImportText(text: string): ParsedLine[] {
  const parsed: ParsedLine[] = [];
  const seen = new Set<string>();

  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim()) return;
    // Hanya tab (hasil salin dari Excel) atau titik koma. Koma dan spasi sering jadi bagian nama.
    const columns = raw.split(raw.includes("\t") ? "\t" : ";").map((part) => part.trim());
    if (parsed.length === 0 && isHeader(columns)) return;

    const line = index + 1;
    const invalid = (reason: string) => parsed.push({ line, row: null, text: raw.trim(), reason });
    const [universitas = "", nama = "", grade = "", capacity = "", applicants = ""] = columns;

    if (columns.length < 3 || columns.length > 5) return invalid("Harus 3 sampai 5 kolom");
    if (cleanName(universitas).length < 2 || universitas.length > 120) return invalid("Nama universitas 2-120 huruf");
    if (!nama || nama.length > 160) return invalid("Nama program studi wajib diisi, maksimal 160 huruf");
    if (!/^\d+$/.test(grade) || Number(grade) > MAX_PASSING_GRADE) {
      return invalid(`Passing grade harus angka bulat 0 sampai ${MAX_PASSING_GRADE}`);
    }
    const dayaTampung = parseCount(capacity);
    const peminat = parseCount(applicants);
    if (dayaTampung === undefined) return invalid("Daya tampung harus angka bulat atau dikosongkan");
    if (peminat === undefined) return invalid("Peminat harus angka bulat atau dikosongkan");

    const row = {
      universitas: cleanName(universitas),
      nama: cleanName(nama),
      passedGrade: Number(grade),
      dayaTampung,
      peminat,
    };
    if (seen.has(rowKey(row))) return invalid("Prodi ini sudah ada di baris sebelumnya");
    seen.add(rowKey(row));
    parsed.push({ line, row });
  });

  return parsed;
}

/** Menentukan nasib tiap baris dibanding data yang sudah ada. Dipakai pratinjau di web dan penyimpanan di server. */
export function planImport(rows: ImportRow[], existing: ExistingUniversity[]) {
  const universities = new Map(existing.map((univ) => [normalizeName(univ.namaUniv), univ]));
  const newUniversities = new Map<string, string>();

  const planned = rows.map((row): PlannedRow => {
    const univ = universities.get(normalizeName(row.universitas));
    if (!univ) {
      const key = normalizeName(row.universitas);
      if (!newUniversities.has(key)) newUniversities.set(key, cleanName(row.universitas));
    }
    const prodi = univ?.programStudi.find((item) => normalizeName(item.nama) === normalizeName(row.nama));
    if (!prodi) return { ...row, universityId: univ?.id ?? null, prodiId: null, status: "baru", oldGrade: null };

    const changed =
      prodi.passedGrade !== row.passedGrade ||
      (row.dayaTampung !== null && row.dayaTampung !== (prodi.dayaTampung ?? null)) ||
      (row.peminat !== null && row.peminat !== (prodi.peminat ?? null));
    return {
      ...row,
      universityId: univ?.id ?? null,
      prodiId: prodi.id,
      status: changed ? "berubah" : "sama",
      oldGrade: prodi.passedGrade,
    };
  });

  return { rows: planned, newUniversities: [...newUniversities.values()] };
}

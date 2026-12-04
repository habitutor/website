import { parseCount } from "@habitutor/shared/passing-grade-import";

export const MAX_PASSING_GRADE = 1000;

type ExistingProdi = {
  id: number;
  nama: string;
  passedGrade: number;
  dayaTampung?: number | null;
  peminat?: number | null;
};

/** Hanya berisi kolom yang benar-benar diisi, supaya kolom kosong tidak menimpa data yang sudah ada. */
export type Tambahan = { dayaTampung?: number; peminat?: number };

export type PasteRow =
  | ({ status: "baru"; line: number; nama: string; passedGrade: number } & Tambahan)
  | ({ status: "sama"; line: number; nama: string; passedGrade: number } & Tambahan)
  | ({ status: "berubah"; line: number; nama: string; passedGrade: number; id: number; oldGrade: number } & Tambahan)
  | { status: "salah"; line: number; text: string; reason: string };

const normalizeName = (nama: string) => nama.trim().replace(/\s+/g, " ").toLowerCase();

// Hanya tab (hasil salin dari Excel) atau titik koma. Koma dan spasi sering jadi bagian nama prodi.
const splitColumns = (line: string) => line.split(line.includes("\t") ? "\t" : ";").map((part) => part.trim());

const isHeader = ([nama = "", grade = ""]: string[]) =>
  /nama|prodi|program|jurusan/i.test(nama) && /passing|grade|nilai|skor/i.test(grade) && !/\d/.test(grade);

/** Membaca teks tempelan dan menentukan nasib tiap baris dibanding prodi yang sudah ada di universitas itu. */
export function planPassingGradePaste(text: string, existing: ExistingProdi[]): PasteRow[] {
  const known = new Map(existing.map((prodi) => [normalizeName(prodi.nama), prodi]));
  const seen = new Set<string>();
  const rows: PasteRow[] = [];

  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim()) return;
    const columns = splitColumns(raw);
    if (rows.length === 0 && isHeader(columns)) return;

    const line = index + 1;
    const invalid = (reason: string) => rows.push({ status: "salah", line, text: raw.trim(), reason });
    const [nama = "", grade = "", kapasitas = "", pendaftar = ""] = columns;

    if (columns.length < 2 || columns.length > 4) {
      return invalid("Harus 2 sampai 4 kolom: nama prodi, passing grade, daya tampung, peminat");
    }
    if (!nama) return invalid("Nama prodi kosong");
    if (!/^\d+$/.test(grade) || Number(grade) > MAX_PASSING_GRADE) {
      return invalid(`Passing grade harus angka bulat 0 sampai ${MAX_PASSING_GRADE}`);
    }

    const dayaTampung = parseCount(kapasitas);
    const peminat = parseCount(pendaftar);
    if (dayaTampung === undefined) return invalid("Daya tampung harus angka bulat atau dikosongkan");
    if (peminat === undefined) return invalid("Peminat harus angka bulat atau dikosongkan");
    const tambahan: Tambahan = {
      ...(dayaTampung === null ? {} : { dayaTampung }),
      ...(peminat === null ? {} : { peminat }),
    };

    const key = normalizeName(nama);
    if (seen.has(key)) return invalid("Nama prodi ini sudah ada di baris sebelumnya");
    seen.add(key);

    const passedGrade = Number(grade);
    const match = known.get(key);
    if (!match) return rows.push({ status: "baru", line, nama, passedGrade, ...tambahan });
    const tetap =
      match.passedGrade === passedGrade &&
      (tambahan.dayaTampung === undefined || tambahan.dayaTampung === match.dayaTampung) &&
      (tambahan.peminat === undefined || tambahan.peminat === match.peminat);
    if (tetap) return rows.push({ status: "sama", line, nama, passedGrade, ...tambahan });
    rows.push({ status: "berubah", line, nama, passedGrade, id: match.id, oldGrade: match.passedGrade, ...tambahan });
  });

  return rows;
}

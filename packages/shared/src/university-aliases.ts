import { normalizeName } from "./passing-grade-import";

/** Singkatan kampus populer. Nama pertama dipakai kalau universitasnya belum ada di data. */
const UNIVERSITIES: Array<[abbreviation: string, ...names: string[]]> = [
  ["UI", "Universitas Indonesia"],
  ["ITB", "Institut Teknologi Bandung"],
  ["UGM", "Universitas Gadjah Mada"],
  ["IPB", "Institut Pertanian Bogor", "IPB University"],
  ["ITS", "Institut Teknologi Sepuluh Nopember"],
  ["UNPAD", "Universitas Padjadjaran"],
  ["UNAIR", "Universitas Airlangga"],
  ["UNDIP", "Universitas Diponegoro"],
  ["UNS", "Universitas Sebelas Maret"],
  ["UB", "Universitas Brawijaya"],
  ["UNY", "Universitas Negeri Yogyakarta"],
  ["UNJ", "Universitas Negeri Jakarta"],
  ["UPI", "Universitas Pendidikan Indonesia"],
  ["UNESA", "Universitas Negeri Surabaya"],
  ["UNNES", "Universitas Negeri Semarang"],
  ["UNHAS", "Universitas Hasanuddin"],
  ["USU", "Universitas Sumatera Utara"],
  ["UNAND", "Universitas Andalas"],
  ["UNSRI", "Universitas Sriwijaya"],
  ["UNUD", "Universitas Udayana"],
];

const GROUPS = UNIVERSITIES.map((names) => names.map(normalizeName));

/**
 * Nama yang sebaiknya dipakai untuk universitas ini, atau null kalau tidak ada saran. Mengikuti ejaan yang sudah
 * ada di data; kalau belum ada, singkatan diarahkan ke nama lengkap.
 */
export function suggestUniversityName(name: string, existing: Array<{ namaUniv: string }>) {
  const key = normalizeName(name);
  const index = GROUPS.findIndex((group) => group.includes(key));
  if (index < 0) return null;
  const match = existing.find((univ) => GROUPS[index]!.includes(normalizeName(univ.namaUniv)));
  if (match) return normalizeName(match.namaUniv) === key ? null : match.namaUniv;
  return key === GROUPS[index]![0] ? UNIVERSITIES[index]![1]! : null;
}

/** Ganti nama universitas di kolom pertama teks tempelan, tanpa menyentuh kolom lain. */
export function renameUniversity(text: string, from: string, to: string) {
  const key = normalizeName(from);
  return text
    .split("\n")
    .map((line) => {
      const separator = line.includes("\t") ? "\t" : ";";
      const [first = "", ...rest] = line.split(separator);
      return rest.length > 0 && normalizeName(first) === key ? [to, ...rest].join(separator) : line;
    })
    .join("\n");
}

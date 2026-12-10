export type WrongSource = "tryout" | "kelas" | "brainGym" | "paket";
type Stamped = { key: string; answeredAt: Date | string };
type Listed = Stamped & { source: WrongSource; subtest: string | null };

/**
 * Tanda "sudah dikuasai": kunci soal → waktu jawaban salah yang sudah dibereskan.
 * Kalau siswa salah lagi, waktu jawaban salahnya lebih baru sehingga soal kembali ke "Belum dikuasai".
 * Memakai waktu dari server, bukan jam perangkat, supaya tidak terpengaruh jam HP yang salah.
 */
export type Mastered = Map<string, number>;

export const answeredAtMs = (item: Stamped) => new Date(item.answeredAt).getTime();

export function isMastered(item: Stamped, mastered: Mastered) {
  const fixedAt = mastered.get(item.key);
  return fixedAt !== undefined && fixedAt >= answeredAtMs(item);
}

/** Buang tanda untuk soal yang sudah tidak ada di daftar atau yang salah lagi, supaya penyimpanan tidak menumpuk. */
export function pruneMastered(mastered: Mastered, items: Stamped[]): Mastered {
  return new Map(items.filter((item) => isMastered(item, mastered)).map((item) => [item.key, mastered.get(item.key)!]));
}

export const SOURCES: { value: WrongSource; label: string }[] = [
  { value: "tryout", label: "Try Out" },
  { value: "kelas", label: "Latihan Kelas" },
  { value: "brainGym", label: "Brain Gym" },
  { value: "paket", label: "Paket Latihan" },
];

export const MASTERED_KEY = "buku-soal-salah:dikuasai:v2";

export function filterItems<T extends Listed>(
  items: T[],
  options: { source: WrongSource | "all"; subtest: string; mastered: Mastered; tab: "todo" | "done" },
) {
  return items.filter(
    (item) =>
      isMastered(item, options.mastered) === (options.tab === "done") &&
      (options.source === "all" || item.source === options.source) &&
      (options.subtest === "all" || item.subtest === options.subtest),
  );
}

export function sourceCounts(items: Listed[], mastered: Mastered) {
  const open = items.filter((item) => !isMastered(item, mastered));
  const counts: Record<WrongSource | "all", number> = { all: open.length, tryout: 0, kelas: 0, brainGym: 0, paket: 0 };
  for (const item of open) counts[item.source]++;
  return counts;
}

export function subtestsOf(items: Listed[]) {
  return [...new Set(items.flatMap((item) => (item.subtest ? [item.subtest] : [])))].sort();
}

/** Tanda "sudah dikuasai" disimpan di perangkat sebagai objek { kunci: waktu }. Data rusak dianggap kosong. */
export function parseMastered(raw: string | null): Mastered {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return new Map();
    return new Map(Object.entries(value).filter((entry): entry is [string, number] => Number.isFinite(entry[1])));
  } catch {
    return new Map();
  }
}

export type Rich = { doc: unknown } | { text: string };
type Node = { text?: string; content?: Node[] };

const nodeText = (node: Node): string[] =>
  node.text !== undefined ? [node.text] : (node.content ?? []).map((child) => nodeText(child).join(""));

/** Teks satu baris untuk cuplikan soal di daftar. */
export function previewText(rich: Rich) {
  const raw = "text" in rich ? rich.text : nodeText(rich.doc as Node).join(" ");
  return raw.replace(/\s+/g, " ").trim();
}

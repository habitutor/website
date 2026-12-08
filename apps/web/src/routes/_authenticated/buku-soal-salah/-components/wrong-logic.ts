export type WrongSource = "tryout" | "kelas" | "brainGym" | "paket";
type Listed = { key: string; source: WrongSource; subtest: string | null };

export const SOURCES: { value: WrongSource; label: string }[] = [
  { value: "tryout", label: "Try Out" },
  { value: "kelas", label: "Latihan Kelas" },
  { value: "brainGym", label: "Brain Gym" },
  { value: "paket", label: "Paket Latihan" },
];

export const MASTERED_KEY = "buku-soal-salah:dikuasai";

export function filterItems<T extends Listed>(
  items: T[],
  options: { source: WrongSource | "all"; subtest: string; mastered: Set<string>; tab: "todo" | "done" },
) {
  return items.filter(
    (item) =>
      options.mastered.has(item.key) === (options.tab === "done") &&
      (options.source === "all" || item.source === options.source) &&
      (options.subtest === "all" || item.subtest === options.subtest),
  );
}

export function sourceCounts(items: Listed[], mastered: Set<string>) {
  const open = items.filter((item) => !mastered.has(item.key));
  const counts: Record<WrongSource | "all", number> = { all: open.length, tryout: 0, kelas: 0, brainGym: 0, paket: 0 };
  for (const item of open) counts[item.source]++;
  return counts;
}

export function subtestsOf(items: Listed[]) {
  return [...new Set(items.flatMap((item) => (item.subtest ? [item.subtest] : [])))].sort();
}

/** Tanda "sudah dikuasai" disimpan di perangkat. Data rusak dianggap kosong. */
export function parseMastered(raw: string | null) {
  try {
    const value = JSON.parse(raw ?? "[]");
    return new Set<string>(Array.isArray(value) ? value.filter((key) => typeof key === "string") : []);
  } catch {
    return new Set<string>();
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

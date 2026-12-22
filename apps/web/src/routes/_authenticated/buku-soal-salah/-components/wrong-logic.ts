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

/** Satu set latihan, kira-kira 5 menit. Setelah tiap set siswa bisa berhenti atau lanjut. */
export const SET_SIZE = 5;

export const TRIED_KEY = "buku-soal-salah:dicoba-hari-ini:v1";

/** Tanggal hari ini di Jakarta (YYYY-MM-DD), dasar catatan "sudah dicoba hari ini". */
export const jakartaDay = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

/** Soal yang hari ini sudah dicoba tapi masih salah. Catatan dari hari lain dianggap kosong. */
export function parseTried(raw: string | null, today: string): Set<string> {
  try {
    const value = JSON.parse(raw ?? "null") as { day?: unknown; keys?: unknown } | null;
    if (value?.day !== today || !Array.isArray(value.keys)) return new Set();
    return new Set(value.keys.filter((key): key is string => typeof key === "string"));
  } catch {
    return new Set();
  }
}

/**
 * Soal yang hari ini sudah dicoba dan masih salah dipindah ke belakang, supaya siswa yang berhenti lalu
 * mulai lagi tidak terus bertemu set sulit yang sama. Besoknya soal itu kembali ke urutan semula.
 */
export function practiceOrder(keys: string[], tried: ReadonlySet<string>) {
  return [...keys.filter((key) => !tried.has(key)), ...keys.filter((key) => tried.has(key))];
}

/** Tombol kartu Buku Soal Salahku di dashboard. `start` berarti langsung membuka latihan. */
export function dashboardAction({ open, locked }: { open: number; locked: boolean }) {
  if (locked) return { label: "Premium", start: false };
  if (open === 0) return { label: "Lihat", start: false };
  return { label: `Latihan ${Math.min(open, SET_SIZE)} soal`, start: true };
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

/** Subtes dengan soal belum dikuasai terbanyak. Baru disebut kalau minimal dua, supaya sarannya berarti. */
export function weakestSubtest(items: Listed[], mastered: Mastered) {
  const bySubtest = new Map<string, string[]>();
  for (const item of items) {
    if (!item.subtest || isMastered(item, mastered)) continue;
    bySubtest.set(item.subtest, [...(bySubtest.get(item.subtest) ?? []), item.key]);
  }
  const [top] = [...bySubtest].sort((a, b) => b[1].length - a[1].length);
  return top && top[1].length >= 2 ? { subtest: top[0], keys: top[1] } : null;
}

/** Soal biasa: pilihan diganti. Soal pilihan ganda kompleks: pilihan ditambah atau dibatalkan. */
export function togglePick(picked: string[], id: string, multiple: boolean) {
  if (!multiple) return [id];
  return picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id];
}

/** Benar hanya kalau yang dipilih persis sama dengan kunci, sama seperti penilaian try out. */
export function isCorrectPick(picked: string[], correct: string[]) {
  return correct.length > 0 && picked.length === correct.length && correct.every((id) => picked.includes(id));
}

/** Web bisa tayang lebih dulu daripada API, yang versi lamanya hanya mengirim satu id. */
export function answerIds(item: { correctId: string; chosenId: string; correctIds?: string[]; chosenIds?: string[] }) {
  return { correct: item.correctIds ?? [item.correctId], chosen: item.chosenIds ?? [item.chosenId] };
}

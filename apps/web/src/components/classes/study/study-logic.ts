export type VocabEntry = { term: string; meaning: string };
export type Segment =
  | { type: "content"; doc: { type: "doc"; content: DocNode[] } }
  | { type: "vocab"; entries: VocabEntry[]; doc: { type: "doc"; content: DocNode[] } };

type DocNode = { type?: string; text?: string; content?: DocNode[] };

const MIN_ENTRIES = 3;
const MAX_TERM_WORDS = 4;
const MAX_MEANING_LENGTH = 80;

const textOf = (node: DocNode): string => node.text ?? node.content?.map(textOf).join("") ?? "";

const BULLET = /^\s*●/;
const NUMBER = /^\s*\d+[.)]\s*/;
/** Baris bernomor baru dianggap kosakata kalau memakai pemisah, supaya soal atau langkah bernomor tidak ikut. */
const isEntryLine = (text: string) => BULLET.test(text) || (NUMBER.test(text) && /[:;]/.test(text));

/** Satu baris daftar kosakata: `kata : arti`, `kata ;` atau cuma `kata`. Kalimat panjang bukan kosakata. */
function parseEntry(line: string): VocabEntry | null {
  const body = line.replace(BULLET, "").replace(NUMBER, "").trim();
  const match = body.match(/^([^:;]+)(?:[:;](.*))?$/s);
  const term = match?.[1]?.trim() ?? "";
  const meaning = match?.[2]?.trim() ?? "";
  if (!term || term.split(/\s+/).length > MAX_TERM_WORDS || meaning.length > MAX_MEANING_LENGTH) return null;
  return { term, meaning };
}

function entriesOf(node: DocNode, underHeading: boolean): VocabEntry[] | null {
  if (node.type === "paragraph") {
    const text = textOf(node);
    if (!isEntryLine(text)) return null;
    const entry = parseEntry(text);
    return entry ? [entry] : null;
  }
  if (underHeading && (node.type === "bulletList" || node.type === "orderedList")) {
    const entries = (node.content ?? []).map((item) => parseEntry(textOf(item)));
    return entries.length && entries.every(Boolean) ? (entries as VocabEntry[]) : null;
  }
  return null;
}

/** Memecah catatan menjadi teks biasa dan daftar kosakata, sesuai urutan aslinya. */
export function splitVocab(content: unknown): Segment[] {
  const nodes = (content as DocNode | null)?.content;
  if (!Array.isArray(nodes)) return [];

  const segments: Segment[] = [];
  let text: DocNode[] = [];
  let run: DocNode[] = [];
  let entries: VocabEntry[] = [];
  let underHeading = false;

  const flushText = () => {
    if (text.length) segments.push({ type: "content", doc: { type: "doc", content: text } });
    text = [];
  };
  const closeRun = () => {
    if (entries.length >= MIN_ENTRIES) {
      flushText();
      segments.push({ type: "vocab", entries, doc: { type: "doc", content: run } });
    } else {
      text.push(...run);
    }
    run = [];
    entries = [];
  };

  for (const node of nodes) {
    const found = entriesOf(node, underHeading);
    if (found) {
      run.push(node);
      entries.push(...found);
      continue;
    }
    const line = textOf(node).trim();
    if (!line && run.length) {
      run.push(node);
      continue;
    }
    closeRun();
    if (line) underHeading = /vocabulary\s*check/i.test(line);
    text.push(node);
  }
  closeRun();
  flushText();
  return segments;
}

/** Kartu dibuat dari arti yang ditulis di catatan. Kata kembar cukup satu kartu. */
export function buildCards(entries: VocabEntry[]) {
  const cards: VocabEntry[] = [];
  const missing: string[] = [];
  const seen = new Set<string>();
  for (const { term, meaning } of entries) {
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (meaning) cards.push({ term, meaning });
    else missing.push(term);
  }
  return { cards, missing };
}

/** Kata di daftar kosakata yang belum diberi arti. Dipakai halaman admin sebelum menyimpan catatan. */
export function missingMeanings(content: unknown) {
  const terms = splitVocab(content).flatMap((segment) =>
    segment.type === "vocab" ? segment.entries.filter((entry) => !entry.meaning).map((entry) => entry.term) : [],
  );
  return [...new Set(terms)];
}

/** Kartu yang sudah hafal keluar dari antrean; yang belum pindah ke belakang. */
export function reviewQueue(queue: number[], known: boolean) {
  const [current, ...rest] = queue;
  if (current === undefined) return queue;
  return known ? rest : [...rest, current];
}

/** `limit` dalam detik; null berarti stopwatch. Dikenali dari judul materi. */
export function timerFor(title: string) {
  if (/mabok\s*vocab/i.test(title)) return { limit: 50 * 60 };
  if (/reading\s*habit/i.test(title)) return { limit: null };
  return null;
}

export function formatClock(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

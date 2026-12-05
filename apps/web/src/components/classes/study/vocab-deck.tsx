import { ArrowCounterClockwiseIcon, CheckIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { TiptapRenderer } from "@/components/tiptap/renderer";
import { GLOSSARY } from "./glossary";
import { buildCards, reviewQueue, type Segment } from "./study-logic";

type Props = { segment: Extract<Segment, { type: "vocab" }>; storageKey: string };

function loadKnown(key: string): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveKnown(key: string, terms: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(terms));
  } catch {
    // Penyimpanan penuh atau diblokir: latihan tetap jalan, hanya tidak diingat.
  }
}

/** Satu daftar kosakata sebagai latihan kartu. Dimuat belakangan karena membawa kamusnya. */
export default function VocabDeck({ segment, storageKey }: Props) {
  const { cards, missing } = buildCards(segment.entries, GLOSSARY);
  const [known, setKnown] = useState<string[] | null>(null);
  const [queue, setQueue] = useState<number[]>([]);
  const [flipped, setFlipped] = useState(false);

  // Dibaca setelah tampil di browser supaya hasil render server tetap sama.
  useEffect(() => {
    const stored = loadKnown(storageKey);
    setKnown(stored);
    setQueue(cards.flatMap((card, index) => (stored.includes(card.term) ? [] : [index])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  if (cards.length < 3) return <TiptapRenderer content={segment.doc} />;
  if (!known) return null;

  const card = cards[queue[0] ?? -1];
  const knownCount = cards.length - queue.length;

  const answer = (isKnown: boolean) => {
    if (isKnown && card) {
      const next = [...known, card.term];
      setKnown(next);
      saveKnown(storageKey, next);
    }
    setQueue(reviewQueue(queue, isKnown));
    setFlipped(false);
  };

  const restart = () => {
    saveKnown(storageKey, []);
    setKnown([]);
    setQueue(cards.map((_, index) => index));
    setFlipped(false);
  };

  return (
    <section aria-label="Latihan kosakata" className="space-y-3 rounded-sr-lg border border-sr-line bg-sr-blue-50 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-extrabold text-sr-ink">Latihan kosakata</h3>
        <p className="text-sm font-bold text-sr-muted tabular-nums">
          {knownCount} dari {cards.length} hafal
        </p>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-white">
        <div
          className="h-full rounded-full bg-sr-live transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${(knownCount / cards.length) * 100}%` }}
        />
      </div>

      {card ? (
        <>
          <button
            type="button"
            onClick={() => setFlipped(!flipped)}
            className="flex min-h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-b-[6px] border-sr-line-2 bg-white p-4 text-center outline-none focus-visible:ring-4 focus-visible:ring-sr-blue-200 active:translate-y-0.5 active:border-b-2"
          >
            <span className="text-2xl font-extrabold break-words text-sr-ink">{card.term}</span>
            <span
              aria-live="polite"
              className={flipped ? "text-lg font-semibold text-sr-blue-700" : "text-sm text-sr-muted"}
            >
              {flipped ? card.meaning : "Tebak artinya, lalu ketuk kartu"}
            </span>
          </button>
          {flipped && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => answer(false)}
                className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-b-4 border-sr-orange-700 bg-sr-orange-500 px-2 font-extrabold whitespace-nowrap text-white active:translate-y-0.5 active:border-b-2"
              >
                <ArrowCounterClockwiseIcon weight="bold" className="hidden size-4 sm:block" /> Belum hafal
              </button>
              <button
                type="button"
                onClick={() => answer(true)}
                className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-b-4 border-[#0f7a52] bg-sr-live font-extrabold text-white active:translate-y-0.5 active:border-b-2"
              >
                <CheckIcon weight="bold" className="size-4" /> Hafal
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl bg-white p-4 text-center">
          <p className="font-extrabold text-sr-ink">Semua {cards.length} kata di daftar ini sudah hafal.</p>
          <button type="button" onClick={restart} className="mt-2 cursor-pointer text-sm font-bold text-sr-blue-700">
            Ulang dari awal
          </button>
        </div>
      )}

      {missing.length > 0 && <p className="text-sm text-sr-muted">Belum ada artinya: {missing.join(", ")}</p>}
    </section>
  );
}

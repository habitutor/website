import { ArrowLeftIcon, CheckIcon, NotebookIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { orpc } from "@/utils/orpc";
import { RichContent } from "./rich-content";
import { SourceTag } from "./source-tag";

type Item = Awaited<ReturnType<(typeof orpc.wrongAnswers.list)["call"]>>[number];

const primary =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-b-4 px-4 py-2 font-extrabold text-white transition-[transform,border-width] outline-none focus-visible:ring-4 focus-visible:ring-sr-blue-200 active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:opacity-50";

/** Mengerjakan ulang soal satu per satu. Dicek di perangkat; riwayat jawaban asli tidak berubah. */
export function RetrySession({
  items,
  onMastered,
  onExit,
}: {
  items: Item[];
  onMastered: (key: string) => void;
  onExit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [right, setRight] = useState(0);
  const item = items[index];

  if (!item)
    return (
      <div className="space-y-4">
        <BackButton onClick={onExit} />
        <div className="rounded-sr-lg border border-sr-line bg-white p-6 text-center shadow-sr-1">
          <p className="text-lg font-extrabold text-sr-ink">Selesai!</p>
          <p className="mt-1 text-sr-muted">
            {right} dari {items.length} soal sekarang kamu jawab benar.
          </p>
        </div>
        <button type="button" onClick={onExit} className={cn(primary, "border-sr-blue-800 bg-sr-blue-500")}>
          Kembali ke daftar
        </button>
      </div>
    );

  const correct = checked && picked === item.correctId;
  const check = () => {
    if (!picked) return;
    setChecked(true);
    if (picked === item.correctId) {
      setRight(right + 1);
      onMastered(item.key);
    }
  };
  const next = () => {
    setIndex(index + 1);
    setPicked(null);
    setChecked(false);
  };

  return (
    <div className="space-y-4">
      <BackButton onClick={onExit} />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-sr-muted">
          <SourceTag source={item.source} />
          <span>{item.subtest ?? item.sourceName}</span>
          <span className="ml-auto tabular-nums">
            {index + 1} dari {items.length}
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-sr-line">
          <div
            className="h-full rounded-full bg-sr-live transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${((index + (checked ? 1 : 0)) / items.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="rounded-sr-lg border border-sr-line bg-white p-4 text-sr-ink shadow-sr-1 md:p-6">
        <RichContent key={item.key} value={item.question} image={item.image} alt="Gambar soal" />
      </div>

      <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
        {item.options.map((option) => {
          const isRight = checked && option.id === item.correctId;
          const isWrong = checked && option.id === picked && !isRight;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={picked === option.id}
              disabled={checked}
              onClick={() => setPicked(option.id)}
              className={cn(
                "flex w-full cursor-pointer items-start gap-3 rounded-2xl border-2 border-b-4 bg-white p-3 text-left text-sr-ink transition-colors outline-none focus-visible:ring-4 focus-visible:ring-sr-blue-200 disabled:cursor-default",
                !checked && picked === option.id ? "border-sr-blue-500 bg-sr-blue-50" : "border-sr-line",
                isRight && "border-sr-live bg-emerald-50",
                isWrong && "border-rose-400 bg-rose-50",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
                  isRight
                    ? "bg-sr-live text-white"
                    : isWrong
                      ? "bg-rose-500 text-white"
                      : "bg-sr-blue-50 text-sr-blue-700",
                )}
              >
                {isRight ? <CheckIcon weight="bold" /> : isWrong ? <XIcon weight="bold" /> : option.label}
              </span>
              <span className="min-w-0 flex-1 pt-0.5">
                <RichContent value={option.content} image={option.image} alt={`Gambar pilihan ${option.label}`} />
              </span>
            </button>
          );
        })}
      </div>

      {checked ? (
        <>
          <p
            aria-live="polite"
            className={cn(
              "rounded-2xl p-4 font-extrabold",
              correct ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
            )}
          >
            {correct
              ? 'Benar! Soal ini pindah ke "Sudah dikuasai".'
              : `Belum tepat. Jawaban yang benar: ${item.options.find((o) => o.id === item.correctId)?.label}. Soal tetap di daftar.`}
          </p>
          <div className="rounded-sr-md border border-sr-sun-200 bg-linear-to-br from-sr-cream to-sr-sun-100 p-4 text-sr-ink md:p-5">
            <p className="mb-2 flex items-center gap-2 font-extrabold text-sr-amber-700">
              <NotebookIcon weight="fill" className="size-5" /> Pembahasan
            </p>
            <RichContent value={item.discussion} image={item.discussionImage} alt="Gambar pembahasan" />
          </div>
          <button
            type="button"
            onClick={next}
            className={cn(primary, correct ? "border-[#0f7a52] bg-sr-live" : "border-sr-blue-800 bg-sr-blue-500")}
          >
            {index + 1 < items.length ? "Soal berikutnya" : "Selesai"}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={check}
          disabled={!picked}
          className={cn(primary, "border-sr-blue-800 bg-sr-blue-500")}
        >
          Cek jawaban
        </button>
      )}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex cursor-pointer items-center gap-1.5 font-extrabold text-sr-blue-700"
    >
      <ArrowLeftIcon weight="bold" /> Kembali ke daftar
    </button>
  );
}

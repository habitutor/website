import { ArrowLeftIcon, CheckIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { orpc } from "@/utils/orpc";
import { RichContent } from "./rich-content";
import { SourceTag } from "./source-tag";
import { answerIds, isCorrectPick, SET_SIZE, togglePick } from "./wrong-logic";

type Item = Awaited<ReturnType<(typeof orpc.wrongAnswers.list)["call"]>>[number];

// Tombol aksi sama dengan Brain Gym, supaya mengerjakan ulang terasa seperti latihan yang sudah dikenal siswa.
const actionButton =
  "mx-auto block w-full max-w-3xl cursor-pointer rounded-sr-md border-b-4 border-sr-amber bg-sr-sun-500 py-3.5 text-base font-extrabold tracking-wide text-sr-ink uppercase transition-[transform,border-width,opacity] outline-none focus-visible:ring-4 focus-visible:ring-sr-sun-200 active:translate-y-1 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-40";

/** Mengerjakan ulang soal per set. Dicek di perangkat; riwayat jawaban asli tidak berubah. */
export function RetrySession({
  items: allItems,
  onMastered,
  onMissed,
  onExit,
  exitLabel = "Kembali ke daftar",
}: {
  items: Item[];
  onMastered: (item: Item) => void;
  /** Soal yang dicoba lagi tapi masih salah, supaya tidak langsung muncul paling depan di set berikutnya. */
  onMissed: (item: Item) => void;
  onExit: () => void;
  exitLabel?: string;
}) {
  const [start, setStart] = useState(0);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [right, setRight] = useState(0);
  const items = allItems.slice(start, start + SET_SIZE);
  const left = allItems.length - start - items.length;
  const item = items[index];
  const answered = index + (checked ? 1 : 0);

  const nextSet = () => {
    setStart(start + SET_SIZE);
    setIndex(0);
    setRight(0);
    window.scrollTo({ top: 0 });
  };

  if (!item)
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <TopBar onExit={onExit} exitLabel={exitLabel} current={items.length} total={items.length} progress={1} />
        <div className="rounded-sr-xl border border-sr-line bg-white p-6 text-center shadow-sr-1 sm:p-8">
          <img src="/avatar/subtest/pu.webp" alt="" className="mx-auto h-28 w-auto" />
          <p className="mt-3 text-xl font-extrabold text-sr-ink">Selesai!</p>
          <p className="mt-1 text-sr-muted">
            {right} dari {items.length} soal sekarang kamu jawab benar.
          </p>
        </div>
        {left > 0 && (
          <button type="button" onClick={nextSet} className={actionButton}>
            Lanjut {Math.min(left, SET_SIZE)} soal lagi
          </button>
        )}
        <button
          type="button"
          onClick={onExit}
          className={
            left > 0
              ? "mx-auto min-h-11 cursor-pointer px-4 font-bold text-sr-blue-700 underline-offset-4 hover:underline"
              : actionButton
          }
        >
          {left > 0 ? "Selesai dulu" : exitLabel}
        </button>
      </div>
    );

  const multiple = Boolean(item.multiple);
  const correctIds = answerIds(item).correct;
  const correct = checked && isCorrectPick(picked, correctIds);
  const correctLabel = item.options
    .filter((option) => correctIds.includes(option.id))
    .map((option) => option.label)
    .join(", ");
  const check = () => {
    if (!picked.length) return;
    setChecked(true);
    if (isCorrectPick(picked, correctIds)) {
      setRight(right + 1);
      onMastered(item);
    } else onMissed(item);
  };
  const next = () => {
    setIndex(index + 1);
    setPicked([]);
    setChecked(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-28 md:pb-8">
      <TopBar
        onExit={onExit}
        exitLabel={exitLabel}
        current={index + 1}
        total={items.length}
        progress={answered / items.length}
      />

      <div className="rounded-sr-xl border border-sr-line bg-white p-4 shadow-sr-1 sm:p-6 md:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full bg-sr-blue-50 px-3 py-1 text-xs font-bold text-sr-blue-700">
            No. {index + 1}
          </span>
          <SourceTag source={item.source} />
          <span className="min-w-0 truncate text-xs font-bold text-sr-muted">{item.subtest ?? item.sourceName}</span>
          {multiple && (
            <span className="rounded-full bg-sr-orange-100 px-3 py-1 text-xs font-bold text-sr-orange-700">
              Pilih semua jawaban yang benar
            </span>
          )}
        </div>

        <div className="mb-6 text-base font-medium text-sr-ink sm:text-lg">
          <RichContent key={item.key} value={item.question} image={item.image} alt="Gambar soal" />
        </div>

        <div className="flex flex-col gap-2.5" role={multiple ? "group" : "radiogroup"} aria-label="Pilihan jawaban">
          {item.options.map((option) => {
            const isSelected = picked.includes(option.id);
            const isRight = checked && correctIds.includes(option.id);
            const isWrong = checked && isSelected && !isRight;
            return (
              <button
                key={option.id}
                type="button"
                role={multiple ? "checkbox" : "radio"}
                aria-checked={isSelected}
                disabled={checked}
                onClick={() => setPicked((current) => togglePick(current, option.id, multiple))}
                className={cn(
                  "flex items-start gap-3 rounded-sr-md border-2 p-3 text-left transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-sr-blue-200 sm:p-4",
                  isRight
                    ? "border-sr-live bg-[#edfcf4]"
                    : isWrong
                      ? "border-rose-400 bg-rose-50"
                      : isSelected
                        ? "border-sr-blue-500 bg-sr-blue-50 shadow-sr-1"
                        : "border-sr-line bg-white",
                  checked ? "cursor-default" : "cursor-pointer hover:border-sr-blue-200 hover:bg-sr-ivory",
                  checked && !isRight && !isWrong && "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center text-sm font-extrabold transition-colors",
                    multiple ? "rounded-sr-xs" : "rounded-full",
                    isRight
                      ? "bg-sr-live text-white"
                      : isWrong
                        ? "bg-rose-500 text-white"
                        : isSelected
                          ? "bg-sr-blue-500 text-white"
                          : "bg-sr-blue-50 text-sr-blue-700",
                  )}
                >
                  {isRight ? (
                    <CheckIcon weight="bold" className="size-4" />
                  ) : isWrong ? (
                    <XIcon weight="bold" className="size-4" />
                  ) : (
                    option.label
                  )}
                </span>
                <span className="min-w-0 flex-1 pt-1 leading-relaxed text-sr-ink-2">
                  <RichContent value={option.content} image={option.image} alt={`Gambar pilihan ${option.label}`} />
                </span>
              </button>
            );
          })}
        </div>

        {checked && (
          <>
            <p
              aria-live="polite"
              className={cn(
                "mt-4 flex items-center gap-2 rounded-sr-md px-4 py-3 text-sm font-bold",
                correct ? "bg-[#edfcf4] text-sr-live" : "bg-rose-50 text-rose-600",
              )}
            >
              {correct ? (
                <CheckIcon weight="bold" className="size-5 shrink-0" />
              ) : (
                <XIcon weight="bold" className="size-5 shrink-0" />
              )}
              {correct
                ? 'Mantap, jawabanmu benar! Soal ini pindah ke "Sudah dikuasai".'
                : `Jawabanmu belum tepat. Jawaban yang benar: ${correctLabel}.`}
            </p>
            <div className="mt-4 border-t border-sr-line pt-3 text-sm text-sr-ink-2">
              <p className="mb-1 font-bold text-sr-ink">Pembahasan</p>
              <RichContent value={item.discussion} image={item.discussionImage} alt="Gambar pembahasan" />
            </div>
          </>
        )}
      </div>

      {/* Di HP tombol menempel di bawah layar supaya mudah dijangkau jempol, sama seperti Brain Gym. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sr-line bg-white/95 p-3 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0">
        {checked ? (
          <button type="button" onClick={next} className={actionButton}>
            {index + 1 < items.length ? "Soal berikutnya" : "Selesai"}
          </button>
        ) : (
          <button type="button" onClick={check} disabled={!picked.length} className={actionButton}>
            Cek jawaban
          </button>
        )}
      </div>
    </div>
  );
}

function TopBar({
  onExit,
  exitLabel,
  current,
  total,
  progress,
}: {
  onExit: () => void;
  exitLabel: string;
  current: number;
  total: number;
  progress: number;
}) {
  return (
    <div className="sticky top-20 z-30 rounded-sr-xl border border-sr-line bg-white/95 p-3 shadow-sr-1 backdrop-blur sm:p-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onExit}
          aria-label={exitLabel}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-sr-sm bg-sr-blue-50 text-sr-blue-700 transition-colors outline-none hover:bg-sr-blue-100 focus-visible:ring-4 focus-visible:ring-sr-blue-200"
        >
          <ArrowLeftIcon weight="bold" className="size-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-sr-blue-600 sm:text-sm">Buku Soal Salahku</p>
          <p className="text-base font-extrabold text-sr-ink sm:text-lg">
            Soal {current}
            <span className="font-semibold text-sr-muted"> dari {total}</span>
          </p>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sr-line">
        <div
          className="h-full rounded-full bg-(image:--sr-grad-blue) transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}

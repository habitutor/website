import { ArrowRightIcon, BrainIcon, CheckIcon, type Icon, NotePencilIcon, PlayIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { type HabitItem, type HabitKey, habitItems } from "./habit-today-logic";
import { habitTodayOptions } from "./habit-today-query";
import { Accent, SectionCard } from "./section-card";

const STEP_STYLE: Record<HabitKey, { icon: Icon; node: string }> = {
  brainGym: { icon: BrainIcon, node: "border-sr-amber bg-sr-sun-500 text-sr-ink" },
  material: { icon: PlayIcon, node: "border-sr-blue-800 bg-sr-blue-500 text-white" },
  practice: { icon: NotePencilIcon, node: "border-sr-orange-700 bg-sr-orange-500 text-white" },
};

const TITLE = (
  <>
    Habit <Accent>hari ini</Accent>
  </>
);

export function HabitToday() {
  const habit = useQuery(habitTodayOptions());
  const score = useQuery(orpc.flashcard.score.queryOptions());

  if (habit.isPending)
    return (
      <SectionCard title={TITLE}>
        <Skeleton className="h-96 rounded-sr-lg sm:h-60" />
      </SectionCard>
    );
  if (!habit.data) return null;

  const items = habitItems(habit.data, score.data?.totalScore);
  const doneCount = items.filter((item) => item.done).length;
  const next = items.find((item) => !item.done);

  return (
    <SectionCard title={TITLE}>
      <div className="flex min-w-0 flex-col gap-5 rounded-sr-lg border border-sr-line bg-white p-4 shadow-sr-1 md:p-6">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-extrabold text-sr-ink md:text-lg">Misi harian</p>
            <p className="text-sm font-bold text-sr-muted tabular-nums">
              {doneCount} dari {items.length} selesai
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Misi harian selesai"
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={doneCount}
            className="h-4 overflow-hidden rounded-full bg-sr-line"
          >
            <div
              className="relative h-full rounded-full bg-sr-live transition-[width] duration-700 ease-sr-spring motion-reduce:transition-none"
              style={{ width: `${(doneCount / items.length) * 100}%` }}
            >
              <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/40" />
            </div>
          </div>
        </div>

        <ol className="flex flex-col sm:grid sm:grid-cols-3">
          {items.map((item, index) => (
            <Step key={item.key} item={item} current={item.key === next?.key} last={index === items.length - 1} />
          ))}
        </ol>

        {next ? (
          <Link
            to={next.to}
            className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-2xl border-b-4 border-sr-blue-800 bg-sr-blue-500 px-4 py-2 text-center font-extrabold text-white transition-[transform,border-width,filter] outline-none hover:brightness-110 focus-visible:ring-4 focus-visible:ring-sr-blue-200 active:translate-y-0.5 active:border-b-2"
          >
            Lanjut: {next.label}
            <ArrowRightIcon weight="bold" className="size-4 shrink-0" />
          </Link>
        ) : (
          <p className="mt-auto rounded-2xl border-2 border-sr-live/30 bg-sr-live/10 px-4 py-3 text-center font-extrabold text-sr-ink">
            Habit hari ini beres semua. Sampai ketemu besok!
          </p>
        )}
      </div>
    </SectionCard>
  );
}

function Step({ item, current, last }: { item: HabitItem; current: boolean; last: boolean }) {
  const style = STEP_STYLE[item.key];
  const Glyph = item.done ? CheckIcon : style.icon;

  return (
    <li className="relative min-w-0">
      {/* Jalur penghubung ke langkah berikutnya: ke bawah di HP, ke samping di layar lebar. */}
      {!last && (
        <span
          aria-hidden
          className={cn(
            "absolute top-18 bottom-0 left-9 w-1.5 -translate-x-1/2 rounded-full sm:top-8 sm:bottom-auto sm:left-1/2 sm:h-1.5 sm:w-full sm:translate-x-0",
            item.done ? "bg-sr-live" : "bg-sr-line",
          )}
        />
      )}
      <Link
        to={item.to}
        className="group relative flex items-center gap-4 rounded-2xl p-1 pb-5 outline-none focus-visible:ring-4 focus-visible:ring-sr-blue-200 sm:flex-col sm:gap-2 sm:pb-1 sm:text-center"
      >
        <span className="relative flex size-16 shrink-0 items-center justify-center">
          {current && (
            <span
              aria-hidden
              className="absolute -inset-1 rounded-full border-4 border-sr-blue-200 motion-safe:animate-pulse"
            />
          )}
          <span
            className={cn(
              "relative flex size-14 items-center justify-center rounded-full border-b-[6px] transition-[transform,border-width] group-hover:-translate-y-0.5 group-active:translate-y-0.5 group-active:border-b-2",
              item.done ? "border-[#0f7a52] bg-sr-live text-white" : style.node,
            )}
          >
            <Glyph weight={item.done ? "bold" : "fill"} className="size-7" />
          </span>
        </span>
        <span className="min-w-0 flex-1 sm:w-full sm:flex-none">
          <span className="block leading-snug font-extrabold text-sr-ink">{item.label}</span>
          <span className="line-clamp-2 text-sm leading-snug break-words text-sr-muted">{item.hint}</span>
          <span className="sr-only">{item.done ? "Sudah selesai" : "Belum selesai"}</span>
        </span>
      </Link>
    </li>
  );
}

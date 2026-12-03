import {
  ArrowRightIcon,
  BrainIcon,
  CheckIcon,
  type Icon,
  NotePencilIcon,
  PlayIcon,
  ShieldIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { StreakFlame } from "@/components/streak/streak-flame";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { type HabitItem, type HabitKey, habitItems, jakartaWeekdayIndex } from "./habit-today-logic";
import { Accent, SectionCard } from "./section-card";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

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
  // Web bisa tayang lebih dulu daripada API: kalau gagal, bagian ini disembunyikan tanpa notifikasi error.
  // staleTime 0 supaya centangnya langsung ikut berubah begitu siswa kembali dari materi atau latihan.
  const habit = useQuery(orpc.habit.today.queryOptions({ retry: false, staleTime: 0, meta: { silentError: true } }));
  const streak = useQuery(orpc.streak.get.queryOptions());

  if (habit.isPending)
    return (
      <SectionCard title={TITLE}>
        <Skeleton className="h-112 rounded-3xl lg:h-72" />
      </SectionCard>
    );
  if (!habit.data) return null;

  const items = habitItems(habit.data);
  const doneCount = items.filter((item) => item.done).length;
  const next = items.find((item) => !item.done);

  return (
    <SectionCard title={TITLE}>
      <div
        className={cn("grid grid-cols-1 gap-3 md:gap-4", streak.data && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}
      >
        {streak.data && <StreakPanel {...streak.data} allDone={!next} />}

        <div className="flex min-w-0 flex-col gap-5 rounded-3xl border-2 border-b-4 border-sr-line bg-white p-4 md:p-6">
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

function StreakPanel({
  streak,
  saves,
  maxSaves,
  completedToday,
  weekDays,
  allDone,
}: {
  streak: number;
  saves: number;
  maxSaves: number;
  completedToday: boolean;
  weekDays: boolean[];
  allDone: boolean;
}) {
  const todayIndex = jakartaWeekdayIndex(new Date());

  return (
    <div className="relative flex min-w-0 flex-col justify-between gap-5 overflow-hidden rounded-3xl border-b-4 border-sr-ink bg-linear-to-br from-sr-blue-700 to-sr-ink p-4 text-white md:p-6">
      {allDone ? (
        // Gambar rayaan terpotong di bawah dan kanan, jadi dibingkai lingkaran.
        <span className="pointer-events-none absolute top-3 right-3 size-24 overflow-hidden rounded-full bg-sr-blue-200 md:size-28">
          <img src="/avatar/tupai-cta-2.webp" alt="" className="absolute top-1 left-0 w-full" />
        </span>
      ) : (
        <img
          src="/avatar/class-avatar.webp"
          alt=""
          className="pointer-events-none absolute top-2 right-1 h-24 w-auto object-contain md:h-28"
        />
      )}
      <div className="relative flex items-center gap-3 pr-24 md:pr-28">
        <StreakFlame lit={completedToday} className="h-16 w-13 shrink-0" />
        <div className="min-w-0">
          <p className="text-5xl leading-none font-extrabold text-sr-sun-400 tabular-nums">{streak}</p>
          <p className="mt-1 text-sm leading-snug font-bold">hari streak belajar</p>
        </div>
      </div>

      <ol className="relative grid grid-cols-7 gap-1 rounded-2xl bg-white/10 p-2" aria-label="Streak minggu ini">
        {WEEKDAYS.map((day, index) => {
          const lit = weekDays[index] ?? false;
          const isToday = index === todayIndex;
          return (
            <li key={day} className="flex flex-col items-center gap-1">
              <span className={cn("text-xs font-bold", isToday ? "text-sr-sun-400" : "text-white/70")}>{day}</span>
              <span
                className={cn(
                  "flex aspect-square w-full max-w-8 items-center justify-center rounded-full",
                  lit ? "bg-sr-sun-500 text-sr-ink" : "bg-white/15",
                  isToday && "ring-2 ring-white",
                )}
              >
                {lit && <CheckIcon weight="bold" className="size-4" />}
                <span className="sr-only">{lit ? "aktif" : "belum"}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="relative flex items-center gap-2 text-sm font-semibold">
        <span aria-hidden className="flex shrink-0 gap-0.5">
          {Array.from({ length: maxSaves }, (_, index) => (
            <ShieldIcon
              key={index}
              weight="fill"
              className={cn("size-5", index < saves ? "text-sr-sun-400" : "text-white/25")}
            />
          ))}
        </span>
        <span>
          {saves} dari {maxSaves} penyelamat streak
        </span>
      </div>
    </div>
  );
}

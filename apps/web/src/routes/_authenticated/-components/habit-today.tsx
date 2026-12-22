import {
  ArrowRightIcon,
  BookOpenTextIcon,
  BrainIcon,
  CheckIcon,
  type Icon,
  NotePencilIcon,
  PlayIcon,
  ShieldIcon,
  StarIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { StreakFlame } from "@/components/streak/streak-flame";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import {
  bonusMessage,
  type HabitItem,
  type HabitKey,
  habitItems,
  jakartaWeekdayIndex,
  type WeeklyBonus,
} from "./habit-today-logic";
import { habitTodayOptions } from "./habit-today-query";
import { Accent, SectionCard } from "./section-card";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

const STEP_STYLE: Record<HabitKey, { icon: Icon; node: string }> = {
  brainGym: { icon: BrainIcon, node: "border-[#c98a00] bg-sr-sun-500 text-sr-ink" },
  material: { icon: PlayIcon, node: "border-sr-blue-800 bg-sr-blue-500 text-white" },
  practice: { icon: NotePencilIcon, node: "border-sr-orange-700 bg-sr-orange-500 text-white" },
  program: { icon: BookOpenTextIcon, node: "border-sr-ink bg-sr-blue-700 text-white" },
};

const TITLE = (
  <>
    Sistem habit <Accent>kamu</Accent>
  </>
);

export function HabitToday() {
  const habit = useQuery(habitTodayOptions());
  const score = useQuery(orpc.flashcard.score.queryOptions());
  const streak = useQuery(orpc.streak.get.queryOptions());

  if (habit.isPending)
    return (
      <SectionCard title={TITLE}>
        <Skeleton className="h-128 rounded-sr-lg sm:h-96" />
      </SectionCard>
    );
  if (!habit.data) return null;

  const items = habitItems(habit.data, score.data?.totalScore);
  const doneCount = items.filter((item) => item.done).length;
  const next = items.find((item) => !item.done);

  return (
    <SectionCard title={TITLE}>
      <div className="min-w-0 overflow-hidden rounded-sr-lg border border-sr-line bg-white shadow-sr-1">
        {streak.data && <StreakBand {...streak.data} bonus={habit.data.bonus} />}
        <div className="flex flex-col gap-5 p-4 md:p-6">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-extrabold text-sr-ink md:text-lg">Misi hari ini</p>
              <p className="text-sm font-bold text-sr-muted tabular-nums">
                {doneCount} dari {items.length} selesai
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Misi hari ini selesai"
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

          <ol className="flex flex-col sm:grid sm:auto-cols-fr sm:grid-flow-col">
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
              Misi hari ini selesai semua. Sampai ketemu besok!
            </p>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

function Step({ item, current, last }: { item: HabitItem; current: boolean; last: boolean }) {
  const style = STEP_STYLE[item.key];
  const Glyph = style.icon;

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
              style.node,
            )}
          >
            {item.key === "brainGym" ? (
              // Maskot Brain Gym supaya langkah ini tetap terasa sebagai fitur Brain Gym.
              // Dipotong di dalam lingkaran, supaya tepi bawahnya tetap terlihat timbul seperti langkah lain.
              <span className="flex size-full items-end justify-center overflow-hidden rounded-full">
                <img
                  src="/avatar/brain-gym-sm.webp"
                  alt=""
                  width={64}
                  height={64}
                  className="size-16 max-w-none translate-y-2"
                />
              </span>
            ) : (
              <Glyph weight="fill" className="size-7" />
            )}
          </span>
          {/* Langkah yang selesai tetap memakai warnanya sendiri, ditandai centang di pojok. */}
          {item.done && (
            <span
              aria-hidden
              className="absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border-2 border-white bg-sr-live text-white"
            >
              <CheckIcon weight="bold" className="size-3.5" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 sm:w-full sm:flex-none">
          <span className="block leading-snug font-extrabold text-sr-ink">{item.label}</span>
          <span className="line-clamp-2 text-sm leading-snug break-words text-sr-muted">{item.hint}</span>
          {item.focus && (
            <span className="mt-0.5 block text-sm leading-snug font-bold break-words text-sr-orange-700">
              Naikkan nilai Try Out {item.focus}
            </span>
          )}
          <span className="sr-only">{item.done ? "Sudah selesai" : "Belum selesai"}</span>
        </span>
      </Link>
    </li>
  );
}

function StreakBand({
  streak,
  saves,
  maxSaves,
  completedToday,
  weekDays,
  bonus,
}: {
  streak: number;
  saves: number;
  maxSaves: number;
  completedToday: boolean;
  weekDays: boolean[];
  bonus?: WeeklyBonus | null;
}) {
  const todayIndex = jakartaWeekdayIndex(new Date());

  return (
    <div className="flex flex-col gap-3 bg-linear-to-br from-sr-blue-700 to-sr-ink p-4 text-white md:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <div className="flex items-center justify-between gap-3 lg:justify-start lg:gap-6">
        <div className="flex items-center gap-2">
          <StreakFlame lit={completedToday} className="h-10 w-8 shrink-0" />
          <p className="font-bold">
            <span className="mr-1.5 text-3xl font-extrabold text-sr-sun-400 tabular-nums">{streak}</span>
            hari streak
          </p>
        </div>
        <div
          role="img"
          aria-label={`${saves} dari ${maxSaves} pelindung streak`}
          title={`${saves} dari ${maxSaves} pelindung streak`}
          className="flex shrink-0 gap-0.5"
        >
          {Array.from({ length: maxSaves }, (_, index) => (
            <ShieldIcon
              key={index}
              weight="fill"
              className={cn("size-5", index < saves ? "text-sr-sun-400" : "text-white/25")}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2.5 lg:w-96">
        <ol className="grid grid-cols-7 gap-1" aria-label="Streak minggu ini">
          {WEEKDAYS.map((day, index) => {
            // Hari dengan semua misi tuntas naik level dari centang menjadi bintang.
            const star = bonus?.weekDays?.[index] ?? false;
            const lit = star || (weekDays[index] ?? false);
            const isToday = index === todayIndex;
            return (
              <li key={day} className="flex flex-col items-center gap-1">
                <span className={cn("text-xs font-bold", isToday ? "text-sr-sun-400" : "text-white/75")}>{day}</span>
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full",
                    lit ? "bg-sr-sun-500 text-sr-ink" : "bg-white/15",
                    star && "shadow-[0_0_0_3px_rgb(255_214_95/0.35)]",
                    isToday && "ring-2 ring-white",
                  )}
                >
                  {star ? (
                    <StarIcon weight="fill" className="size-4" />
                  ) : (
                    lit && <CheckIcon weight="bold" className="size-4" />
                  )}
                  <span className="sr-only">{star ? "semua misi tuntas" : lit ? "aktif" : "belum"}</span>
                </span>
              </li>
            );
          })}
        </ol>
        {bonus && <WeeklyMissionLine bonus={bonus} />}
      </div>
    </div>
  );
}

/** Penjelas bintang di baris streak sekaligus progres menuju pelindung streak mingguan. */
function WeeklyMissionLine({ bonus }: { bonus: WeeklyBonus }) {
  const filled = Math.min(bonus.days, bonus.needed);

  return (
    <p className="flex items-start gap-1.5 text-xs leading-snug text-white/80">
      <StarIcon weight="fill" aria-hidden className="mt-px size-3.5 shrink-0 text-sr-sun-400" />
      <span>
        Semua misi tuntas{" "}
        <span className="font-extrabold text-white tabular-nums">
          {filled}/{bonus.needed} hari
        </span>{" "}
        · {bonusMessage(bonus, jakartaWeekdayIndex(new Date()))}
      </span>
    </p>
  );
}

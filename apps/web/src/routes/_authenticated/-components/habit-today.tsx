import { ArrowRightIcon, CheckIcon, ShieldIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { StreakFlame } from "@/components/streak/streak-flame";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { habitItems, jakartaWeekdayIndex } from "./habit-today-logic";
import { Accent, SectionCard } from "./section-card";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export function HabitToday() {
  // Web bisa tayang lebih dulu daripada API: kalau gagal, kartunya disembunyikan saja.
  const habit = useQuery(orpc.habit.today.queryOptions({ retry: false }));
  const streak = useQuery(orpc.streak.get.queryOptions());
  const recent = useQuery(orpc.subtest.content.recent.queryOptions());

  if (!habit.data) return null;

  const items = habitItems(habit.data, Array.isArray(recent.data) ? recent.data[0] : undefined);
  const doneCount = items.filter((item) => item.done).length;

  return (
    <SectionCard
      title={
        <>
          Habit <Accent>hari ini</Accent>
        </>
      }
      action={
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-sm font-extrabold tabular-nums",
            doneCount === items.length ? "bg-sr-sun-100 text-sr-orange-700" : "bg-sr-blue-50 text-sr-blue-700",
          )}
        >
          {doneCount}/{items.length} selesai
        </span>
      }
    >
      <div className="grid grid-cols-1 overflow-hidden rounded-sr-lg border border-sr-line bg-white shadow-sr-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {streak.data && (
          <div className="flex min-w-0 flex-col justify-center gap-4 border-b border-sr-line p-4 md:p-6 lg:border-r lg:border-b-0">
            <div className="flex items-center gap-3">
              <StreakFlame lit={streak.data.completedToday} className="h-14 w-12 shrink-0" />
              <div className="min-w-0">
                <p className="text-2xl font-extrabold tracking-tight text-sr-ink tabular-nums">
                  {streak.data.streak} hari
                </p>
                <p className="text-sm text-sr-muted">streak belajar kamu</p>
              </div>
            </div>
            <ol className="grid grid-cols-7 gap-1" aria-label="Streak minggu ini">
              {WEEKDAYS.map((day, index) => {
                const lit = streak.data.weekDays[index] ?? false;
                const isToday = index === jakartaWeekdayIndex(new Date());
                return (
                  <li key={day} className="flex flex-col items-center gap-1">
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full",
                        lit ? "bg-sr-orange-500 text-white" : "bg-neutral-100",
                        isToday && "ring-2 ring-sr-blue-700 ring-offset-2",
                      )}
                    >
                      {lit && <CheckIcon weight="bold" className="size-4" />}
                      <span className="sr-only">{lit ? "aktif" : "belum"}</span>
                    </span>
                    <span className={cn("text-xs", isToday ? "font-extrabold text-sr-ink" : "text-sr-muted")}>
                      {day}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="flex items-center gap-2 text-sm text-sr-muted">
              <ShieldIcon weight="fill" className="size-4 shrink-0 text-sr-blue-700" />
              Penyelamat streak tersisa {streak.data.saves} dari {streak.data.maxSaves}
            </p>
          </div>
        )}

        <div className={cn("flex min-w-0 flex-col justify-center p-2 md:p-3", !streak.data && "lg:col-span-2")}>
          <ul>
            {items.map((item) => (
              <li key={item.key}>
                <Link
                  to={item.to}
                  className="group flex min-h-16 items-center gap-3 rounded-sr-lg p-2 transition-colors hover:bg-sr-blue-50"
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                      item.done ? "border-sr-blue-700 bg-sr-blue-700 text-white" : "border-neutral-300",
                    )}
                  >
                    {item.done && <CheckIcon weight="bold" className="size-4" />}
                    <span className="sr-only">{item.done ? "Sudah" : "Belum"}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block font-bold", item.done ? "text-sr-muted line-through" : "text-sr-ink")}>
                      {item.label}
                    </span>
                    {item.hint && <span className="block truncate text-sm text-sr-muted">{item.hint}</span>}
                  </span>
                  <ArrowRightIcon
                    weight="bold"
                    className="size-4 shrink-0 text-sr-blue-700 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            ))}
          </ul>
          {doneCount === items.length && (
            <p className="px-2 pt-1 pb-2 text-sm font-semibold text-sr-orange-700">
              Habit hari ini beres semua. Sampai ketemu besok!
            </p>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

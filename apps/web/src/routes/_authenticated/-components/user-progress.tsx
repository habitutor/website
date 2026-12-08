import { ArrowRightIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRouteContext } from "@tanstack/react-router";
import { CountUp } from "@/routes/-home/motion-bits";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { useMastered } from "@/routes/_authenticated/buku-soal-salah/-components/use-mastered";
import { habitTodayOptions } from "./habit-today-query";
import { Accent, SectionCard } from "./section-card";

export const UserProgress = () => {
  // Brain Gym sudah ada di sistem habit; kartunya baru tampil kalau sistem habit tidak bisa dimuat.
  const habit = useQuery(habitTodayOptions());
  // Web bisa tayang lebih dulu daripada API: kalau gagal, kartu Buku Soal Salahku tidak ditampilkan.
  const wrong = useQuery(orpc.wrongAnswers.summary.queryOptions({ retry: false, meta: { silentError: true } }));
  const cards = (habit.isError ? 1 : 0) + 2 + (wrong.data ? 1 : 0);

  return (
    <SectionCard
      title={
        <>
          Progres belajar <Accent>kamu</Accent>
        </>
      }
    >
      <div
        className={cn(
          "grid grid-cols-2 gap-3 md:gap-4",
          cards === 3 && "lg:grid-cols-3",
          cards === 4 && "lg:grid-cols-4",
        )}
      >
        {habit.isError && <Flashcard />}
        <Material />
        {wrong.data && <WrongAnswers keys={wrong.data.keys} locked={wrong.data.locked} />}
        <Tryout wide={cards === 3} />
      </div>
    </SectionCard>
  );
};

const Material = () => {
  const { data, isPending } = useQuery(orpc.subtest.content.stats.queryOptions());

  return (
    <Link
      to="/classes"
      className="group relative flex min-h-48 sr-lift flex-col overflow-hidden rounded-sr-lg sr-card-blue p-4 md:p-5"
    >
      <p className="relative text-sm font-semibold text-white/95">Materi dipelajari</p>
      <p
        className={`relative mt-1 text-4xl font-extrabold text-sr-sun-400 md:text-5xl ${isPending ? "animate-pulse" : ""}`}
      >
        {isPending ? "–" : <CountUp to={data?.materialsCompleted ?? 0} />}
      </p>
      <span className="relative z-10 mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold text-white ring-1 ring-white/20 transition-colors group-hover:bg-white/25">
        <span className="sm:hidden">Belajar</span>
        <span className="hidden sm:inline">Lanjut belajar</span>
        <ArrowRightIcon weight="bold" className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
      <img
        src="/avatar/subtest/header.webp"
        alt=""
        className="pointer-events-none absolute right-1 bottom-0 h-20 w-auto origin-bottom object-contain transition-transform duration-500 ease-sr-spring motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-3 md:right-3 md:h-28"
      />
    </Link>
  );
};

const WrongAnswers = ({ keys, locked }: { keys: string[]; locked: boolean }) => {
  const { mastered } = useMastered();
  const open = keys.filter((key) => !mastered.has(key)).length;

  return (
    <Link
      to="/buku-soal-salah"
      className="group relative flex min-h-48 sr-lift flex-col overflow-hidden rounded-sr-lg bg-linear-to-br from-sr-orange-500 to-sr-orange-700 p-4 text-white shadow-sr-2 md:p-5"
    >
      <p className="relative text-sm font-semibold text-white/95">Buku Soal Salahku</p>
      <p className="relative mt-1 text-4xl font-extrabold md:text-5xl">
        <CountUp to={open} />
      </p>
      <p className="relative text-xs font-semibold text-white/90">soal belum dikuasai</p>
      <span className="relative z-10 mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-sm font-bold ring-1 ring-white/25 transition-colors group-hover:bg-white/30">
        {locked ? (
          <>
            <LockSimpleIcon weight="fill" className="size-4" /> Premium
          </>
        ) : (
          <>
            Ulangi <ArrowRightIcon weight="bold" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </span>
      <img
        src="/avatar/confused-avatar.webp"
        alt=""
        className="pointer-events-none absolute right-0 bottom-0 h-16 w-auto origin-bottom object-contain transition-transform duration-500 ease-sr-spring motion-safe:group-hover:scale-110 motion-safe:group-hover:rotate-3 sm:h-20 md:right-2 md:h-28"
      />
    </Link>
  );
};

const Tryout = ({ wide }: { wide: boolean }) => {
  return (
    <Link
      to="/tryout"
      className={cn(
        "group relative flex sr-lift flex-col overflow-hidden rounded-sr-lg bg-linear-to-br from-sr-ink to-sr-blue-800 p-4 text-white shadow-sr-3 md:p-5",
        wide ? "col-span-2 min-h-40 lg:col-span-1 lg:min-h-48" : "min-h-48",
      )}
    >
      <p className="relative text-sm font-semibold text-sr-sun-400">Try Out SNBT</p>
      <p className="relative mt-1 text-sm leading-tight font-extrabold [overflow-wrap:normal] sm:text-base md:text-xl">
        Uji kemampuanmu
      </p>
      <span className="relative z-10 mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-sr-sun-500 px-3 py-1.5 text-sm font-bold text-sr-ink shadow-sr-sun transition-colors group-hover:bg-sr-sun-400">
        Mulai <ArrowRightIcon weight="bold" className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
      <img
        src="/avatar/subtest/tka.webp"
        alt=""
        className="pointer-events-none absolute right-1 bottom-0 h-20 w-auto origin-bottom object-contain transition-transform duration-500 ease-sr-spring motion-safe:group-hover:scale-110 motion-safe:group-hover:rotate-2 md:right-3 md:h-28"
      />
    </Link>
  );
};

const Flashcard = () => {
  const { session } = useRouteContext({ from: "/_authenticated" });
  const { data: totalScoreData } = useQuery(orpc.flashcard.score.queryOptions());
  if (!session) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hasDoneToday = session.user.lastCompletedFlashcardAt?.getTime() >= today.getTime();
  const totalScore = totalScoreData?.totalScore ?? 0;

  return (
    <Link
      to={hasDoneToday ? "/dashboard/flashcard/result" : "/dashboard/flashcard"}
      className="group relative flex min-h-48 sr-lift flex-col overflow-hidden rounded-sr-lg sr-card-sun p-4 md:p-5"
    >
      <p className="relative text-sm font-semibold text-sr-ink-2">Brain Gym</p>
      <p className="relative mt-1 text-4xl font-extrabold md:text-5xl">
        <CountUp to={totalScore} />
      </p>
      <p className="relative text-xs font-semibold text-sr-ink-2">total skor</p>
      <span className="relative z-10 mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-sr-ink px-3 py-1.5 text-sm font-bold text-white">
        {hasDoneToday ? "Hasil" : "Latihan"}
        <ArrowRightIcon weight="bold" className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
      <img
        src="/avatar/brain-gym.webp"
        alt=""
        className="pointer-events-none absolute right-0 bottom-0 h-16 w-auto origin-bottom object-contain transition-transform duration-500 ease-sr-spring motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-3 sm:h-20 md:h-28"
      />
    </Link>
  );
};

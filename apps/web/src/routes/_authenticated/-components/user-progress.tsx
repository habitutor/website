import { ArrowRightIcon, LockSimpleIcon, PlayIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRouteContext } from "@tanstack/react-router";
import { CountUp } from "@/routes/-home/motion-bits";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { useMastered } from "@/routes/_authenticated/buku-soal-salah/-components/use-mastered";
import { dashboardAction, isMastered } from "@/routes/_authenticated/buku-soal-salah/-components/wrong-logic";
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
          "grid gap-3 sm:grid-cols-2 md:gap-4",
          cards === 3 && "lg:grid-cols-3",
          cards === 4 && "lg:grid-cols-4",
        )}
      >
        {habit.isError && <Flashcard />}
        <Material />
        {wrong.data && <WrongAnswers items={wrong.data.items} locked={wrong.data.locked} />}
        <Tryout wide={cards === 3} />
      </div>
    </SectionCard>
  );
};

/**
 * Satu kerangka untuk semua kartu progres, supaya ukuran dan posisi maskot seragam.
 * Di HP kartunya berbentuk baris (maskot kiri, tombol bulat kanan) agar teks tidak terpotong;
 * mulai layar sm kartunya kembali jadi ubin dengan maskot di pojok kanan bawah.
 * Dengan `shortcut`, kartu tetap menuju `to` dan tombolnya menjadi tautan kedua (tautan tidak boleh bersarang).
 */
const ProgressCard = ({
  to,
  shortcut,
  className,
  label,
  labelClassName = "text-white/95",
  value,
  action,
  actionIcon,
  actionClassName = "bg-white/15 text-white ring-1 ring-white/20 group-hover:bg-white/25",
  mascot,
  mascotSize = "size-14 min-[360px]:size-18 sm:h-24 md:h-28",
  tilt,
}: {
  to: "/classes" | "/buku-soal-salah" | "/tryout" | "/dashboard/flashcard" | "/dashboard/flashcard/result";
  /** Tombol dengan tujuan sendiri, menggantikan tombol bawaan. */
  shortcut?: ReactNode;
  className: string;
  label: string;
  labelClassName?: string;
  value: ReactNode;
  action: string;
  actionIcon: ReactNode;
  actionClassName?: string;
  mascot: string;
  /** Gambar dengan ruang kosong (mis. gelembung pikiran) perlu sedikit lebih besar agar tupainya setara. */
  mascotSize?: string;
  tilt: string;
}) => {
  const frame = cn(
    "group relative flex sr-lift items-center gap-3 overflow-hidden rounded-sr-lg py-2 pr-4 pl-2 sm:min-h-48 sm:flex-col sm:items-start sm:gap-0 sm:p-4 md:p-5",
    className,
  );
  const body = (
    <>
      <img
        src={mascot}
        alt=""
        className={cn(
          "pointer-events-none shrink-0 object-contain object-bottom transition-transform duration-500 ease-sr-spring motion-safe:group-hover:scale-110 sm:absolute sm:right-2 sm:bottom-0 sm:w-auto sm:origin-bottom",
          mascotSize,
          tilt,
        )}
      />
      <div className="pointer-events-none relative min-w-0 flex-1 sm:flex-none">
        <p className={cn("text-sm font-semibold [overflow-wrap:normal]", labelClassName)}>{label}</p>
        <div className="mt-0.5 sm:mt-1">{value}</div>
      </div>
    </>
  );

  if (shortcut)
    return (
      <div className={frame}>
        <Link
          to={to}
          aria-label={label}
          className="absolute inset-0 rounded-sr-lg outline-none focus-visible:ring-4 focus-visible:ring-white/60"
        />
        {body}
        {shortcut}
      </div>
    );

  return (
    <Link to={to} className={frame}>
      {body}
      <span
        className={cn(
          "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors sm:mt-auto sm:size-auto sm:gap-1 sm:px-3 sm:py-1.5",
          actionClassName,
        )}
      >
        <span className="hidden sm:inline">{action}</span>
        {actionIcon}
      </span>
    </Link>
  );
};

const arrow = <ArrowRightIcon weight="bold" className="size-4 transition-transform group-hover:translate-x-0.5" />;
const bigNumber = "text-3xl leading-none font-extrabold tabular-nums sm:text-4xl md:text-5xl";

const Material = () => {
  const { data, isPending } = useQuery(orpc.subtest.content.stats.queryOptions());

  return (
    <ProgressCard
      to="/classes"
      className="sr-card-blue"
      label="Materi dipelajari"
      value={
        <p className={cn(bigNumber, "text-sr-sun-400", isPending && "animate-pulse")}>
          {isPending ? "–" : <CountUp to={data?.materialsCompleted ?? 0} />}
        </p>
      }
      action="Lanjut belajar"
      actionIcon={arrow}
      mascot="/avatar/subtest/header.webp"
      tilt="motion-safe:group-hover:-rotate-3"
    />
  );
};

const WrongAnswers = ({ items, locked }: { items: { key: string; answeredAt: Date | string }[]; locked: boolean }) => {
  const { mastered } = useMastered();
  const open = items.filter((item) => !isMastered(item, mastered)).length;
  const { label, start } = dashboardAction({ open, locked });

  return (
    <ProgressCard
      to="/buku-soal-salah"
      shortcut={
        start ? (
          <Link
            to="/buku-soal-salah"
            search={{ latihan: true }}
            className="relative z-10 flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-extrabold text-sr-orange-700 shadow-sr-1 transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-white/60 active:scale-95 motion-reduce:transition-none sm:mt-auto"
          >
            <PlayIcon weight="fill" className="size-4" />
            {/* Di HP sempit judul kartu butuh ruang, jadi tombolnya cukup "5 soal". */}
            <span className="min-[380px]:hidden">{label.replace(/^Latihan /, "")}</span>
            <span className="hidden min-[380px]:inline">{label}</span>
          </Link>
        ) : undefined
      }
      className="bg-linear-to-br from-sr-orange-500 to-sr-orange-700 text-white shadow-sr-2"
      label="Buku Soal Salahku"
      value={
        <p className={bigNumber}>
          <CountUp to={open} /> <span className="text-base font-bold sm:text-lg">soal</span>
        </p>
      }
      action={label}
      actionIcon={locked ? <LockSimpleIcon weight="fill" className="size-4" /> : arrow}
      actionClassName="bg-white/20 text-white ring-1 ring-white/25 group-hover:bg-white/30"
      mascot="/avatar/subtest/pu.webp"
      mascotSize="-m-1 size-16 min-[360px]:size-20 sm:m-0 sm:right-0 sm:h-30 sm:translate-x-[7%] md:h-34"
      tilt="motion-safe:group-hover:rotate-3"
    />
  );
};

const Tryout = ({ wide }: { wide: boolean }) => (
  <ProgressCard
    to="/tryout"
    className={cn(
      "bg-linear-to-br from-sr-ink to-sr-blue-800 text-white shadow-sr-3",
      wide && "sm:col-span-2 sm:min-h-40 lg:col-span-1 lg:min-h-48",
    )}
    label="Try Out SNBT"
    labelClassName="text-sr-sun-400"
    value={
      <p className="text-base leading-tight font-extrabold [overflow-wrap:normal] min-[360px]:text-lg md:text-xl">
        Uji kemampuanmu
      </p>
    }
    action="Mulai"
    actionIcon={arrow}
    actionClassName="bg-sr-sun-500 text-sr-ink shadow-sr-sun group-hover:bg-sr-sun-400"
    mascot="/avatar/subtest/tka.webp"
    tilt="motion-safe:group-hover:rotate-2"
  />
);

const Flashcard = () => {
  const { session } = useRouteContext({ from: "/_authenticated" });
  const { data: totalScoreData } = useQuery(orpc.flashcard.score.queryOptions());
  if (!session) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hasDoneToday = session.user.lastCompletedFlashcardAt?.getTime() >= today.getTime();

  return (
    <ProgressCard
      to={hasDoneToday ? "/dashboard/flashcard/result" : "/dashboard/flashcard"}
      className="sr-card-sun"
      label="Brain Gym"
      labelClassName="text-sr-ink-2"
      value={
        <p className={bigNumber}>
          <CountUp to={totalScoreData?.totalScore ?? 0} /> <span className="text-base font-bold sm:text-lg">skor</span>
        </p>
      }
      action={hasDoneToday ? "Hasil" : "Latihan"}
      actionIcon={arrow}
      actionClassName="bg-sr-ink text-white"
      mascot="/avatar/brain-gym.webp"
      tilt="motion-safe:group-hover:-rotate-3"
    />
  );
};

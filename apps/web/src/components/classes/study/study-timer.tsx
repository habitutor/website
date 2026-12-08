import { PauseIcon, PlayIcon, TimerIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatClock } from "./study-logic";

/** Timer sesi belajar yang menempel di atas teks. Dihitung dari jam, jadi tetap akurat saat tab ditinggal. */
export function StudyTimer({ limit }: { limit: number | null }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [banked, setBanked] = useState(0);
  const [now, setNow] = useState(0);
  const [finished, setFinished] = useState(false);
  const running = startedAt !== null;
  const elapsed = banked + (running ? Math.max(0, now - startedAt) / 1000 : 0);
  const timeUp = limit !== null && elapsed >= limit;

  useEffect(() => {
    if (!running || timeUp) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running, timeUp]);

  const start = () => {
    const time = Date.now();
    setNow(time);
    setStartedAt(time);
    setFinished(false);
  };
  const pause = () => {
    setBanked(elapsed);
    setStartedAt(null);
  };
  const reset = () => {
    setBanked(0);
    setStartedAt(null);
    setFinished(false);
  };
  const finish = () => {
    pause();
    setFinished(true);
  };

  const message = timeUp
    ? "Waktu habis. Lanjut ke latihan kosakatanya."
    : finished
      ? `Kamu belajar ${Math.max(1, Math.round(banked / 60))} menit.`
      : limit === null
        ? "Nyalakan saat mulai membaca."
        : `Waktu maksimal ${limit / 60} menit.`;

  return (
    <div className="sticky top-20 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sr-lg border border-sr-line bg-white p-3 shadow-sr-2">
      <div className="flex items-center gap-2">
        <TimerIcon weight="duotone" className="size-7 text-sr-blue-600" />
        <p role="timer" className={cn("text-2xl font-extrabold tabular-nums", timeUp && "text-sr-orange-700")}>
          {formatClock(limit === null ? elapsed : Math.ceil(limit - elapsed))}
        </p>
      </div>
      <p aria-live="polite" className="order-last w-full text-sm text-sr-muted sm:order-none sm:w-auto sm:flex-1">
        {message}
      </p>
      <div className="ml-auto flex gap-2">
        {running && !timeUp ? (
          <Button type="button" size="sm" variant="outline" onClick={pause}>
            <PauseIcon weight="fill" /> Jeda
          </Button>
        ) : (
          !timeUp &&
          !finished && (
            <Button type="button" size="sm" onClick={start}>
              <PlayIcon weight="fill" /> {elapsed ? "Lanjut" : "Mulai"}
            </Button>
          )
        )}
        {elapsed > 0 && !finished && !timeUp && limit === null && (
          <Button type="button" size="sm" variant="darkBlue" onClick={finish}>
            Selesai
          </Button>
        )}
        {(finished || timeUp || (elapsed > 0 && !running)) && (
          <Button type="button" size="sm" variant="ghost" onClick={reset}>
            Ulang
          </Button>
        )}
      </div>
    </div>
  );
}

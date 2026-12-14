import { CalendarDotsIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { awalHariUtbk, TARGET_UTBK, tanggalUtbkTeks } from "@/lib/utbk-countdown";
import { Tile } from "@/routes/ptntour/-components/countdown-tiles";
import { useCountdownParts } from "@/routes/ptntour/-lib";

const KOSONG = { days: 0, hours: 0, minutes: 0, seconds: 0 };

/** Hitung mundur di hero dashboard, memakai ubin yang sama dengan Masterclass. Mulai jalan setelah mount karena jam server (SSR) beda dengan siswa. */
export function UtbkCountdown() {
  const [mounted, setMounted] = useState(false);
  const parts = useCountdownParts(awalHariUtbk());

  useEffect(() => {
    setMounted(true);
  }, []);

  // Tanggal sudah lewat: sembunyikan. Sebelum mount, ruangnya ditahan supaya halaman tidak bergeser.
  if (mounted && !parts) return null;

  return (
    <div
      className={`flex flex-col gap-2.5 rounded-sr-md bg-white/12 p-3 ring-1 ring-white/15 transition-opacity duration-500 md:px-4 md:py-3 ${parts ? "opacity-100" : "opacity-0"}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sr-sun-500 text-sr-ink shadow-sr-sun">
          <CalendarDotsIcon weight="fill" className="size-4" />
        </span>
        <p className="text-xs font-medium text-white/75 md:text-sm">
          Menuju UTBK{TARGET_UTBK.perkiraan ? ", perkiraan" : ""}{" "}
          <span className="font-extrabold text-white">{tanggalUtbkTeks()}</span>
        </p>
      </div>
      <div role="timer" aria-label="Hitung mundur menuju UTBK" className="flex w-full max-w-sm items-stretch gap-2">
        <Tile value={(parts ?? KOSONG).days} label="Hari" tone="dark" />
        <Tile value={(parts ?? KOSONG).hours} label="Jam" tone="dark" />
        <Tile value={(parts ?? KOSONG).minutes} label="Menit" tone="dark" />
        <Tile value={(parts ?? KOSONG).seconds} label="Detik" tone="dark" />
      </div>
    </div>
  );
}

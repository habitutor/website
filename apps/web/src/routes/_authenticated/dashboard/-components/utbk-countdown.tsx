import { CalendarDotsIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { awalHariUtbk, TARGET_UTBK, tanggalUtbkTeks } from "@/lib/utbk-countdown";
import { useCountdownParts } from "@/routes/ptntour/-lib";

const KOSONG = { days: 0, hours: 0, minutes: 0, seconds: 0 };

function Ubin({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-1 flex-col items-center rounded-sr-sm bg-white/15 py-1.5 text-white ring-1 ring-white/20 md:w-14 md:flex-none">
      <span className="relative h-6 overflow-hidden text-lg leading-6 font-black tabular-nums">
        <motion.span
          key={value}
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
          className="block"
        >
          {value.toString().padStart(2, "0")}
        </motion.span>
      </span>
      <span className="text-[9px] font-bold tracking-wider text-white/70 uppercase">{label}</span>
    </div>
  );
}

/** Hitung mundur di hero dashboard, gaya ubin seperti Masterclass tapi ringkas. Jalan setelah mount karena jam server (SSR) beda dengan siswa. */
export function UtbkCountdown() {
  const [mounted, setMounted] = useState(false);
  const parts = useCountdownParts(awalHariUtbk());

  useEffect(() => {
    setMounted(true);
  }, []);

  // Tanggal sudah lewat: sembunyikan. Sebelum mount, ruangnya ditahan supaya halaman tidak bergeser.
  if (mounted && !parts) return null;
  const tampil = parts ?? KOSONG;

  return (
    <div
      className={`flex flex-col gap-2 rounded-sr-md bg-white/12 p-3 ring-1 ring-white/15 transition-opacity duration-500 md:flex-row md:items-center md:gap-4 md:px-4 md:py-2.5 ${parts ? "opacity-100" : "opacity-0"}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sr-sun-500 text-sr-ink shadow-sr-sun">
          <CalendarDotsIcon weight="fill" className="size-4" />
        </span>
        <p className="text-xs leading-snug font-medium text-white/75">
          Menuju UTBK{TARGET_UTBK.perkiraan ? ", perkiraan" : ""}
          <span className="block font-extrabold text-white md:text-sm">{tanggalUtbkTeks()}</span>
        </p>
      </div>
      <div role="timer" aria-label="Hitung mundur menuju UTBK" className="flex items-stretch gap-1.5">
        <Ubin value={tampil.days} label="Hari" />
        <Ubin value={tampil.hours} label="Jam" />
        <Ubin value={tampil.minutes} label="Menit" />
        <Ubin value={tampil.seconds} label="Detik" />
      </div>
    </div>
  );
}

import { CalendarDotsIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { awalHariUtbk, TARGET_UTBK, type TahapUtbk, tahapUtbk, tanggalUtbkTeks } from "@/lib/utbk-countdown";
import { cn } from "@/lib/utils";
import { useCountdownParts } from "@/routes/ptntour/-lib";

const KOSONG = { days: 0, hours: 0, minutes: 0, seconds: 0 };

// Kuning, bukan merah: menjelang hari H siswa butuh disemangati, bukan ditakuti.
const PESAN: Partial<Record<TahapUtbk, string>> = {
  dekat: "Sebentar lagi, jaga ritmemu",
  mingguTerakhir: "Minggu terakhir, kamu sudah sejauh ini",
  besok: "Besok mulai, istirahat yang cukup ya",
};

function Ubin({ value, label, kuning, denyut }: { value: number; label: string; kuning?: boolean; denyut?: boolean }) {
  return (
    <div
      className={cn(
        "relative flex flex-1 flex-col items-center rounded-sr-sm py-1.5 ring-1 md:w-14 md:flex-none",
        kuning ? "bg-sr-sun-500 text-sr-ink ring-sr-sun-400" : "bg-white/15 text-white ring-white/20",
      )}
    >
      {denyut && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden rounded-sr-sm ring-2 ring-sr-sun-400 motion-safe:block motion-safe:animate-[sr-halo_2.4s_var(--ease-sr)_infinite]"
        />
      )}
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
      <span
        className={cn("text-[9px] font-bold tracking-wider uppercase", kuning ? "text-sr-ink/75" : "text-white/70")}
      >
        {label}
      </span>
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

  const tahap = mounted ? tahapUtbk(Date.now()) : "biasa";
  if (tahap === "selesai") return null;
  const berlangsung = tahap === "berlangsung";
  const semuaKuning = tahap === "mingguTerakhir" || tahap === "besok";
  // Sebelum mount, ruangnya ditahan supaya halaman tidak bergeser.
  const tampil = parts ?? KOSONG;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-sr-md bg-white/12 p-3 ring-1 ring-white/15 transition-opacity duration-500 md:flex-row md:items-center md:gap-4 md:px-4 md:py-2.5",
        parts || berlangsung ? "opacity-100" : "opacity-0",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sr-sun-500 text-sr-ink shadow-sr-sun">
          <CalendarDotsIcon weight="fill" className="size-4" />
        </span>
        <p className="text-xs leading-snug font-medium text-white/75 md:max-w-40">
          {berlangsung ? "UTBK sedang berlangsung" : (PESAN[tahap] ?? "Menuju UTBK")}
          {!berlangsung && TARGET_UTBK.perkiraan ? ", perkiraan" : ""}
          <span className="block font-extrabold text-white md:text-sm">
            {berlangsung ? "Semangat, kamu bisa!" : `${PESAN[tahap] ? "UTBK " : ""}${tanggalUtbkTeks()}`}
          </span>
        </p>
      </div>
      {!berlangsung && (
        <div role="timer" aria-label="Hitung mundur menuju UTBK" className="flex items-stretch gap-1.5">
          <Ubin value={tampil.days} label="Hari" kuning={tahap !== "biasa"} denyut={tahap === "mingguTerakhir"} />
          <Ubin value={tampil.hours} label="Jam" kuning={semuaKuning} />
          <Ubin value={tampil.minutes} label="Menit" kuning={semuaKuning} />
          <Ubin value={tampil.seconds} label="Detik" kuning={semuaKuning} />
        </div>
      )}
    </div>
  );
}

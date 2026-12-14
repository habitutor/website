import { CalendarDotsIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { hitungMundurUtbk } from "@/lib/utbk-countdown";

function judulHari(hari: number) {
  if (hari === 0) return "Hari ini UTBK dimulai";
  if (hari === 1) return "Besok UTBK dimulai";
  return `${hari} hari lagi`;
}

/** Kotak hitung mundur di hero dashboard. Dihitung setelah mount: zona waktu server (SSR) bisa beda dengan siswa. */
export function UtbkCountdown() {
  const [hasil, setHasil] = useState<ReturnType<typeof hitungMundurUtbk> | undefined>(undefined);

  useEffect(() => {
    setHasil(hitungMundurUtbk(new Date()));
  }, []);

  if (hasil === null) return null;

  return (
    <div
      className={`flex items-center gap-3 rounded-sr-md bg-white/12 p-3 ring-1 ring-white/15 transition-opacity duration-500 md:px-4 md:py-3 ${hasil ? "opacity-100" : "opacity-0"}`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sr-sun-500 text-sr-ink shadow-sr-sun">
        <CalendarDotsIcon weight="fill" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-white/75 md:text-sm">
          {hasil ? `Menuju UTBK${hasil.perkiraan ? ", perkiraan" : ""} ${hasil.tanggalTeks}` : "Menuju UTBK"}
        </p>
        <p className="text-sm leading-snug font-extrabold text-white md:text-base">
          {hasil ? judulHari(hasil.hari) : "Menghitung"}
        </p>
      </div>
    </div>
  );
}

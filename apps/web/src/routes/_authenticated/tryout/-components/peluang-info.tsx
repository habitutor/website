import { CheckCircleIcon, WarningCircleIcon, WarningIcon } from "@phosphor-icons/react";
import { hitungKeketatan, type LabelPeluang, nilaiPeluang, type PengaturanPeluang } from "@habitutor/shared/peluang";
import { cn } from "@/lib/utils";

type Prodi = {
  passedGrade: number;
  dayaTampung?: number | null;
  peminat?: number | null;
  sumber?: string | null;
  tahun?: number | null;
};

const TAMPILAN: Record<LabelPeluang, { nama: string; kelas: string; Ikon: typeof CheckCircleIcon }> = {
  aman: { nama: "Aman", kelas: "bg-[#edfcf4] text-sr-live", Ikon: CheckCircleIcon },
  waspada: { nama: "Waspada", kelas: "bg-sr-sun-100 text-sr-amber-700", Ikon: WarningCircleIcon },
  berat: { nama: "Berat", kelas: "bg-sr-orange-100 text-sr-orange-700", Ikon: WarningIcon },
};

const angka = (nilai: number) => nilai.toLocaleString("id-ID");

function Fakta({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="rounded-sr-md bg-sr-blue-50 px-3 py-2">
      <dt className="text-xs font-semibold text-sr-ink-2">{label}</dt>
      <dd className="font-extrabold text-sr-ink tabular-nums">{nilai}</dd>
    </div>
  );
}

/** Data pendukung target prodi: daya tampung, keketatan, label peluang (kalau diaktifkan admin), dan disclaimer. */
export function PeluangInfo({
  skor,
  prodi,
  pengaturan,
}: {
  skor: { score: number; count: number } | null;
  prodi: Prodi;
  pengaturan?: PengaturanPeluang;
}) {
  const keketatan = hitungKeketatan(prodi.dayaTampung, prodi.peminat);
  const hasil =
    skor && pengaturan
      ? nilaiPeluang({
          skor: skor.score,
          jumlahTryout: skor.count,
          passingGrade: prodi.passedGrade,
          dayaTampung: prodi.dayaTampung,
          peminat: prodi.peminat,
          pengaturan,
        })
      : null;
  const kurangTryout = pengaturan?.aktif && keketatan !== null && (skor?.count ?? 0) < pengaturan.minTryout;
  const asal = [prodi.sumber, prodi.tahun].filter(Boolean).join(", ");

  return (
    <div className="mt-3 space-y-3">
      {(prodi.dayaTampung || prodi.peminat) && (
        <dl className="grid grid-cols-3 gap-2">
          <Fakta label="Daya tampung" nilai={prodi.dayaTampung ? angka(prodi.dayaTampung) : "-"} />
          <Fakta label="Peminat" nilai={prodi.peminat ? angka(prodi.peminat) : "-"} />
          <Fakta label="Keketatan" nilai={keketatan === null ? "-" : `${angka(keketatan)}%`} />
        </dl>
      )}

      {hasil && (
        <div className={cn("flex gap-3 rounded-sr-md px-4 py-3", TAMPILAN[hasil.label].kelas)}>
          {(() => {
            const { Ikon } = TAMPILAN[hasil.label];
            return <Ikon aria-hidden weight="fill" className="mt-0.5 size-5 shrink-0" />;
          })()}
          <div className="min-w-0 text-sm">
            <p className="font-extrabold">Peluang: {TAMPILAN[hasil.label].nama}</p>
            <p className="text-sr-ink-2">
              Aman kalau skormu minimal {hasil.skorAman}, waspada mulai {hasil.skorWaspada}.
              {hasil.sangatKetat &&
                (pengaturan?.tambahanSangatKetat ?? 0) > 0 &&
                " Prodi ini sangat ketat, jadi batasnya dinaikkan."}
            </p>
          </div>
        </div>
      )}

      {kurangTryout && (
        <p className="text-sm text-sr-ink-2">
          Selesaikan minimal {pengaturan.minTryout} try out UTBK untuk melihat perkiraan peluangmu.
        </p>
      )}

      <p className="text-xs text-sr-muted">Estimasi, bukan angka resmi.{asal && ` Sumber: ${asal}.`}</p>
    </div>
  );
}

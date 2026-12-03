import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { formatTanggal } from "./progress-format";

const JUMLAH_AWAL = 10;

export type RiwayatItem = {
  id: string;
  tryoutId: string;
  judul: string;
  status: "berjalan" | "selesai" | "expired";
  totalSkor: number;
  mulaiAt: Date;
  selesaiAt: Date | null;
};

type Baris = RiwayatItem & { nomor: number | null };

const waktuOf = (row: RiwayatItem) => new Date(row.selesaiAt ?? row.mulaiAt).getTime();

/**
 * Yang sedang dikerjakan di atas (supaya mudah dilanjutkan), lalu yang sudah selesai dari yang terbaru.
 * Nomor diambil dari grafik, jadi "ke-7" di daftar sama dengan titik ke-7 di grafik.
 */
export function susunRiwayat(history: RiwayatItem[], nomorPerSesi: ReadonlyMap<string, number>): Baris[] {
  const baris = history.map((row) => ({ ...row, nomor: nomorPerSesi.get(row.id) ?? null }));
  const berjalan = baris.filter((row) => row.status === "berjalan").sort((a, b) => waktuOf(b) - waktuOf(a));
  const selesai = baris
    .filter((row) => row.status !== "berjalan")
    .sort((a, b) => (b.nomor ?? 0) - (a.nomor ?? 0) || waktuOf(b) - waktuOf(a));

  return [...berjalan, ...selesai];
}

function Label({ children, className }: { children: string; className: string }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", className)}>{children}</span>;
}

function BarisRiwayat({ row }: { row: Baris }) {
  const berjalan = row.status === "berjalan";

  return (
    <li className="flex items-center gap-3 py-3">
      <span className="w-6 shrink-0 text-sm text-sr-muted tabular-nums">{row.nomor ?? ""}</span>
      <div className="min-w-0 flex-1">
        {berjalan ? (
          <p className="font-semibold break-words text-sr-ink">{row.judul}</p>
        ) : (
          <Link
            to="/tryout/result/$sesiId"
            params={{ sesiId: row.id }}
            className="rounded-sm font-semibold break-words text-sr-blue-700 underline decoration-sr-blue-200 underline-offset-2 hover:decoration-sr-blue-600 focus-visible:ring-[3px] focus-visible:ring-sr-blue-500/40 focus-visible:outline-none"
          >
            {row.judul}
          </Link>
        )}
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sr-muted">
          <span>{formatTanggal(row.selesaiAt ?? row.mulaiAt)}</span>
          {berjalan && <Label className="bg-sr-sun-100 text-sr-amber-700">Sedang dikerjakan</Label>}
          {row.status === "expired" && <Label className="bg-sr-orange-100 text-sr-orange-700">Waktu habis</Label>}
        </p>
      </div>
      {berjalan ? (
        <Button variant="secondary" className="h-11 shrink-0 rounded-full px-4" asChild>
          <Link to="/tryout/$tryoutId" params={{ tryoutId: row.tryoutId }}>
            Lanjutkan
          </Link>
        </Button>
      ) : (
        <span className="shrink-0 text-lg font-extrabold text-sr-ink tabular-nums">{row.totalSkor}</span>
      )}
    </li>
  );
}

export function RiwayatView({ rows }: { rows: Baris[] }) {
  const [semua, setSemua] = useState(false);
  const daftarId = useId();
  const ditampilkan = semua ? rows : rows.slice(0, JUMLAH_AWAL);

  return (
    <section className="rounded-sr-xl border border-sr-line bg-white p-5 shadow-sr-1">
      <h2 className="text-lg font-extrabold text-sr-ink">Riwayat try out</h2>
      <p className="mt-1 text-sm text-sr-ink-2">Ketuk judul untuk melihat jawaban dan pembahasan.</p>
      <ul id={daftarId} className="mt-2 divide-y divide-sr-line">
        {ditampilkan.map((row) => (
          <BarisRiwayat key={row.id} row={row} />
        ))}
      </ul>
      {rows.length > JUMLAH_AWAL && (
        <Button
          variant="outline"
          className="mt-3 h-11 w-full rounded-full"
          onClick={() => setSemua((nilai) => !nilai)}
          aria-expanded={semua}
          aria-controls={daftarId}
        >
          {semua ? `Tampilkan ${JUMLAH_AWAL} terbaru` : `Tampilkan semua (${rows.length})`}
        </Button>
      )}
    </section>
  );
}

export function RiwayatList({ history }: { history: RiwayatItem[] }) {
  // Kunci query sama dengan grafik, jadi data diambil dari cache tanpa request tambahan.
  const { data } = useQuery(orpc.tryout.progress.queryOptions({}));
  const rows = useMemo(() => {
    const nomor = new Map(data?.riwayat.map((sesi, index) => [sesi.sesiId, index + 1] as const) ?? []);
    return susunRiwayat(history, nomor);
  }, [history, data]);

  return <RiwayatView rows={rows} />;
}

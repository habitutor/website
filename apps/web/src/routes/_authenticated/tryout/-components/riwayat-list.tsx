import { CaretRightIcon } from "@phosphor-icons/react";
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

type Baris = RiwayatItem & { nomor: number | null; kosong: boolean };

const waktuOf = (row: RiwayatItem) => new Date(row.selesaiAt ?? row.mulaiAt).getTime();

/**
 * Hanya try out yang sudah berakhir, dari yang terbaru. Yang sedang dikerjakan ada di tab Try Out.
 * Nomor diambil dari grafik, jadi "ke-7" di daftar sama dengan titik ke-7 di grafik.
 * Percobaan kosong (tanpa jawaban) tidak bernomor karena tidak masuk grafik.
 */
export function susunRiwayat(
  history: RiwayatItem[],
  nomorPerSesi: ReadonlyMap<string, number>,
  sesiKosong: ReadonlySet<string>,
): Baris[] {
  return history
    .filter((row) => row.status !== "berjalan")
    .map((row) => ({ ...row, nomor: nomorPerSesi.get(row.id) ?? null, kosong: sesiKosong.has(row.id) }))
    .sort((a, b) => waktuOf(b) - waktuOf(a));
}

function Label({ children, className }: { children: string; className: string }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap", className)}>{children}</span>
  );
}

function Tanggal({ row }: { row: Baris }) {
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sr-muted">
      <span>{formatTanggal(row.selesaiAt ?? row.mulaiAt)}</span>
      {row.kosong && <Label className="bg-sr-blue-50 text-sr-ink-2">Tidak ada jawaban</Label>}
      {!row.kosong && row.status === "expired" && (
        <Label className="bg-sr-orange-100 text-sr-orange-700">Waktu habis</Label>
      )}
    </p>
  );
}

const Nomor = ({ nomor }: { nomor: number | null }) => (
  <span className="w-6 shrink-0 text-sm text-sr-muted tabular-nums">{nomor ?? ""}</span>
);

/**
 * Sudah selesai: seluruh baris satu tautan, dengan panah di kanan seperti daftar di aplikasi HP.
 * Sasaran ketuknya selebar baris, bukan hanya teks judul.
 */
function BarisSelesai({ row }: { row: Baris }) {
  // Percobaan kosong tidak diberi skor: angka 200 di situ bukan hasil mengerjakan.
  const keterangan = row.kosong
    ? "tidak ada jawaban"
    : `skor ${row.totalSkor}${row.status === "expired" ? ", waktu habis" : ""}`;

  return (
    <li>
      <Link
        to="/tryout/result/$sesiId"
        params={{ sesiId: row.id }}
        aria-label={`Lihat hasil ${row.judul}, ${keterangan}`}
        className="group -mx-2 flex min-h-11 items-center gap-3 rounded-sr-md px-2 py-3 transition-colors hover:bg-sr-blue-50 focus-visible:ring-[3px] focus-visible:ring-sr-blue-500/40 focus-visible:outline-none active:bg-sr-blue-100"
      >
        <Nomor nomor={row.nomor} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words text-sr-ink group-hover:text-sr-blue-700">{row.judul}</p>
          <Tanggal row={row} />
        </div>
        {!row.kosong && (
          <span className="shrink-0 text-lg font-extrabold text-sr-ink tabular-nums">{row.totalSkor}</span>
        )}
        <CaretRightIcon
          aria-hidden
          weight="bold"
          className="size-4 shrink-0 text-sr-muted group-hover:text-sr-blue-600"
        />
      </Link>
    </li>
  );
}

export function RiwayatView({ rows }: { rows: Baris[] }) {
  const [semua, setSemua] = useState(false);
  const daftarId = useId();
  const ditampilkan = semua ? rows : rows.slice(0, JUMLAH_AWAL);

  if (rows.length === 0) return null;

  return (
    <section className="rounded-sr-xl border border-sr-line bg-white p-5 shadow-sr-1">
      <h2 className="text-lg font-extrabold text-sr-ink">Riwayat try out</h2>
      <p className="mt-1 text-sm text-sr-ink-2">Ketuk salah satu try out untuk melihat jawaban dan pembahasan.</p>
      <ul id={daftarId} className="mt-2 divide-y divide-sr-line">
        {ditampilkan.map((row) => (
          <BarisSelesai key={row.id} row={row} />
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
    return susunRiwayat(history, nomor, new Set(data?.kosong ?? []));
  }, [history, data]);

  return <RiwayatView rows={rows} />;
}

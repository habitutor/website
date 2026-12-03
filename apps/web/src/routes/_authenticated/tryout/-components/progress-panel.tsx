import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cocokkanKelas } from "@/lib/subtes-kelas";
import { cn } from "@/lib/utils";
import { type client, orpc } from "@/utils/orpc";

const ScoreLineChart = lazy(() => import("./score-line-chart"));

export type Progress = Awaited<ReturnType<typeof client.tryout.progress>>;

const SKOR_MINIMUM = 200;
const SKOR_MAKSIMUM = 800;

function lebarBatang(skor: number) {
  const persen = ((skor - SKOR_MINIMUM) / (SKOR_MAKSIMUM - SKOR_MINIMUM)) * 100;
  return `${Math.min(Math.max(persen, 3), 100)}%`;
}

function ringkasanSelisih(selisih: number | null) {
  if (selisih === null) return "Kerjakan satu lagi untuk melihat perubahan skormu.";
  if (selisih === 0) return "Sama dengan try out sebelumnya.";
  return `${selisih > 0 ? "Naik" : "Turun"} ${Math.abs(selisih)} poin dari try out sebelumnya.`;
}

type Kelas = ReadonlyArray<{ shortName: string }>;

function BarisSkor({ label, skor, sorot, kelas }: { label: string; skor: number; sorot?: boolean; kelas?: string }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-semibold text-sr-ink-2">{label}</span>
        <span className="font-extrabold text-sr-ink tabular-nums">{skor}</span>
      </div>
      <div aria-hidden className="mt-1 h-2.5 overflow-hidden rounded-full bg-sr-blue-50">
        <div
          className={cn("h-full rounded-full", sorot ? "bg-sr-blue-500" : "bg-sr-blue-200")}
          style={{ width: lebarBatang(skor) }}
        />
      </div>
      {kelas && (
        <Link
          to="/classes/$shortName"
          params={{ shortName: kelas.toLowerCase() }}
          aria-label={`Buka kelas ${label}`}
          className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-sr-blue-700 underline decoration-sr-blue-200 underline-offset-2 hover:decoration-sr-blue-600 focus-visible:ring-[3px] focus-visible:ring-sr-blue-500/40 focus-visible:outline-none"
        >
          Buka kelasnya
        </Link>
      )}
    </li>
  );
}

function Angka({ label, nilai }: { label: string; nilai: number }) {
  return (
    <div className="flex flex-col-reverse rounded-sr-md bg-sr-blue-50 px-3 py-2">
      <dt className="text-xs font-semibold text-sr-ink-2">{label}</dt>
      <dd className="text-2xl font-extrabold text-sr-ink tabular-nums">{nilai}</dd>
    </div>
  );
}

function Perkembangan({
  riwayat,
  ringkasan,
  selisihTerakhir,
}: {
  riwayat: Progress["riwayat"];
  ringkasan: NonNullable<Progress["ringkasan"]>;
  selisihTerakhir: number | null;
}) {
  const titik = riwayat.map((item, index) => ({
    nomor: index + 1,
    sesiId: item.sesiId,
    judul: item.judul,
    skor: item.totalSkor,
    waktu: item.waktu,
  }));

  return (
    <section className="rounded-sr-xl border border-sr-line bg-white p-5 shadow-sr-1">
      <h2 className="text-lg font-extrabold text-sr-ink">Perkembangan skor</h2>
      <p className="mt-1 text-sm text-sr-ink-2">{ringkasanSelisih(selisihTerakhir)}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        <Angka label="Terakhir" nilai={ringkasan.skorTerakhir} />
        <Angka label="Tertinggi" nilai={ringkasan.skorTertinggi} />
        <Angka label="Selesai" nilai={ringkasan.jumlah} />
      </dl>
      {/* Tinggi tetap: tempat grafik sudah disiapkan selama recharts dimuat, jadi halaman tidak bergeser. */}
      <figure
        className="mt-4 h-56 [&_.recharts-surface]:outline-none [&_.recharts-surface:focus-visible]:rounded-sr-sm [&_.recharts-surface:focus-visible]:ring-[3px] [&_.recharts-surface:focus-visible]:ring-sr-blue-500/40"
        aria-label={`Grafik skor dari try out ke-1 sampai ke-${titik.length}`}
      >
        <Suspense fallback={<Skeleton className="h-full w-full" />}>
          <ScoreLineChart titik={titik} />
        </Suspense>
      </figure>
      <p className="mt-1 text-center text-xs text-sr-muted">Urutan try out, dari yang paling lama ke terbaru</p>
    </section>
  );
}

export function ProgressView({ data, kelas = [] }: { data: Progress; kelas?: Kelas }) {
  const terakhir = data.riwayat.at(-1);

  if (!terakhir || !data.ringkasan) {
    return (
      <p className="rounded-sr-xl border border-sr-line bg-white p-5 text-sm text-sr-ink-2 shadow-sr-1">
        Selesaikan satu try out untuk melihat perkembangan skor dan subtes yang perlu dikejar.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <Perkembangan riwayat={data.riwayat} ringkasan={data.ringkasan} selisihTerakhir={data.selisihTerakhir} />

      <section className="flex flex-col rounded-sr-xl border border-sr-line bg-white p-5 shadow-sr-1">
        <h2 className="text-lg font-extrabold text-sr-ink">Subtes yang perlu dikejar</h2>
        <p className="mt-1 text-sm text-sr-ink-2">Dari {terakhir.judul}, skor terendah lebih dulu.</p>
        {data.subtesTerlemah.length === 0 ? (
          <p className="mt-4 text-sm font-semibold text-sr-ink">Semua subtes bernilai penuh. Pertahankan.</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {data.subtesTerlemah.map((item, index) => (
              <BarisSkor
                key={item.subtesId}
                label={item.namaSubtes}
                skor={item.skor}
                sorot={index === 0}
                kelas={cocokkanKelas(item.namaSubtes, kelas) ?? undefined}
              />
            ))}
          </ol>
        )}
        <div className="mt-auto pt-5">
          <Button className="h-11 w-fit rounded-full" asChild>
            <Link to="/tryout/result/$sesiId" params={{ sesiId: terakhir.sesiId }}>
              Cek jawaban per subtes
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

export function ProgressPanel() {
  const { data, isPending, isError, isFetching, refetch } = useQuery(orpc.tryout.progress.queryOptions({}));
  // Sama dengan halaman Kelas, jadi sering sudah ada di cache. Kalau gagal, tautan kelas saja yang tidak muncul.
  const daftarKelas = useQuery(orpc.subtest.list.queryOptions({ input: {} }));

  if (isPending) return <Skeleton className="h-56 w-full rounded-sr-xl" />;

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-sr-xl border border-sr-line bg-white p-5 shadow-sr-1"
      >
        <p className="text-sm text-sr-ink-2">Analisis try out gagal dimuat. Daftar hasilmu tetap ada di bawah.</p>
        <Button variant="secondary" className="h-11 rounded-full" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? "Memuat..." : "Muat ulang analisis"}
        </Button>
      </div>
    );
  }

  return <ProgressView data={data} kelas={daftarKelas.data?.data ?? []} />;
}

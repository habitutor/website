import { TargetIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { compareWithTarget, matchProfileTarget, recentUtbkScore } from "../-target";
import { PeluangInfo } from "./peluang-info";

type University = {
  id: number;
  namaUniv: string;
  programStudi: Array<{
    id: number;
    nama: string;
    passedGrade: number;
    dayaTampung?: number | null;
    peminat?: number | null;
    sumber?: string | null;
    tahun?: number | null;
  }>;
};

const SELECT_CLASS =
  "h-11 w-full min-w-0 rounded-full border border-sr-line bg-white px-4 text-sm font-semibold text-sr-ink outline-none focus:border-sr-blue-300 focus:ring-4 focus:ring-sr-blue-100";

export function TargetCard({ universities, onStartTryout }: { universities: University[]; onStartTryout: () => void }) {
  const queryClient = useQueryClient();
  // Tanpa retry: kalau API belum mendukung target (misalnya saat deploy belum selesai), kartu langsung disembunyikan.
  const target = useQuery({ ...orpc.tryout.target.get.queryOptions(), retry: false });
  // Sumber skor sama dengan grafik perkembangan di tab Hasil, supaya angkanya tidak pernah berbeda.
  const progress = useQuery(orpc.tryout.progress.queryOptions());
  const profile = useQuery(orpc.profile.me.queryOptions());
  const pengaturanPeluang = useQuery({ ...orpc.tryout.target.peluang.queryOptions(), retry: false });
  const [editing, setEditing] = useState(false);

  const save = useMutation(
    orpc.tryout.target.set.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.tryout.target.get.key() });
        setEditing(false);
      },
      onError: (error) => toast.error("Target belum tersimpan", { description: error.message }),
    }),
  );

  if (target.isError) return null;
  if (target.isPending || profile.isPending) return <div className="h-40 animate-pulse rounded-sr-xl bg-white/70" />;

  // Tanpa target tersimpan, kampus dan jurusan impian di profil dipakai sebagai target awal (tidak disimpan).
  const fromProfile = matchProfileTarget(profile.data ?? {}, universities);
  const shown =
    target.data ??
    (fromProfile.prodi && fromProfile.university
      ? {
          programStudiId: fromProfile.prodi.id,
          nama: fromProfile.prodi.nama,
          passedGrade: fromProfile.prodi.passedGrade,
          dayaTampung: fromProfile.prodi.dayaTampung,
          peminat: fromProfile.prodi.peminat,
          sumber: fromProfile.prodi.sumber,
          tahun: fromProfile.prodi.tahun,
          namaUniv: fromProfile.university.namaUniv,
        }
      : null);
  const current = target.data
    ? universities.find((univ) => univ.programStudi.some((p) => p.id === target.data?.programStudiId))
    : undefined;

  if (!shown || editing) {
    return (
      <TargetPicker
        key={shown?.programStudiId ?? "new"}
        universities={universities}
        initialUniversity={(current ?? fromProfile.university)?.id}
        initialProdi={shown?.programStudiId}
        missing={shown ? null : missingFromProfile(profile.data, fromProfile)}
        saving={save.isPending}
        onCancel={shown ? () => setEditing(false) : undefined}
        onSave={(programStudiId) => save.mutate({ programStudiId })}
      />
    );
  }

  const mine = recentUtbkScore(
    (progress.data?.riwayat ?? []).map((sesi) => ({
      judul: sesi.judul,
      totalSkor: sesi.totalSkor,
      status: "selesai",
      mulaiAt: sesi.waktu,
    })),
  );
  const result = mine ? compareWithTarget(mine.score, shown.passedGrade) : null;

  return (
    <section className="rounded-sr-xl border border-sr-line bg-white p-4 shadow-sr-1 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-sr-md bg-sr-blue-50 text-sr-blue-600">
            <TargetIcon weight="fill" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-sr-muted">
              {target.data ? "Target kamu" : "Target kamu (dari profil)"}
            </p>
            <p className="font-extrabold wrap-break-word text-sr-ink">{shown.nama}</p>
            <p className="text-sm wrap-break-word text-sr-muted">{shown.namaUniv}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
          Ganti target
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Passing grade (estimasi)" value={shown.passedGrade} />
        <Stat
          label={mine ? `Skormu (rata-rata ${mine.count} TO UTBK terakhir)` : "Skormu"}
          value={mine?.score ?? "–"}
        />
      </div>

      {result ? (
        <p
          className={cn(
            "mt-3 rounded-sr-md px-4 py-3 text-sm font-bold",
            result.status === "above" ? "bg-[#edfcf4] text-sr-live" : "bg-sr-sun-100 text-sr-amber-700",
          )}
        >
          {result.status === "above"
            ? `Skormu sudah ${result.points} poin di atas passing grade.`
            : `Kurang ${result.points} poin lagi. Ayo kejar!`}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sr-md bg-sr-blue-50 px-4 py-3 text-sm text-sr-ink">
          <span>Kerjakan try out UTBK dulu untuk melihat selisih skormu.</span>
          <Button size="sm" onClick={onStartTryout}>
            Lihat try out
          </Button>
        </div>
      )}

      <PeluangInfo skor={mine} prodi={shown} pengaturan={pengaturanPeluang.data} />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="min-w-0 rounded-sr-md border border-sr-line px-3 py-2">
      <p className="text-[11px] leading-tight font-bold text-sr-muted">{label}</p>
      <p className="mt-1 text-2xl font-black text-sr-ink tabular-nums">{value}</p>
    </div>
  );
}

function TargetPicker({
  universities,
  initialUniversity,
  initialProdi,
  missing,
  saving,
  onSave,
  onCancel,
}: {
  universities: University[];
  initialUniversity?: number;
  initialProdi?: number;
  /** Keterangan kalau kampus atau jurusan impian di profil belum ada di data. */
  missing: string | null;
  saving: boolean;
  onSave: (programStudiId: number) => void;
  onCancel?: () => void;
}) {
  const [univId, setUnivId] = useState(initialUniversity ? String(initialUniversity) : "");
  const [prodiId, setProdiId] = useState(initialProdi ? String(initialProdi) : "");
  const programs = universities.find((univ) => String(univ.id) === univId)?.programStudi ?? [];

  return (
    <section className="rounded-sr-xl border border-sr-line bg-white p-4 shadow-sr-1 sm:p-5">
      <p className="font-extrabold text-sr-ink">Pilih target kampus impianmu</p>
      <p className="mb-3 text-xs text-sr-muted">Nanti skor try out-mu dibandingkan dengan passing grade-nya.</p>
      {missing && <p className="mb-3 rounded-sr-md bg-sr-sun-100 px-3 py-2 text-xs text-sr-amber-700">{missing}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <select
          className={SELECT_CLASS}
          aria-label="Universitas target"
          value={univId}
          onChange={(event) => {
            setUnivId(event.target.value);
            setProdiId("");
          }}
        >
          <option value="">Pilih universitas</option>
          {universities.map((univ) => (
            <option key={univ.id} value={univ.id}>
              {univ.namaUniv}
            </option>
          ))}
        </select>
        <select
          className={SELECT_CLASS}
          aria-label="Program studi target"
          value={prodiId}
          disabled={!univId}
          onChange={(event) => setProdiId(event.target.value)}
        >
          <option value="">Pilih program studi</option>
          {[...programs]
            .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
            .map((prodi) => (
              <option key={prodi.id} value={prodi.id}>
                {prodi.nama}
              </option>
            ))}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Batal
          </Button>
        )}
        <Button disabled={!prodiId || saving} onClick={() => onSave(Number(prodiId))}>
          {saving ? "Menyimpan..." : "Simpan target"}
        </Button>
      </div>
    </section>
  );
}

function missingFromProfile(
  profile: { dreamCampus?: string | null; dreamMajor?: string | null } | undefined,
  match: ReturnType<typeof matchProfileTarget>,
) {
  if (!profile?.dreamCampus) return null;
  if (!match.university) {
    return `Kampus impianmu (${profile.dreamCampus}) belum ada di data kami. Pilih yang paling dekat dulu, ya.`;
  }
  if (profile.dreamMajor) {
    return `Jurusan impianmu (${profile.dreamMajor}) belum ada di data ${match.university.namaUniv}. Pilih yang paling dekat dulu, ya.`;
  }
  return null;
}

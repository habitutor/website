import {
  nilaiPeluang,
  PENGATURAN_PELUANG_BAWAAN,
  type PengaturanPeluang,
  periksaPengaturan,
} from "@habitutor/shared/peluang";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { orpc, queryClient } from "@/utils/orpc";

const ISIAN = [
  ["selisihAman", "Aman: skor di atas passing grade minimal (poin)"],
  ["selisihWaspada", "Waspada: boleh di bawah passing grade sampai (poin)"],
  ["persenSangatKetat", "Prodi sangat ketat kalau keketatan paling tinggi (%)"],
  ["tambahanSangatKetat", "Tambahan batas untuk prodi sangat ketat (poin)"],
  ["minTryout", "Try out UTBK minimal sebelum label muncul (1 sampai 3)"],
] as const;

const CONTOH_PASSING_GRADE = 600;

/** Batas skor untuk contoh prodi, supaya admin melihat akibat angkanya sebelum menyimpan. */
function contoh(pengaturan: PengaturanPeluang, sangatKetat: boolean) {
  return nilaiPeluang({
    skor: CONTOH_PASSING_GRADE,
    jumlahTryout: pengaturan.minTryout,
    passingGrade: CONTOH_PASSING_GRADE,
    dayaTampung: sangatKetat ? pengaturan.persenSangatKetat : 100,
    peminat: 100,
    pengaturan: { ...pengaturan, aktif: true },
  });
}

function Form({ awal }: { awal: PengaturanPeluang }) {
  const [nilai, setNilai] = useState(awal);
  const salah = periksaPengaturan(nilai);
  const simpan = useMutation(
    orpc.admin.universitas.peluang.simpan.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.admin.universitas.peluang.ambil.key() });
        toast.success("Pengaturan label peluang disimpan");
      },
      onError: (error) => toast.error("Gagal menyimpan", { description: error.message }),
    }),
  );
  const biasa = salah ? null : contoh(nilai, false);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!salah) simpan.mutate(nilai);
      }}
    >
      <div className="flex items-center gap-3">
        <Switch id="peluang-aktif" checked={nilai.aktif} onCheckedChange={(aktif) => setNilai({ ...nilai, aktif })} />
        <Label htmlFor="peluang-aktif">Tampilkan label peluang ke siswa</Label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {ISIAN.map(([kunci, label]) => (
          <div key={kunci} className="space-y-1.5">
            <Label htmlFor={`peluang-${kunci}`}>{label}</Label>
            <Input
              id={`peluang-${kunci}`}
              type="number"
              inputMode="numeric"
              value={Number.isNaN(nilai[kunci]) ? "" : nilai[kunci]}
              onChange={(event) => setNilai({ ...nilai, [kunci]: event.target.valueAsNumber })}
            />
          </div>
        ))}
      </div>

      {salah ? (
        <p role="alert" className="text-sm font-semibold text-rose-600">
          {salah}
        </p>
      ) : (
        biasa && (
          <p className="rounded-md bg-sr-blue-50 p-3 text-sm text-sr-ink">
            Contoh passing grade {CONTOH_PASSING_GRADE}: Aman mulai {biasa.skorAman}, Waspada mulai {biasa.skorWaspada},
            di bawah itu Berat. Prodi sangat ketat: kedua batas naik {nilai.tambahanSangatKetat} poin.
          </p>
        )
      )}

      <p className="text-sm text-sr-muted">
        Label hanya muncul untuk prodi yang daya tampung dan peminatnya sudah diisi. Skor try out belum memakai IRT,
        jadi cek dulu beberapa contoh sebelum menyalakan.
      </p>

      <Button type="submit" disabled={Boolean(salah) || simpan.isPending}>
        {simpan.isPending ? "Menyimpan..." : "Simpan pengaturan"}
      </Button>
    </form>
  );
}

export function PengaturanPeluangCard() {
  const { data, isPending, isError } = useQuery(orpc.admin.universitas.peluang.ambil.queryOptions({}));

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>Label peluang (aman, waspada, berat)</CardTitle>
        <CardDescription>
          Dihitung dari rata-rata try out UTBK terakhir siswa dibanding passing grade prodi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isPending && <p className="text-sm text-sr-muted">Memuat pengaturan...</p>}
        {isError && <p className="text-sm text-rose-600">Pengaturan gagal dimuat. Muat ulang halaman.</p>}
        {data && <Form key={JSON.stringify(data)} awal={data ?? PENGATURAN_PELUANG_BAWAAN} />}
      </CardContent>
    </Card>
  );
}

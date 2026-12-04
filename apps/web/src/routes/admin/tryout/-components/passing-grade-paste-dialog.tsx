import { ClipboardTextIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { orpc, queryClient } from "@/utils/orpc";
import { type PasteRow, planPassingGradePaste } from "./passing-grade-paste";

type Props = {
  univId: number;
  namaUniv: string;
  existing: Array<{ id: number; nama: string; passedGrade: number }>;
};

const STATUS_STYLES = {
  baru: "bg-green-100 text-green-800",
  berubah: "bg-amber-100 text-amber-800",
  sama: "bg-gray-100 text-gray-600",
  salah: "bg-red-100 text-red-700",
} as const;

export function PassingGradePasteDialog({ univId, namaUniv, existing }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [updateChanged, setUpdateChanged] = useState(true);

  const rows = planPassingGradePaste(text, existing);
  const added = rows.filter((row) => row.status === "baru");
  const changed = updateChanged ? rows.filter((row) => row.status === "berubah") : [];
  const errorCount = rows.filter((row) => row.status === "salah").length;
  const total = added.length + changed.length;

  const createMutation = useMutation(orpc.admin.universitas.programStudi.bulkCreate.mutationOptions());
  const updateMutation = useMutation(orpc.admin.universitas.programStudi.update.mutationOptions());
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const save = async () => {
    try {
      if (added.length > 0) {
        await createMutation.mutateAsync({
          univId,
          items: added.map(({ nama, passedGrade, dayaTampung, peminat }) => ({
            nama,
            passedGrade,
            dayaTampung,
            peminat,
          })),
        });
      }
      // Satu per satu supaya server tidak dibanjiri. Kalau putus di tengah, tempel ulang aman: yang sudah masuk dilewati.
      for (const row of changed) {
        await updateMutation.mutateAsync({
          id: row.id.toString(),
          passedGrade: row.passedGrade,
          dayaTampung: row.dayaTampung,
          peminat: row.peminat,
        });
      }
      toast.success(`${added.length} prodi ditambahkan, ${changed.length} diperbarui`);
      setText("");
      setOpen(false);
    } catch (error) {
      toast.error("Penyimpanan berhenti di tengah jalan", {
        description: `${error instanceof Error ? error.message : "Terjadi kesalahan"}. Cek pratinjau lalu simpan lagi.`,
      });
    } finally {
      await queryClient.invalidateQueries({
        queryKey: orpc.admin.universitas.universitas.list.queryKey({ input: {} }),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && setOpen(next)}>
      <DialogTrigger asChild>
        <Button size="sm">
          <ClipboardTextIcon className="mr-2" /> Tempel dari Excel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tempel Passing Grade</DialogTitle>
          <DialogDescription>
            Untuk {namaUniv}. Salin dari Excel atau Google Sheets: nama prodi, passing grade, lalu (boleh dikosongkan)
            daya tampung dan peminat. Kalau mengetik manual, pisahkan dengan titik koma.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor={`paste-${univId}`}>Data program studi</Label>
          <Textarea
            id={`paste-${univId}`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={"Ilmu Komputer; 744; 90; 2100\nPendidikan Dokter; 729"}
            className="max-h-48 min-h-32 font-mono"
            disabled={isSaving}
          />
        </div>

        {rows.length > 0 && (
          <>
            <ul className="max-h-64 divide-y overflow-y-auto rounded-md border text-sm">
              {rows.map((row) => (
                <PreviewRow key={row.line} row={row} updateChanged={updateChanged} />
              ))}
            </ul>
            {rows.some((row) => row.status === "berubah") && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={updateChanged}
                  onChange={(event) => setUpdateChanged(event.target.checked)}
                  disabled={isSaving}
                />
                Perbarui data prodi yang nilainya berubah
              </label>
            )}
            {errorCount > 0 && (
              <p className="text-sm font-semibold text-red-600">
                {errorCount} baris bermasalah. Perbaiki atau hapus dulu supaya bisa disimpan.
              </p>
            )}
          </>
        )}

        <Button onClick={save} disabled={isSaving || errorCount > 0 || total === 0}>
          {isSaving ? "Menyimpan..." : `Simpan ${added.length} baru, ${changed.length} diperbarui`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function PreviewRow({ row, updateChanged }: { row: PasteRow; updateChanged: boolean }) {
  const label = {
    baru: "Baru",
    berubah: updateChanged ? "Diperbarui" : "Dilewati",
    sama: "Sudah ada",
    salah: "Salah",
  }[row.status];

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <span
        className={cn("w-24 shrink-0 rounded-full py-0.5 text-center text-xs font-bold", STATUS_STYLES[row.status])}
      >
        {label}
      </span>
      {row.status === "salah" ? (
        <span className="min-w-0 break-words text-red-700">
          Baris {row.line}: {row.reason} ({row.text})
        </span>
      ) : (
        <>
          <span className="min-w-0 flex-1 break-words">{row.nama}</span>
          <span className="shrink-0 font-semibold tabular-nums">
            {row.status === "berubah" ? `${row.oldGrade} → ${row.passedGrade}` : row.passedGrade}
          </span>
        </>
      )}
    </li>
  );
}

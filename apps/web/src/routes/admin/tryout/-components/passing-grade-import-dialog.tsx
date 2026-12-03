import {
  type ExistingUniversity,
  IMPORT_HEADER,
  MAX_IMPORT_ROWS,
  parseImportText,
  planImport,
} from "@habitutor/shared/passing-grade-import";
import { renameUniversity, suggestUniversityName } from "@habitutor/shared/university-aliases";
import { CopyIcon, UploadSimpleIcon, WarningIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { orpc, queryClient } from "@/utils/orpc";

/** Pratinjau dibatasi supaya halaman tidak berat saat menempel ribuan baris. */
const PREVIEW_LIMIT = 200;

const STATUS = {
  baru: { label: "Baru", style: "bg-green-100 text-green-800" },
  berubah: { label: "Diperbarui", style: "bg-amber-100 text-amber-800" },
  sama: { label: "Sudah ada", style: "bg-gray-100 text-gray-600" },
} as const;

export function PassingGradeImportDialog({ universities }: { universities: ExistingUniversity[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sumber, setSumber] = useState("");
  const [tahun, setTahun] = useState("");

  const lines = parseImportText(text);
  const errors = lines.flatMap((line) => (line.row ? [] : [line]));
  const plan = planImport(
    lines.flatMap((line) => (line.row ? [line.row] : [])),
    universities,
  );
  const added = plan.rows.filter((row) => row.status === "baru").length;
  const updated = plan.rows.filter((row) => row.status === "berubah").length;
  const tooMany = plan.rows.length > MAX_IMPORT_ROWS;
  // Universitas baru yang kemungkinan singkatan atau ejaan lain dari kampus yang dikenal.
  const aliases = plan.newUniversities.flatMap((name) => {
    const suggestion = suggestUniversityName(name, universities);
    return suggestion ? [{ name, suggestion }] : [];
  });
  const yearValid = tahun === "" || (/^\d{4}$/.test(tahun) && Number(tahun) >= 2000 && Number(tahun) <= 2100);

  const importMutation = useMutation(
    orpc.admin.universitas.programStudi.import.mutationOptions({
      onSuccess: (result) => {
        toast.success(
          `${result.added} prodi ditambahkan, ${result.updated} diperbarui, ${result.newUniversities} universitas baru`,
        );
        setText("");
        setOpen(false);
        queryClient.invalidateQueries({ queryKey: orpc.admin.universitas.universitas.list.queryKey({ input: {} }) });
      },
      onError: (error) => toast.error("Impor gagal, tidak ada data yang berubah", { description: error.message }),
    }),
  );

  const copyHeader = async () => {
    try {
      await navigator.clipboard.writeText(IMPORT_HEADER.join("\t"));
      toast.success("Judul kolom disalin. Tempel di baris pertama Excel.");
    } catch {
      toast.error("Tidak bisa menyalin otomatis");
    }
  };

  const save = () =>
    importMutation.mutate({
      rows: plan.rows.map(({ universitas, nama, passedGrade, dayaTampung, peminat }) => ({
        universitas,
        nama,
        passedGrade,
        dayaTampung,
        peminat,
      })),
      ...(sumber.trim() ? { sumber: sumber.trim() } : {}),
      ...(tahun ? { tahun: Number(tahun) } : {}),
    });

  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>
        <UploadSimpleIcon className="mr-2" />
        Impor Semua
      </Button>
      <Dialog open={open} onOpenChange={(next) => !importMutation.isPending && setOpen(next)}>
        <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Impor Passing Grade Semua Universitas</DialogTitle>
            <DialogDescription>
              Salin kolom dari Excel atau Google Sheets lalu tempel di bawah. Daya tampung dan peminat boleh
              dikosongkan. Kalau mengetik manual, pisahkan dengan titik koma.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-gray-50 px-3 py-2">
            <p className="min-w-0 text-xs font-semibold wrap-break-word text-sr-ink">{IMPORT_HEADER.join("  |  ")}</p>
            <Button variant="outline" size="sm" onClick={copyHeader}>
              <CopyIcon className="mr-1.5" />
              Salin format
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="import-text">Data passing grade</Label>
            <Textarea
              id="import-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={"Universitas Indonesia; Ilmu Komputer; 744; 60; 2500\nUniversitas Gadjah Mada; Hukum; 680"}
              className="max-h-52 min-h-32 font-mono"
              disabled={importMutation.isPending}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
            <div className="space-y-1.5">
              <Label htmlFor="import-source">Sumber data</Label>
              <Input
                id="import-source"
                value={sumber}
                maxLength={200}
                onChange={(event) => setSumber(event.target.value)}
                placeholder="Contoh: rekap tim akademik"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="import-year">Tahun</Label>
              <Input
                id="import-year"
                value={tahun}
                inputMode="numeric"
                maxLength={4}
                aria-invalid={!yearValid}
                onChange={(event) => setTahun(event.target.value.replace(/\D/g, ""))}
                placeholder="2026"
              />
            </div>
          </div>

          {lines.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-sr-ink" aria-live="polite">
                {added} baru · {updated} diperbarui · {plan.rows.length - added - updated} sudah ada · {errors.length}{" "}
                salah
              </p>
              {aliases.map(({ name, suggestion }) => (
                <div
                  key={name}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
                >
                  <p className="flex min-w-0 items-start gap-1.5 wrap-break-word">
                    <WarningIcon weight="fill" className="mt-0.5 size-4 shrink-0" />
                    <span>
                      “{name}” kemungkinan sama dengan <strong>{suggestion}</strong>.
                    </span>
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={importMutation.isPending}
                    onClick={() => setText((current) => renameUniversity(current, name, suggestion))}
                  >
                    Pakai {suggestion}
                  </Button>
                </div>
              ))}
              {plan.newUniversities.length > 0 && (
                <p className="rounded-md bg-amber-50 px-3 py-2 text-sm wrap-break-word text-amber-900">
                  <strong>{plan.newUniversities.length} universitas baru akan dibuat:</strong>{" "}
                  {plan.newUniversities.slice(0, 20).join(", ")}
                  {plan.newUniversities.length > 20 && ", …"}. Pastikan ini bukan ejaan lain dari universitas yang sudah
                  ada.
                </p>
              )}
              <ul className="max-h-64 divide-y overflow-y-auto rounded-md border text-sm">
                {errors.map((line) => (
                  <li key={line.line} className="bg-red-50 px-3 py-2 wrap-break-word text-red-700">
                    Baris {line.line}: {line.reason} ({line.text})
                  </li>
                ))}
                {plan.rows.slice(0, PREVIEW_LIMIT).map((row) => (
                  <li key={`${row.universitas}-${row.nama}`} className="flex items-center gap-3 px-3 py-2">
                    <span
                      className={cn(
                        "w-20 shrink-0 rounded-full py-0.5 text-center text-xs font-bold",
                        STATUS[row.status].style,
                      )}
                    >
                      {STATUS[row.status].label}
                    </span>
                    <span className="min-w-0 flex-1 wrap-break-word">
                      <strong>{row.nama}</strong> <span className="text-sr-muted">· {row.universitas}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {row.status === "berubah" && row.oldGrade !== row.passedGrade
                        ? `${row.oldGrade} → ${row.passedGrade}`
                        : row.passedGrade}
                    </span>
                  </li>
                ))}
              </ul>
              {plan.rows.length > PREVIEW_LIMIT && (
                <p className="text-xs text-sr-muted">Pratinjau menampilkan {PREVIEW_LIMIT} baris pertama.</p>
              )}
              {errors.length > 0 && (
                <p className="text-sm font-semibold text-red-600">Betulkan atau hapus baris yang salah dulu.</p>
              )}
              {tooMany && (
                <p className="text-sm font-semibold text-red-600">Maksimal {MAX_IMPORT_ROWS} baris sekali impor.</p>
              )}
            </div>
          )}

          <Button
            onClick={save}
            disabled={importMutation.isPending || errors.length > 0 || tooMany || !yearValid || added + updated === 0}
          >
            {importMutation.isPending ? "Mengimpor..." : `Impor ${added} baru, ${updated} diperbarui`}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

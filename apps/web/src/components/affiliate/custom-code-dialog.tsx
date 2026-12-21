import { CUSTOM_CODE_MAX_LENGTH, checkCustomCode } from "@habitutor/shared/referral-code";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";

/** Tombol + dialog untuk memilih kode ajakan sendiri. Jatahnya sekali. */
export function CustomCodeDialog({ currentCode, className }: { currentCode: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const queryClient = useQueryClient();
  const check = checkCustomCode(value);
  const error = value && !check.ok ? check.message : null;

  const save = useMutation(
    orpc.affiliate.setCode.mutationOptions({
      onSuccess: async () => {
        setOpen(false);
        toast.success("Kode barumu sudah aktif");
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.affiliate.overview.queryKey() }),
          queryClient.invalidateQueries({ queryKey: orpc.profile.me.key() }),
        ]);
      },
      onError: (err) => toast.error("Kode belum bisa dipakai", { description: err.message }),
    }),
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        setOpen(next);
        if (!next) setValue("");
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 text-sm font-bold text-sr-blue-700 underline",
            className,
          )}
        >
          <PencilSimpleIcon aria-hidden weight="bold" className="size-4" />
          Ganti dengan kode pilihanmu
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pilih kode ajakanmu</DialogTitle>
          <DialogDescription>
            Hanya bisa diganti satu kali. Kode {currentCode} dan tautan yang sudah kamu bagikan tetap berlaku.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (check.ok) save.mutate({ code: check.code });
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="custom-code">Kode baru</Label>
            <Input
              id="custom-code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={CUSTOM_CODE_MAX_LENGTH}
              placeholder="Contoh: RANI07"
              value={value}
              onChange={(event) => setValue(event.target.value.toUpperCase())}
              aria-invalid={Boolean(error)}
              aria-describedby="custom-code-hint"
              className="h-11 font-mono text-lg font-black tracking-widest"
            />
            <p id="custom-code-hint" className={cn("text-xs", error ? "text-destructive" : "text-sr-muted")}>
              {error ?? "4 sampai 10 karakter, huruf dan angka."}
            </p>
          </div>
          <Button type="submit" disabled={!check.ok || save.isPending}>
            {save.isPending ? "Menyimpan..." : check.ok ? `Pakai ${check.code}` : "Pakai kode ini"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

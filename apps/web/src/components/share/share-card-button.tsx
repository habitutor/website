import { CircleNotchIcon, DownloadSimpleIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { renderShareCard, type ShareCardSpec } from "./render-share-card";
import { type InviteContent, inviteContent } from "./share-card-content";
import { canShareFile, downloadBlob, shareImage } from "./share-image";

type Props = {
  /** Isi kartu tanpa ajakan; ajakan dan kode afiliasi ditambahkan di sini. */
  card: Omit<ShareCardSpec, "invite">;
  fileName: string;
  className?: string;
  children?: ReactNode;
};

type Preview = { blob: Blob; url: string; invite: InviteContent };

const action =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-sr-md text-sm font-extrabold outline-none transition-[transform,border-width] focus-visible:ring-4 focus-visible:ring-sr-blue-200 active:translate-y-0.5";
const primary = cn(action, "border-b-4 border-sr-blue-800 bg-sr-blue-500 text-white active:border-b-2");
const secondary = cn(action, "border-2 border-sr-line bg-white text-sr-blue-700 hover:bg-sr-blue-50");

/** Membuat gambar kartu di perangkat, menampilkannya dulu, lalu siswa memilih membagikan atau menyimpannya. */
export function ShareCardButton({ card, fileName, className, children = "Bagikan" }: Props) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const rules = useQuery({ ...orpc.affiliate.rules.queryOptions(), staleTime: 5 * 60_000, retry: false });
  const overview = useQuery({ ...orpc.affiliate.overview.queryOptions(), staleTime: 60_000, retry: false });

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview.url)), [preview]);

  const open = async () => {
    setBusy(true);
    try {
      const invite = inviteContent(overview.data?.code, rules.data?.buyerDiscountPercent ?? 15);
      const blob = await renderShareCard({ ...card, invite });
      setPreview({ blob, url: URL.createObjectURL(blob), invite });
    } catch {
      toast.error("Gambar belum bisa dibuat. Coba lagi sebentar.");
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!preview) return;
    downloadBlob(preview.blob, fileName);
    toast.success("Gambar tersimpan. Unggah ke IG Story atau WA Status, ya!");
  };

  const share = async () => {
    if (!preview) return;
    const result = await shareImage(preview.blob, fileName, `${preview.invite.headline} ${preview.invite.link}`);
    if (result === "downloaded") toast.success("Gambar tersimpan. Unggah ke IG Story atau WA Status, ya!");
  };

  const shareable = preview ? canShareFile(preview.blob, fileName) : false;

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={busy}
        aria-busy={busy}
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold transition-[transform,opacity] outline-none focus-visible:ring-4 active:translate-y-0.5 disabled:cursor-wait disabled:opacity-70",
          className,
        )}
      >
        {busy ? (
          <CircleNotchIcon weight="bold" className="size-4 animate-spin" />
        ) : (
          <ShareNetworkIcon weight="bold" className="size-4" />
        )}
        {busy ? "Menyiapkan gambar..." : children}
      </button>

      <Dialog open={Boolean(preview)} onOpenChange={(next) => !next && setPreview(null)}>
        {/* z di atas layar perayaan streak (z-100). */}
        <DialogContent className="z-[110] flex max-h-[calc(100dvh-1.5rem)] max-w-[calc(100%-2rem)] flex-col gap-3 overflow-y-auto p-4 sm:max-w-sm">
          <DialogTitle className="pr-8 text-base font-extrabold text-sr-ink">Kartu siap dibagikan</DialogTitle>
          <DialogDescription className="sr-only">Pratinjau gambar yang akan kamu bagikan.</DialogDescription>
          {preview && (
            <>
              <img
                src={preview.url}
                alt="Pratinjau kartu yang akan dibagikan"
                className="mx-auto aspect-9/16 h-[min(60dvh,36rem)] w-auto max-w-full rounded-sr-md object-contain shadow-sr-2"
              />
              {shareable && (
                <button type="button" onClick={share} className={primary}>
                  <ShareNetworkIcon weight="bold" className="size-4" /> Bagikan
                </button>
              )}
              <button type="button" onClick={save} className={shareable ? secondary : primary}>
                <DownloadSimpleIcon weight="bold" className="size-4" /> Simpan gambar
              </button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

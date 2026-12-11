import { CircleNotchIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { renderShareCard, type ShareCardSpec } from "./render-share-card";
import { inviteContent } from "./share-card-content";
import { shareImage } from "./share-image";

type Props = {
  /** Isi kartu tanpa ajakan; ajakan dan kode afiliasi ditambahkan di sini. */
  card: Omit<ShareCardSpec, "invite">;
  fileName: string;
  className?: string;
  children?: ReactNode;
};

/** Membuat gambar kartu di perangkat lalu membuka menu bagikan (atau mengunduhnya). */
export function ShareCardButton({ card, fileName, className, children = "Bagikan" }: Props) {
  const [busy, setBusy] = useState(false);
  const rules = useQuery({ ...orpc.affiliate.rules.queryOptions(), staleTime: 5 * 60_000, retry: false });
  const overview = useQuery({ ...orpc.affiliate.overview.queryOptions(), staleTime: 60_000, retry: false });

  const share = async () => {
    setBusy(true);
    try {
      const invite = inviteContent(overview.data?.code, rules.data?.buyerDiscountPercent ?? 15);
      const blob = await renderShareCard({ ...card, invite });
      const result = await shareImage(blob, fileName, `${invite.headline} ${invite.link}`);
      if (result === "downloaded") toast.success("Gambar tersimpan. Unggah ke IG Story atau WA Status, ya!");
    } catch {
      toast.error("Gambar belum bisa dibuat. Coba lagi sebentar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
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
  );
}

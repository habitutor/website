import { createContext, type ReactNode, useContext } from "react";
import type { PremiumPackage } from "./premium-packages";
import { client } from "@/utils/orpc";

const BATAS_TUNGGU_MS = 1500;

/**
 * Harga paket untuk HTML pertama. Hanya mengembalikan harga yang benar-benar dari server:
 * kalau gagal atau lambat hasilnya null, dan halaman mengambilnya lagi di browser seperti biasa.
 * Harga cadangan tidak pernah dipakai di sini karena bisa berbeda dari yang ditagih.
 */
export async function ambilHargaAwal(
  ambil: () => Promise<PremiumPackage[]> = () => client.transaction.packages(),
  batasMs = BATAS_TUNGGU_MS,
): Promise<PremiumPackage[] | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const habisWaktu = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), batasMs);
  });

  try {
    return await Promise.race([ambil(), habisWaktu]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Dipakai sebagai loader route. Navigasi di browser tidak menunggu: harga diambil lewat query biasa. */
export async function muatHargaAwal() {
  return { hargaAwal: typeof window === "undefined" ? await ambilHargaAwal() : null };
}

const HargaAwalContext = createContext<PremiumPackage[] | null>(null);

export function HargaAwalProvider({ value, children }: { value: PremiumPackage[] | null; children: ReactNode }) {
  return <HargaAwalContext.Provider value={value}>{children}</HargaAwalContext.Provider>;
}

export const useHargaAwal = () => useContext(HargaAwalContext);

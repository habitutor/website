import type { DrizzleDatabase } from "@habitutor/db";
import { tryoutSoal, tryoutSubtes } from "@habitutor/db/schema/tryout";
import { eq, sql } from "drizzle-orm";
import { hitungRataRataSkor, hitungSkorSkala } from "./logic";

export type SkalaTryout = { poinMaksimal: Map<string, number>; jumlahSubtes: number };

/** Poin maksimal tiap subtes (jumlah poin semua soal) dan jumlah subtes dalam satu tryout. */
export async function getSkalaTryout(db: DrizzleDatabase, tryoutId: string): Promise<SkalaTryout> {
  const [poinRows, subtesRows] = await Promise.all([
    db
      .select({
        subtesId: tryoutSoal.subtesId,
        poinMaksimal: sql<number>`COALESCE(SUM(${tryoutSoal.poin}), 0)`.mapWith(Number),
      })
      .from(tryoutSoal)
      .innerJoin(tryoutSubtes, eq(tryoutSoal.subtesId, tryoutSubtes.id))
      .where(eq(tryoutSubtes.tryoutId, tryoutId))
      .groupBy(tryoutSoal.subtesId),
    db.select({ id: tryoutSubtes.id }).from(tryoutSubtes).where(eq(tryoutSubtes.tryoutId, tryoutId)),
  ]);

  return {
    poinMaksimal: new Map(poinRows.map((row) => [row.subtesId, row.poinMaksimal] as const)),
    jumlahSubtes: subtesRows.length,
  };
}

/** Total skor skala 200-800 = rata-rata skor subtes; subtes yang belum dikerjakan dihitung 200. */
export function hitungTotalSkorSkala(
  sesiSubtes: Array<{ subtesId: string; skorSubtes: number | null }>,
  skala: SkalaTryout | undefined,
): number {
  const skorTiapSubtes = sesiSubtes.map((ss) =>
    hitungSkorSkala(ss.skorSubtes ?? 0, skala?.poinMaksimal.get(ss.subtesId) ?? 0),
  );
  return hitungRataRataSkor(skorTiapSubtes, skala?.jumlahSubtes ?? skorTiapSubtes.length);
}

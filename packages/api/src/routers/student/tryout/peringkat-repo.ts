import { type DrizzleDatabase, db as defaultDb } from "@habitutor/db";
import { tryoutSesi, tryoutSesiSoal, tryoutSesiSubtes } from "@habitutor/db/schema/tryout";
import { and, eq, inArray, sql } from "drizzle-orm";
import { hitungPeringkat } from "./peringkat-logic";
import { getSkalaTryout, hitungTotalSkorSkala, type SkalaTryout } from "./skala";

const STATUS_BERAKHIR = ["selesai", "expired"] as const;

/**
 * Semua sesi yang sudah berakhir pada satu try out, lengkap dengan total skor dan apakah ada jawabannya.
 * Dua query, berapa pun jumlah pesertanya.
 */
async function getPesertaTryout(db: DrizzleDatabase, tryoutId: string, skala: SkalaTryout) {
  const berakhir = and(eq(tryoutSesi.tryoutId, tryoutId), inArray(tryoutSesi.status, [...STATUS_BERAKHIR]));

  const [skorRows, jawabanRows] = await Promise.all([
    db
      .select({
        sesiId: tryoutSesi.id,
        userId: tryoutSesi.userId,
        mulaiAt: tryoutSesi.mulaiAt,
        subtesId: tryoutSesiSubtes.subtesId,
        skorSubtes: tryoutSesiSubtes.skorSubtes,
      })
      .from(tryoutSesi)
      .leftJoin(tryoutSesiSubtes, eq(tryoutSesi.id, tryoutSesiSubtes.sesiId))
      .where(berakhir),
    db
      .select({ sesiId: tryoutSesiSubtes.sesiId, dijawab: sql<number>`count(*)`.mapWith(Number) })
      .from(tryoutSesiSoal)
      .innerJoin(tryoutSesiSubtes, eq(tryoutSesiSoal.sesiSubtesId, tryoutSesiSubtes.id))
      .innerJoin(tryoutSesi, eq(tryoutSesiSubtes.sesiId, tryoutSesi.id))
      .where(and(berakhir, eq(tryoutSesiSoal.isDijawab, true)))
      .groupBy(tryoutSesiSubtes.sesiId),
  ]);

  const adaJawaban = new Set(jawabanRows.filter((row) => row.dijawab > 0).map((row) => row.sesiId));
  const perSesi = new Map<
    string,
    { userId: string; mulaiAt: Date; subtes: Array<{ subtesId: string; skorSubtes: number | null }> }
  >();
  for (const row of skorRows) {
    const item = perSesi.get(row.sesiId) ?? { userId: row.userId, mulaiAt: row.mulaiAt, subtes: [] };
    if (row.subtesId !== null) item.subtes.push({ subtesId: row.subtesId, skorSubtes: row.skorSubtes });
    perSesi.set(row.sesiId, item);
  }

  return [...perSesi].map(([sesiId, item]) => ({
    sesiId,
    userId: item.userId,
    mulaiAt: item.mulaiAt,
    totalSkor: hitungTotalSkorSkala(item.subtes, skala),
    adaJawaban: adaJawaban.has(sesiId),
  }));
}

export const peringkatRepo = {
  /** Posisi satu sesi di antara peserta try out yang sama (lihat hitungPeringkat untuk aturannya). */
  posisiSesi: async ({
    db = defaultDb,
    tryoutId,
    sesiId,
    skala,
  }: {
    db?: DrizzleDatabase;
    tryoutId: string;
    sesiId: string;
    skala?: SkalaTryout;
  }) => {
    const peserta = await getPesertaTryout(db, tryoutId, skala ?? (await getSkalaTryout(db, tryoutId)));
    return { posisi: hitungPeringkat(peserta, sesiId), peserta };
  },
};

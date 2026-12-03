import { type DrizzleDatabase, db as defaultDb } from "@habitutor/db";
import { tryoutSesi, tryoutSesiSoal, tryoutSesiSubtes, tryoutSoal, tryoutSubtes } from "@habitutor/db/schema/tryout";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { SesiSelesai } from "./progress-logic";

export const progressRepo = {
  /**
   * Try out milik satu siswa yang sudah berakhir. Jumlah query tetap empat,
   * berapa pun banyaknya try out yang pernah dikerjakan.
   */
  getSesiSelesai: async ({
    db = defaultDb,
    userId,
  }: {
    db?: DrizzleDatabase;
    userId: string;
  }): Promise<SesiSelesai[]> => {
    const daftarSesi = await db.query.tryoutSesi.findMany({
      where: and(eq(tryoutSesi.userId, userId), inArray(tryoutSesi.status, ["selesai", "expired"])),
      columns: { id: true, tryoutId: true, mulaiAt: true, selesaiAt: true },
      with: {
        tryout: { columns: { judul: true } },
        sesiSubtes: {
          columns: { subtesId: true, skorSubtes: true },
          with: { subtes: { columns: { namaSubtes: true, urutan: true } } },
        },
      },
    });

    if (daftarSesi.length === 0) return [];

    const tryoutIds = [...new Set(daftarSesi.map((sesi) => sesi.tryoutId))];

    const sesiIds = daftarSesi.map((sesi) => sesi.id);

    const [poinRows, subtesRows, jawabanRows] = await Promise.all([
      db
        .select({
          subtesId: tryoutSoal.subtesId,
          poinMaksimal: sql<number>`COALESCE(SUM(${tryoutSoal.poin}), 0)`.mapWith(Number),
        })
        .from(tryoutSoal)
        .innerJoin(tryoutSubtes, eq(tryoutSoal.subtesId, tryoutSubtes.id))
        .where(inArray(tryoutSubtes.tryoutId, tryoutIds))
        .groupBy(tryoutSoal.subtesId),
      db
        .select({ tryoutId: tryoutSubtes.tryoutId })
        .from(tryoutSubtes)
        .where(inArray(tryoutSubtes.tryoutId, tryoutIds)),
      db
        .selectDistinct({ sesiId: tryoutSesiSubtes.sesiId })
        .from(tryoutSesiSoal)
        .innerJoin(tryoutSesiSubtes, eq(tryoutSesiSoal.sesiSubtesId, tryoutSesiSubtes.id))
        .where(and(inArray(tryoutSesiSubtes.sesiId, sesiIds), eq(tryoutSesiSoal.isDijawab, true))),
    ]);

    const poinMaksimal = new Map(poinRows.map((row) => [row.subtesId, row.poinMaksimal] as const));
    const jumlahSubtes = new Map<string, number>();
    for (const { tryoutId } of subtesRows) {
      jumlahSubtes.set(tryoutId, (jumlahSubtes.get(tryoutId) ?? 0) + 1);
    }

    const adaJawaban = new Set(jawabanRows.map((row) => row.sesiId));

    return daftarSesi.map((sesi) => ({
      sesiId: sesi.id,
      adaJawaban: adaJawaban.has(sesi.id),
      tryoutId: sesi.tryoutId,
      judul: sesi.tryout.judul,
      waktu: sesi.selesaiAt ?? sesi.mulaiAt,
      jumlahSubtes: jumlahSubtes.get(sesi.tryoutId) ?? sesi.sesiSubtes.length,
      subtes: sesi.sesiSubtes.map((item) => ({
        subtesId: item.subtesId,
        namaSubtes: item.subtes.namaSubtes,
        urutan: item.subtes.urutan,
        poinDidapat: item.skorSubtes,
        poinMaksimal: poinMaksimal.get(item.subtesId) ?? 0,
      })),
    }));
  },
};

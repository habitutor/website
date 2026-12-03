import { type DrizzleDatabase, db as defaultDb } from "@habitutor/db";
import { programStudi, universitas } from "@habitutor/db/schema/universitas";
import {
  MAX_COUNT,
  MAX_IMPORT_ROWS,
  MAX_PASSING_GRADE,
  type ImportRow,
  normalizeName,
  planImport,
} from "@habitutor/shared/passing-grade-import";
import { ORPCError } from "@orpc/server";
import { type } from "arktype";
import { eq, sql } from "drizzle-orm";
import { admin } from "../../../index";

export async function applyImport({
  db = defaultDb,
  rows,
  sumber,
  tahun,
}: {
  db?: DrizzleDatabase;
  rows: ImportRow[];
  sumber: string | null;
  tahun: number | null;
}) {
  return db.transaction(async (tx) => {
    // Dua impor bersamaan bisa berebut peringkat universitas baru, jadi dijalankan bergantian.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('passing-grade-import'))`);

    const existing = await tx.query.universitas.findMany({ with: { programStudi: true } });
    const plan = planImport(rows, existing);

    const ids = new Map(existing.map((univ) => [normalizeName(univ.namaUniv), univ.id]));
    let rank = Math.max(0, ...existing.map((univ) => univ.rankUniv));
    for (const namaUniv of plan.newUniversities) {
      const [created] = await tx
        .insert(universitas)
        .values({ namaUniv, rankUniv: ++rank })
        .returning({ id: universitas.id });
      ids.set(normalizeName(namaUniv), created!.id);
    }

    // Sumber dan tahun hanya ditimpa kalau diisi.
    const provenance = { ...(sumber ? { sumber } : {}), ...(tahun ? { tahun } : {}) };
    let added = 0;
    let updated = 0;
    for (const row of plan.rows) {
      const optional = {
        ...(row.dayaTampung === null ? {} : { dayaTampung: row.dayaTampung }),
        ...(row.peminat === null ? {} : { peminat: row.peminat }),
      };
      if (row.status === "baru") {
        await tx.insert(programStudi).values({
          univId: ids.get(normalizeName(row.universitas))!,
          nama: row.nama,
          passedGrade: row.passedGrade,
          ...optional,
          ...provenance,
        });
        added++;
      } else if (row.status === "berubah") {
        await tx
          .update(programStudi)
          .set({ passedGrade: row.passedGrade, ...optional, ...provenance, updatedAt: new Date() })
          .where(eq(programStudi.id, row.prodiId!));
        updated++;
      }
    }

    return {
      added,
      updated,
      unchanged: plan.rows.length - added - updated,
      newUniversities: plan.newUniversities.length,
    };
  });
}

const countOrNull = `0 <= number.integer <= ${MAX_COUNT} | null` as const;

export const importPassingGrade = admin
  .route({ path: "/admin/program-studi/import", method: "POST", tags: ["Admin - Program Studi"] })
  .input(
    type({
      rows: type({
        universitas: "2 <= string <= 120",
        nama: "1 <= string <= 160",
        passedGrade: `0 <= number.integer <= ${MAX_PASSING_GRADE}`,
        dayaTampung: countOrNull,
        peminat: countOrNull,
      })
        .array()
        .atLeastLength(1)
        .atMostLength(MAX_IMPORT_ROWS),
      "sumber?": "string <= 200",
      "tahun?": "2000 <= number.integer <= 2100",
    }),
  )
  .handler(async ({ input }) => {
    const keys = new Set(input.rows.map((row) => `${normalizeName(row.universitas)}\u0000${normalizeName(row.nama)}`));
    if (keys.size !== input.rows.length) {
      throw new ORPCError("BAD_REQUEST", { message: "Ada program studi yang dikirim dua kali" });
    }
    return applyImport({ rows: input.rows, sumber: input.sumber?.trim() || null, tahun: input.tahun ?? null });
  });

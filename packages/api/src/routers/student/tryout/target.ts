import { db as defaultDb } from "@habitutor/db";
import { programStudi, studentTargetProdi, universitas } from "@habitutor/db/schema/universitas";
import { ORPCError } from "@orpc/server";
import { type } from "arktype";
import { eq } from "drizzle-orm";
import { authed } from "../../../index";
import { peluangSettingRepo } from "../../../lib/peluang-setting";

/**
 * Target prodi siswa, beserta data passing grade-nya. null kalau belum memilih.
 * GET /tryout/target
 */
export const getTarget = authed
  .route({ path: "/tryout/target", method: "GET", tags: ["Tryout"] })
  .handler(async ({ context }) => {
    const [row] = await defaultDb
      .select({
        programStudiId: programStudi.id,
        nama: programStudi.nama,
        passedGrade: programStudi.passedGrade,
        dayaTampung: programStudi.dayaTampung,
        peminat: programStudi.peminat,
        sumber: programStudi.sumber,
        tahun: programStudi.tahun,
        namaUniv: universitas.namaUniv,
      })
      .from(studentTargetProdi)
      .innerJoin(programStudi, eq(programStudi.id, studentTargetProdi.programStudiId))
      .innerJoin(universitas, eq(universitas.id, programStudi.univId))
      .where(eq(studentTargetProdi.userId, context.session.user.id))
      .limit(1);
    return row ?? null;
  });

/**
 * Simpan atau hapus (null) target prodi siswa.
 * PUT /tryout/target
 */
export const setTarget = authed
  .route({ path: "/tryout/target", method: "PUT", tags: ["Tryout"] })
  .input(type({ programStudiId: "number.integer > 0 | null" }))
  .handler(async ({ input, context }) => {
    const userId = context.session.user.id;
    if (input.programStudiId === null) {
      await defaultDb.delete(studentTargetProdi).where(eq(studentTargetProdi.userId, userId));
      return { message: "Target dihapus" };
    }
    const [prodi] = await defaultDb
      .select({ id: programStudi.id })
      .from(programStudi)
      .where(eq(programStudi.id, input.programStudiId))
      .limit(1);
    if (!prodi) throw new ORPCError("NOT_FOUND", { message: "Program studi tidak ditemukan" });
    await defaultDb
      .insert(studentTargetProdi)
      .values({ userId, programStudiId: prodi.id })
      .onConflictDoUpdate({
        target: studentTargetProdi.userId,
        set: { programStudiId: prodi.id, updatedAt: new Date() },
      });
    return { message: "Target disimpan" };
  });

/**
 * Pengaturan label peluang yang ditetapkan admin.
 * GET /tryout/target/peluang
 */
export const getPeluangSetting = authed
  .route({ path: "/tryout/target/peluang", method: "GET", tags: ["Tryout"] })
  .handler(() => peluangSettingRepo.ambil());

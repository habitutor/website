import { type DrizzleDatabase, db as defaultDb } from "@habitutor/db";
import { peluangSetting } from "@habitutor/db/schema/universitas";
import { PENGATURAN_PELUANG_BAWAAN, type PengaturanPeluang } from "@habitutor/shared/peluang";
import { eq } from "drizzle-orm";

const ID = 1;

export const peluangSettingRepo = {
  ambil: async ({ db = defaultDb }: { db?: DrizzleDatabase } = {}): Promise<PengaturanPeluang> => {
    const [row] = await db.select().from(peluangSetting).where(eq(peluangSetting.id, ID)).limit(1);
    if (!row) return PENGATURAN_PELUANG_BAWAAN;
    const { id: _id, updatedAt: _updatedAt, ...pengaturan } = row;
    return pengaturan;
  },

  simpan: async ({ db = defaultDb, pengaturan }: { db?: DrizzleDatabase; pengaturan: PengaturanPeluang }) => {
    await db
      .insert(peluangSetting)
      .values({ id: ID, ...pengaturan })
      .onConflictDoUpdate({ target: peluangSetting.id, set: { ...pengaturan, updatedAt: new Date() } });
    return pengaturan;
  },
};

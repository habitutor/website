import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@habitutor/db";
import { peluangSetting } from "@habitutor/db/schema/universitas";
import { PENGATURAN_PELUANG_BAWAAN } from "@habitutor/shared/peluang";
import { peluangSettingRepo } from "./peluang-setting";

// Harus di-await: query Drizzle baru dijalankan saat ditunggu.
const kosongkan = async () => {
  await db.delete(peluangSetting);
};

describe("peluangSettingRepo - integration", () => {
  beforeAll(kosongkan);
  afterAll(kosongkan);

  test("sebelum admin mengatur apa pun, label mati dengan nilai bawaan", async () => {
    expect(await peluangSettingRepo.ambil()).toEqual(PENGATURAN_PELUANG_BAWAAN);
  });

  test("pengaturan yang disimpan terbaca kembali dan hanya satu baris", async () => {
    const pertama = { ...PENGATURAN_PELUANG_BAWAAN, aktif: true, selisihAman: 50 };
    await peluangSettingRepo.simpan({ pengaturan: pertama });
    await peluangSettingRepo.simpan({ pengaturan: { ...pertama, selisihAman: 40 } });

    expect(await peluangSettingRepo.ambil()).toEqual({ ...pertama, selisihAman: 40 });
    expect(await db.select().from(peluangSetting)).toHaveLength(1);
  });
});

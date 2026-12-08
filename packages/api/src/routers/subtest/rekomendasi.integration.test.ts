import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@habitutor/db";
import { contentItem, subtest, userProgress, videoMaterial } from "@habitutor/db/schema/subtest";
import { user } from "@habitutor/db/schema/user";
import { inArray } from "drizzle-orm";
import { subtestRepo } from "./repo";

const SISWA = "integration-rekomendasi-siswa";
const KODE = ["RkA", "RkB"] as const;
const [RKA, RKB] = KODE;

const ids: Record<string, number> = {};

async function bersihkan() {
  await db.delete(subtest).where(inArray(subtest.shortName, [...KODE]));
  await db.delete(user).where(inArray(user.id, [SISWA]));
}

describe("subtestRepo.rekomendasiVideo - integration", () => {
  beforeAll(async () => {
    await bersihkan();
    await db.insert(user).values({ id: SISWA, name: SISWA, email: `${SISWA}@test.local` });
    const [a, b] = await db
      .insert(subtest)
      .values([
        { name: "Rekomendasi A", shortName: RKA, order: 901 },
        { name: "Rekomendasi B", shortName: RKB, order: 902 },
      ])
      .returning({ id: subtest.id });

    const materi = (
      subtestId: number,
      order: number,
      title: string,
      type: "material" | "tips_and_trick" = "material",
    ) => ({ subtestId, order, title, type }) as const;
    const konten = await db
      .insert(contentItem)
      .values([
        materi(a!.id, 1, "A1 sudah ditonton"),
        materi(a!.id, 2, "A2 tanpa video"),
        materi(a!.id, 3, "A3 belum ditonton"),
        materi(a!.id, 1, "A tips", "tips_and_trick"),
        materi(b!.id, 1, "B1 belum ditonton"),
      ])
      .returning({ id: contentItem.id, title: contentItem.title });
    for (const item of konten) ids[item.title] = item.id;

    await db.insert(videoMaterial).values(
      ["A1 sudah ditonton", "A3 belum ditonton", "A tips", "B1 belum ditonton"].map((title) => ({
        contentItemId: ids[title]!,
        videoUrl: "https://www.youtube.com/watch?v=abc",
        content: {},
      })),
    );
    await db
      .insert(userProgress)
      .values({ userId: SISWA, contentItemId: ids["A1 sudah ditonton"]!, videoCompleted: true });
  });

  afterAll(bersihkan);

  const rekomendasi = (aksesPenuh: boolean, shortNames: string[] = [...KODE]) =>
    subtestRepo.rekomendasiVideo({ userId: SISWA, shortNames, aksesPenuh });

  test("premium: video pertama yang belum ditonton, melewati materi tanpa video dan tips", async () => {
    const hasil = await rekomendasi(true);

    expect(hasil.find((item) => item.shortName === RKA)).toEqual({
      shortName: RKA,
      contentId: ids["A3 belum ditonton"]!,
      judul: "A3 belum ditonton",
    });
    expect(hasil.find((item) => item.shortName === RKB)?.judul).toBe("B1 belum ditonton");
  });

  test("gratis: hanya materi pertama, dan tidak ada rekomendasi kalau itu sudah ditonton", async () => {
    const hasil = await rekomendasi(false);

    expect(hasil.find((item) => item.shortName === RKA)).toBeUndefined();
    expect(hasil.find((item) => item.shortName === RKB)?.judul).toBe("B1 belum ditonton");
  });

  test("kode kelas tidak membedakan huruf besar kecil", async () => {
    expect((await rekomendasi(true, ["rkb"])).map((item) => item.shortName)).toEqual([RKB]);
  });

  test("tanpa kode kelas tidak menjalankan query", async () => {
    expect(await rekomendasi(true, [])).toEqual([]);
  });
});

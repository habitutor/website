import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@habitutor/db";
import { contentPracticeAnswer } from "@habitutor/db/schema/content-practice-answer";
import { question, questionAnswerOption } from "@habitutor/db/schema/question";
import {
  contentItem,
  contentPracticeQuestions,
  subtest,
  userProgress,
  videoMaterial,
} from "@habitutor/db/schema/subtest";
import {
  tryout,
  tryoutSesi,
  tryoutSesiSoal,
  tryoutSesiSubtes,
  tryoutSoal,
  tryoutSubtes,
} from "@habitutor/db/schema/tryout";
import { user } from "@habitutor/db/schema/user";
import { inArray } from "drizzle-orm";
import { findNextMaterial, findNextPractice } from "./next";
import { findWeakSubtests } from "./weak-subtests";

const [SISWA, SISWA_BARU] = ["integration-misi-siswa", "integration-misi-siswa-baru"] as const;
const KELAS_TES = ["MsKuat", "MsLemah"] as const;
const [KUAT, LEMAH] = KELAS_TES;
const id = (n: number) => `00000000-0000-0000-0000-0000000004${String(n).padStart(2, "0")}`;
const [TO, TO_KOSONG] = [id(1), id(2)];

const konten: Record<string, number> = {};
let soal: number[] = [];
/** Kelas asli yang belum ada di database tes, jadi dibuat dan dihapus lagi di sini. */
let kelasDibuat: number[] = [];

async function bersihkan() {
  await db.delete(tryout).where(inArray(tryout.id, [TO, TO_KOSONG]));
  await db.delete(user).where(inArray(user.id, [SISWA, SISWA_BARU]));
  await db.delete(subtest).where(inArray(subtest.shortName, [...KELAS_TES]));
  if (kelasDibuat.length > 0) await db.delete(subtest).where(inArray(subtest.id, kelasDibuat));
  if (soal.length > 0) await db.delete(question).where(inArray(question.id, soal));
}

async function buatTryout(tryoutId: string, nomor: number, hari: number, dijawab: boolean, skor: [string, number][]) {
  await db.insert(tryout).values({ id: tryoutId, judul: `Misi ${nomor}`, dibuatOleh: SISWA, status: "published" });
  await db.insert(tryoutSesi).values({
    id: id(nomor + 10),
    userId: SISWA,
    tryoutId,
    status: "selesai",
    mulaiAt: new Date(Date.UTC(2026, 10, hari)),
    selesaiAt: new Date(Date.UTC(2026, 10, hari, 3)),
  });
  for (const [index, [namaSubtes, skorSubtes]] of skor.entries()) {
    const [subtes] = await db
      .insert(tryoutSubtes)
      .values({ tryoutId, namaSubtes, urutan: index + 1, jumlahSoal: 1, durasiMenit: 30 })
      .returning({ id: tryoutSubtes.id });
    const [soalTryout] = await db
      .insert(tryoutSoal)
      .values({ subtesId: subtes!.id, pertanyaan: "Soal", poin: 10 })
      .returning({ id: tryoutSoal.id });
    const [sesiSubtes] = await db
      .insert(tryoutSesiSubtes)
      .values({
        sesiId: id(nomor + 10),
        subtesId: subtes!.id,
        urutanPengerjaan: index + 1,
        skorSubtes,
        mulaiAt: new Date(),
        deadlineAt: new Date(),
        status: "selesai",
      })
      .returning({ id: tryoutSesiSubtes.id });
    await db
      .insert(tryoutSesiSoal)
      .values({ sesiSubtesId: sesiSubtes!.id, soalId: soalTryout!.id, urutanTampil: 1, isDijawab: dijawab });
  }
}

describe("misi dari subtes terlemah - integration", () => {
  beforeAll(async () => {
    await bersihkan();
    await db.insert(user).values([SISWA, SISWA_BARU].map((u) => ({ id: u, name: u, email: `${u}@test.local` })));

    const ada = await db.select({ shortName: subtest.shortName }).from(subtest);
    const kurang = (["PU", "PK", "PM"] as const).filter((kode) => !ada.some((item) => item.shortName === kode));
    if (kurang.length > 0) {
      const dibuat = await db
        .insert(subtest)
        .values(kurang.map((kode) => ({ name: kode, shortName: kode, order: 990 })))
        .returning({ id: subtest.id });
      kelasDibuat = dibuat.map((item) => item.id);
    }

    const [kuat, lemah] = await db
      .insert(subtest)
      .values([
        { name: "Subtes Kuat", shortName: KUAT, order: 901 },
        { name: "Subtes Lemah", shortName: LEMAH, order: 902 },
      ])
      .returning({ id: subtest.id });
    const dibuat = await db
      .insert(contentItem)
      .values([
        { subtestId: kuat!.id, order: 1, title: "Kuat 1", type: "material" },
        { subtestId: lemah!.id, order: 1, title: "Lemah 1", type: "material" },
        { subtestId: lemah!.id, order: 2, title: "Lemah 2", type: "material" },
      ])
      .returning({ id: contentItem.id, title: contentItem.title });
    for (const item of dibuat) konten[item.title] = item.id;
    await db
      .insert(videoMaterial)
      .values(dibuat.map((item) => ({ contentItemId: item.id, videoUrl: "https://youtu.be/abc", content: {} })));

    const dibuatSoal = await db
      .insert(question)
      .values(dibuat.map(() => ({ content: "Soal", discussion: "Bahas" })))
      .returning({ id: question.id });
    soal = dibuatSoal.map((item) => item.id);
    await db
      .insert(contentPracticeQuestions)
      .values(dibuat.map((item, index) => ({ contentItemId: item.id, questionId: soal[index]!, order: 1 })));

    await buatTryout(TO, 1, 1, true, [
      ["Penalaran Umum", 8],
      ["Pengetahuan Kuantitatif", 2],
      ["Subtes Tanpa Kelas", 0],
      ["Penalaran Matematika", 10],
    ]);
    // Lebih baru, tapi dibuka lalu ditinggal. Tidak boleh mengubah saran.
    await buatTryout(TO_KOSONG, 2, 5, false, [["Penalaran Umum", 0]]);
  });

  afterAll(bersihkan);

  test("subtes terlemah diambil dari try out terakhir yang dikerjakan, terendah dulu", async () => {
    // "Subtes Tanpa Kelas" tidak punya kelas, dan Penalaran Matematika sudah penuh.
    expect(await findWeakSubtests(db, SISWA)).toEqual(["PK", "PU"]);
  });

  test("siswa yang belum pernah try out tidak punya subtes terlemah", async () => {
    expect(await findWeakSubtests(db, SISWA_BARU)).toEqual([]);
    expect((await findNextMaterial(db, SISWA_BARU, true, []))?.focus).toBeNull();
  });

  test("materi dan latihan diarahkan ke subtes terlemah", async () => {
    expect(await findNextMaterial(db, SISWA_BARU, true, [LEMAH, KUAT])).toMatchObject({
      title: "Lemah 1",
      focus: "Subtes Lemah",
      review: false,
    });
    expect(await findNextPractice(db, SISWA_BARU, true, [LEMAH, KUAT])).toMatchObject({
      title: "Lemah 1",
      focus: "Subtes Lemah",
      review: false,
    });
  });

  test("siswa gratis pindah ke subtes lemah berikutnya setelah materi gratisnya habis", async () => {
    await db
      .insert(userProgress)
      .values({ userId: SISWA_BARU, contentItemId: konten["Lemah 1"]!, videoCompleted: true });

    expect((await findNextMaterial(db, SISWA_BARU, true, [LEMAH, KUAT]))?.title).toBe("Lemah 2");
    expect((await findNextMaterial(db, SISWA_BARU, false, [LEMAH, KUAT]))?.title).toBe("Kuat 1");
  });

  test("latihan yang setengah jalan tetap didahulukan", async () => {
    const [tambahan] = await db
      .insert(question)
      .values({ content: "Soal", discussion: "Bahas" })
      .returning({ id: question.id });
    soal.push(tambahan!.id);
    await db
      .insert(contentPracticeQuestions)
      .values({ contentItemId: konten["Kuat 1"]!, questionId: tambahan!.id, order: 2 });
    const [opsi] = await db
      .insert(questionAnswerOption)
      .values({ questionId: soal[0]!, code: "A", content: "Jawaban", isCorrect: true })
      .returning({ id: questionAnswerOption.id });
    await db.insert(contentPracticeAnswer).values({
      selectedAnswerId: opsi!.id,
      userId: SISWA_BARU,
      contentItemId: konten["Kuat 1"]!,
      questionId: soal[0]!,
      isCorrect: true,
    });

    expect((await findNextPractice(db, SISWA_BARU, true, [LEMAH]))?.title).toBe("Kuat 1");
    expect((await findNextPractice(db, SISWA_BARU, true, [LEMAH]))?.focus).toBeNull();
  });
});

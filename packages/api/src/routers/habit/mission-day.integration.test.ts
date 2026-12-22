import { afterAll, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { db } from "@habitutor/db";
import { contentPracticeAnswer } from "@habitutor/db/schema/content-practice-answer";
import { userFlashcardAttempt } from "@habitutor/db/schema/flashcard";
import { habitMissionDay } from "@habitutor/db/schema/habit-mission-day";
import { question, questionAnswerOption } from "@habitutor/db/schema/question";
import { contentItem, noteMaterial, subtest, userProgress } from "@habitutor/db/schema/subtest";
import { user } from "@habitutor/db/schema/user";
import { eq, inArray } from "drizzle-orm";
import { getWeeklyBonus, recordMissionDay, saveMissionDay } from "./mission-day";

// Tiap tes menjalankan banyak transaksi berurutan, bisa lewat 5 detik di laptop yang sedang berat.
setDefaultTimeout(30_000);

const SISWA = "integration-hari-misi";
// Senin 7 Des 2026, 12.00 WIB.
const hari = (n: number) => new Date(Date.UTC(2026, 11, 7 + n, 5));

const save = async () => (await db.select({ saves: user.streakSaves }).from(user).where(eq(user.id, SISWA)))[0]!.saves;

async function siapkan(streakSaves: number) {
  await db.delete(user).where(eq(user.id, SISWA));
  await db.insert(user).values({
    id: SISWA,
    name: SISWA,
    email: `${SISWA}@test.local`,
    streakSaves,
    streakSavesUpdatedAt: hari(0),
  });
}

describe("hari misi lengkap - integration", () => {
  beforeEach(() => siapkan(1));
  afterAll(() => db.delete(user).where(eq(user.id, SISWA)));

  test("hari ke-5 memberi satu Streak Save, hari berikutnya tidak menambah lagi", async () => {
    for (const n of [0, 1, 2, 3]) await saveMissionDay(db, SISWA, hari(n));
    expect(await save()).toBe(1);

    await saveMissionDay(db, SISWA, hari(4));
    expect(await save()).toBe(2);
    expect(await getWeeklyBonus(db, SISWA, hari(4))).toEqual({
      days: 5,
      needed: 5,
      todayCounted: true,
      saveGranted: true,
      weekDays: [true, true, true, true, true, false, false],
    });

    await saveMissionDay(db, SISWA, hari(5));
    expect(await save()).toBe(2);
  });

  test("menandai hari mana saja yang misinya tuntas, Senin di urutan pertama", async () => {
    for (const n of [0, 2, 6]) await saveMissionDay(db, SISWA, hari(n));
    expect((await getWeeklyBonus(db, SISWA, hari(6))).weekDays).toEqual([true, false, true, false, false, false, true]);
  });

  test("hari yang sama dikirim bersamaan hanya dihitung sekali", async () => {
    for (const n of [0, 1, 2, 3]) await saveMissionDay(db, SISWA, hari(n));
    await Promise.all(Array.from({ length: 5 }, () => saveMissionDay(db, SISWA, hari(4))));

    expect(await save()).toBe(2);
    expect((await getWeeklyBonus(db, SISWA, hari(4))).days).toBe(5);
  });

  test("hitungan mulai dari nol tiap Senin waktu Jakarta", async () => {
    for (const n of [3, 4, 5, 6]) await saveMissionDay(db, SISWA, hari(n));
    // Minggu 23.59 WIB masih minggu yang sama, satu menit kemudian sudah Senin.
    expect((await getWeeklyBonus(db, SISWA, new Date("2026-12-13T16:59:00Z"))).days).toBe(4);
    expect((await getWeeklyBonus(db, SISWA, new Date("2026-12-13T17:00:00Z"))).days).toBe(0);

    await saveMissionDay(db, SISWA, hari(7));
    const [row] = await db.select().from(habitMissionDay).where(eq(habitMissionDay.saveGranted, true));
    expect(row).toBeUndefined();
  });

  test("Save yang sudah penuh tidak melewati batas", async () => {
    await siapkan(3);
    for (const n of [0, 1, 2, 3, 4]) await saveMissionDay(db, SISWA, hari(n));
    expect(await save()).toBe(3);
    expect((await getWeeklyBonus(db, SISWA, hari(4))).saveGranted).toBe(false);
  });

  test("aktivitas tanpa misi lengkap tidak mencatat hari", async () => {
    await recordMissionDay({ sessionUser: { id: SISWA, isPremium: true }, now: hari(0) });
    expect((await getWeeklyBonus(db, SISWA, hari(0))).days).toBe(0);
  });

  test("misi terakhir yang selesai langsung mencatat hari, termasuk program", async () => {
    const now = hari(1);
    const [ada] = await db.select({ id: subtest.id }).from(subtest).where(eq(subtest.shortName, "HAB"));
    const [hab] = ada
      ? [ada]
      : await db.insert(subtest).values({ name: "HAB", shortName: "HAB", order: 991 }).returning({ id: subtest.id });
    const [kelas] = await db
      .insert(subtest)
      .values({ name: "Kelas Hari Misi", shortName: "HmTes", order: 992 })
      .returning({ id: subtest.id });
    const [materi, program] = await db
      .insert(contentItem)
      .values([
        { subtestId: kelas!.id, order: 1, title: "Materi", type: "material" },
        { subtestId: hab!.id, order: 9901, title: "Program", type: "material" },
      ])
      .returning({ id: contentItem.id });
    const [soal] = await db
      .insert(question)
      .values({ content: "Soal", discussion: "Bahas" })
      .returning({ id: question.id });

    try {
      await db.insert(noteMaterial).values([materi!, program!].map(({ id }) => ({ contentItemId: id, content: {} })));
      const [opsi] = await db
        .insert(questionAnswerOption)
        .values({ questionId: soal!.id, code: "A", content: "Jawaban", isCorrect: true })
        .returning({ id: questionAnswerOption.id });
      const selesai = (contentItemId: number) =>
        db.insert(userProgress).values({ userId: SISWA, contentItemId, noteCompleted: true, updatedAt: now });
      const catat = async () => {
        await recordMissionDay({ sessionUser: { id: SISWA, isPremium: true }, now });
        return (await getWeeklyBonus(db, SISWA, now)).days;
      };

      await db.insert(userFlashcardAttempt).values({ userId: SISWA, startedAt: now, deadline: now, submittedAt: now });
      await selesai(materi!.id);
      await db.insert(contentPracticeAnswer).values({
        userId: SISWA,
        contentItemId: materi!.id,
        questionId: soal!.id,
        selectedAnswerId: opsi!.id,
        isCorrect: true,
        answeredAt: now,
      });
      // Program masih tersisa, jadi harinya belum lengkap.
      expect(await catat()).toBe(0);

      await selesai(program!.id);
      expect(await catat()).toBe(1);
    } finally {
      await db.delete(contentItem).where(inArray(contentItem.id, [materi!.id, program!.id]));
      await db.delete(question).where(eq(question.id, soal!.id));
      await db.delete(subtest).where(inArray(subtest.id, ada ? [kelas!.id] : [kelas!.id, hab!.id]));
    }
  });
});

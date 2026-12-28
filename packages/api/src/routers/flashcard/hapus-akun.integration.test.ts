import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@habitutor/db";
import { userFlashcardAttempt, userFlashcardQuestionAnswer } from "@habitutor/db/schema/flashcard";
import { question } from "@habitutor/db/schema/question";
import { user } from "@habitutor/db/schema/user";
import { eq, inArray } from "drizzle-orm";

const [SISWA, SISWA_LAIN] = ["integration-hapus-akun", "integration-hapus-akun-lain"] as const;
const SOAL = "integration-hapus-akun";

async function bersihkan() {
  // Soal lebih dulu, supaya sisa tes yang gagal tetap bisa dibersihkan.
  await db.delete(question).where(eq(question.content, SOAL));
  await db.delete(user).where(inArray(user.id, [SISWA, SISWA_LAIN]));
}

describe("hapus akun - integration", () => {
  beforeAll(async () => {
    await bersihkan();
    await db.insert(user).values([SISWA, SISWA_LAIN].map((id) => ({ id, name: id, email: `${id}@test.local` })));
    const [soal] = await db
      .insert(question)
      .values({ content: SOAL, discussion: "Bahas" })
      .returning({ id: question.id });
    const sesi = await db
      .insert(userFlashcardAttempt)
      .values([SISWA, SISWA_LAIN].map((userId) => ({ userId, deadline: new Date() })))
      .returning({ id: userFlashcardAttempt.id });
    await db
      .insert(userFlashcardQuestionAnswer)
      .values(sesi.map(({ id }) => ({ attemptId: id, assignedDate: new Date(), questionId: soal!.id })));
  });

  afterAll(bersihkan);

  test("akun yang pernah Brain Gym bisa dihapus, jawaban siswa lain tetap ada", async () => {
    await db.delete(user).where(eq(user.id, SISWA));

    const sisa = await db
      .select({ userId: userFlashcardAttempt.userId })
      .from(userFlashcardQuestionAnswer)
      .innerJoin(question, eq(question.id, userFlashcardQuestionAnswer.questionId))
      .leftJoin(userFlashcardAttempt, eq(userFlashcardAttempt.id, userFlashcardQuestionAnswer.attemptId))
      .where(eq(question.content, SOAL));
    expect(sisa).toEqual([{ userId: SISWA_LAIN }]);
  });
});

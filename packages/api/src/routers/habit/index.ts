import { db } from "@habitutor/db";
import { contentPracticeAnswer } from "@habitutor/db/schema/content-practice-answer";
import { userFlashcardAttempt } from "@habitutor/db/schema/flashcard";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { logger } from "@habitutor/shared/logger";
import { and, eq, gte, isNull } from "drizzle-orm";
import { authed } from "../../index";
import { programForDay, startOfJakartaDay } from "./day";
import { findNextMaterial, findNextPractice, findNextProgram, findStudiedToday } from "./next";
import { findWeakSubtests } from "./weak-subtests";

/**
 * Status misi habit harian siswa (Brain Gym, materi, latihan kelas, program) dan tujuan berikutnya.
 * GET /habit/today
 */
const today = authed.route({ path: "/habit/today", method: "GET", tags: ["Habit"] }).handler(async ({ context }) => {
  const { id: userId, isPremium, role } = context.session.user;
  const start = startOfJakartaDay(new Date());
  const hasFullAccess = Boolean(isPremium) || isAdminRole(role ?? "user");
  // Saran dari try out hanya tambahan. Kalau gagal dibaca, misi tetap tampil dengan urutan biasa.
  const weakSubtests = await findWeakSubtests(db, userId).catch((error) => {
    logger.error("Failed to read weakest subtests for habit missions", {
      userId,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    return [];
  });

  // Brain Gym dibaca dari percobaan yang dikirim, bukan penanda harian di user yang batas harinya UTC.
  const [brainGym, studied, practice, nextMaterial, nextPractice, nextProgram] = await Promise.all([
    db
      .select({ id: userFlashcardAttempt.id })
      .from(userFlashcardAttempt)
      .where(and(eq(userFlashcardAttempt.userId, userId), gte(userFlashcardAttempt.submittedAt, start)))
      .limit(1),
    findStudiedToday(db, userId, start),
    db
      .select({ questionId: contentPracticeAnswer.questionId })
      .from(contentPracticeAnswer)
      // Hanya percobaan yang masih berjalan, supaya memakai index parsial (user, materi, soal).
      .where(
        and(
          eq(contentPracticeAnswer.userId, userId),
          isNull(contentPracticeAnswer.archivedAt),
          gte(contentPracticeAnswer.answeredAt, start),
        ),
      )
      .limit(1),
    findNextMaterial(db, userId, hasFullAccess, weakSubtests),
    findNextPractice(db, userId, hasFullAccess, weakSubtests),
    findNextProgram(db, userId, hasFullAccess, programForDay(new Date())),
  ]);

  return {
    brainGym: brainGym.length > 0,
    material: studied.material,
    program: studied.programName !== null,
    programName: studied.programName,
    practice: practice.length > 0,
    nextMaterial,
    nextPractice,
    nextProgram,
  };
});

export const habitRouter = { today };

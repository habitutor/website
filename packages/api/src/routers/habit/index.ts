import { db } from "@habitutor/db";
import { contentPracticeAnswer } from "@habitutor/db/schema/content-practice-answer";
import { userFlashcardAttempt } from "@habitutor/db/schema/flashcard";
import { userProgress } from "@habitutor/db/schema/subtest";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { and, eq, gte, isNull, or } from "drizzle-orm";
import { authed } from "../../index";
import { startOfJakartaDay } from "./day";
import { findNextMaterial, findNextPractice } from "./next";

/**
 * Status tiga habit harian siswa (Brain Gym, materi, latihan kelas) dan tujuan berikutnya.
 * GET /habit/today
 */
const today = authed.route({ path: "/habit/today", method: "GET", tags: ["Habit"] }).handler(async ({ context }) => {
  const { id: userId, isPremium, role } = context.session.user;
  const start = startOfJakartaDay(new Date());
  const hasFullAccess = Boolean(isPremium) || isAdminRole(role ?? "user");

  // Brain Gym dibaca dari percobaan yang dikirim, bukan penanda harian di user yang batas harinya UTC.
  const [brainGym, material, practice, nextMaterial, nextPractice] = await Promise.all([
    db
      .select({ id: userFlashcardAttempt.id })
      .from(userFlashcardAttempt)
      .where(and(eq(userFlashcardAttempt.userId, userId), gte(userFlashcardAttempt.submittedAt, start)))
      .limit(1),
    db
      .select({ id: userProgress.id })
      .from(userProgress)
      .where(
        and(
          eq(userProgress.userId, userId),
          or(eq(userProgress.videoCompleted, true), eq(userProgress.noteCompleted, true)),
          gte(userProgress.updatedAt, start),
        ),
      )
      .limit(1),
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
    findNextMaterial(db, userId, hasFullAccess),
    findNextPractice(db, userId, hasFullAccess),
  ]);

  return {
    brainGym: brainGym.length > 0,
    material: material.length > 0,
    practice: practice.length > 0,
    nextMaterial,
    nextPractice,
  };
});

export const habitRouter = { today };

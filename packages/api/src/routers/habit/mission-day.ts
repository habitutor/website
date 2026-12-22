import { type DrizzleDatabase, db as defaultDb } from "@habitutor/db";
import { user } from "@habitutor/db/schema/auth";
import { contentPracticeAnswer } from "@habitutor/db/schema/content-practice-answer";
import { userFlashcardAttempt } from "@habitutor/db/schema/flashcard";
import { habitMissionDay } from "@habitutor/db/schema/habit-mission-day";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { logger } from "@habitutor/shared/logger";
import { and, eq, gte, isNull } from "drizzle-orm";
import { getJakartaDayNumber, getJakartaMonday, grantStreakSave } from "../streak/logic";
import { programForDay, startOfJakartaDay } from "./day";
import { findNextProgram, findStudiedToday } from "./next";

/** Jumlah hari dengan misi lengkap dalam satu minggu (Senin sampai Minggu) untuk dapat satu Streak Save. */
export const BONUS_DAYS_NEEDED = 5;

const DAY_MS = 24 * 60 * 60 * 1000;
const toDateString = (dayNumber: number) => new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);

type SessionUser = { id: string; isPremium?: boolean | null; role?: string | null };

export const hasFullContentAccess = ({ isPremium, role }: SessionUser) =>
  Boolean(isPremium) || isAdminRole(role ?? "user");

/** Misi mana yang sudah dikerjakan hari ini. `programName` adalah kode kelas program yang dibuka, kalau ada. */
export async function getDoneToday(db: DrizzleDatabase, userId: string, start: Date) {
  // Brain Gym dibaca dari percobaan yang dikirim, bukan penanda harian di user yang batas harinya UTC.
  const [brainGym, studied, practice] = await Promise.all([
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
  ]);
  return {
    brainGym: brainGym.length > 0,
    material: studied.material,
    practice: practice.length > 0,
    programName: studied.programName,
  };
}

/**
 * Catat hari ini sebagai hari misi lengkap. Hari ke-5 dalam seminggu memberi satu Streak Save.
 * Aman dipanggil berkali-kali: satu hari hanya tercatat sekali, jadi bonusnya juga hanya sekali.
 */
export async function saveMissionDay(db: DrizzleDatabase, userId: string, now = new Date()) {
  await db.transaction(async (tx) => {
    const day = toDateString(getJakartaDayNumber(now));
    const inserted = await tx
      .insert(habitMissionDay)
      .values({ userId, day })
      .onConflictDoNothing()
      .returning({ day: habitMissionDay.day });
    if (inserted.length === 0) return;

    const week = await tx
      .select({ day: habitMissionDay.day })
      .from(habitMissionDay)
      .where(and(eq(habitMissionDay.userId, userId), gte(habitMissionDay.day, toDateString(getJakartaMonday(now)))));
    if (week.length !== BONUS_DAYS_NEEDED) return;

    const [state] = await tx
      .select({
        streak: user.streak,
        lastStreakAt: user.lastStreakAt,
        streakSaves: user.streakSaves,
        streakSavesUpdatedAt: user.streakSavesUpdatedAt,
      })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    if (!state) return;

    const { next, granted } = grantStreakSave(state, now);
    if (!granted) return;
    await tx.update(user).set(next).where(eq(user.id, userId));
    await tx
      .update(habitMissionDay)
      .set({ saveGranted: true })
      .where(and(eq(habitMissionDay.userId, userId), eq(habitMissionDay.day, day)));
  });
}

export async function getWeeklyBonus(db: DrizzleDatabase, userId: string, now = new Date()) {
  const rows = await db
    .select({ day: habitMissionDay.day, saveGranted: habitMissionDay.saveGranted })
    .from(habitMissionDay)
    .where(and(eq(habitMissionDay.userId, userId), gte(habitMissionDay.day, toDateString(getJakartaMonday(now)))));
  const today = toDateString(getJakartaDayNumber(now));
  const monday = getJakartaMonday(now);
  const counted = new Set(rows.map((row) => row.day));
  return {
    days: rows.length,
    needed: BONUS_DAYS_NEEDED,
    todayCounted: counted.has(today),
    saveGranted: rows.some((row) => row.saveGranted),
    /** Senin sampai Minggu: true kalau semua misi hari itu tuntas. */
    weekDays: Array.from({ length: 7 }, (_, index) => counted.has(toDateString(monday + index))),
  };
}

/**
 * Dipanggil setelah siswa menyelesaikan aktivitas, supaya harinya tercatat walau dashboard tidak dibuka lagi.
 * Panggil setelah streak dicatat. Tidak pernah melempar error: bonus tidak boleh menggagalkan aktivitas utama.
 */
export async function recordMissionDay({
  db = defaultDb,
  sessionUser,
  now = new Date(),
}: {
  db?: DrizzleDatabase;
  sessionUser: SessionUser;
  now?: Date;
}) {
  const userId = sessionUser.id;
  try {
    const done = await getDoneToday(db, userId, startOfJakartaDay(now));
    if (!done.brainGym || !done.material || !done.practice) return;
    // Program hanya wajib kalau ada yang bisa dibuka siswa ini, sama dengan daftar misinya.
    if (
      done.programName === null &&
      (await findNextProgram(db, userId, hasFullContentAccess(sessionUser), programForDay(now)))
    )
      return;
    await saveMissionDay(db, userId, now);
  } catch (error) {
    logger.error("Failed to record habit mission day", {
      userId,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
  }
}

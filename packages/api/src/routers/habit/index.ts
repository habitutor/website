import { db } from "@habitutor/db";
import { logger } from "@habitutor/shared/logger";
import { authed } from "../../index";
import { programForDay, startOfJakartaDay } from "./day";
import { getDoneToday, getWeeklyBonus, hasFullContentAccess, saveMissionDay } from "./mission-day";
import { findNextMaterial, findNextPractice, findNextProgram } from "./next";
import { findWeakSubtests } from "./weak-subtests";

/** Saran try out dan bonus hanya tambahan. Kalau gagal dibaca, misi tetap tampil tanpa bagian itu. */
async function optional<T, F>(label: string, userId: string, fallback: F, run: () => Promise<T>): Promise<T | F> {
  try {
    return await run();
  } catch (error) {
    logger.error(`Failed to load ${label} for habit missions`, {
      userId,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    return fallback;
  }
}

/**
 * Status misi habit harian siswa (Brain Gym, materi, latihan kelas, program), tujuan berikutnya,
 * dan kemajuan bonus Streak Save minggu ini.
 * GET /habit/today
 */
const today = authed.route({ path: "/habit/today", method: "GET", tags: ["Habit"] }).handler(async ({ context }) => {
  const userId = context.session.user.id;
  const now = new Date();
  const hasFullAccess = hasFullContentAccess(context.session.user);
  const weakSubtests = await optional("weakest subtests", userId, [], () => findWeakSubtests(db, userId));

  const [{ programName, ...done }, nextMaterial, nextPractice, nextProgram] = await Promise.all([
    getDoneToday(db, userId, startOfJakartaDay(now)),
    findNextMaterial(db, userId, hasFullAccess, weakSubtests),
    findNextPractice(db, userId, hasFullAccess, weakSubtests),
    findNextProgram(db, userId, hasFullAccess, programForDay(now)),
  ]);
  const program = programName !== null;

  const bonus = await optional("weekly bonus", userId, null, async () => {
    if (done.brainGym && done.material && done.practice && (program || !nextProgram)) {
      await saveMissionDay(db, userId, now);
    }
    return getWeeklyBonus(db, userId, now);
  });

  return { ...done, program, programName, nextMaterial, nextPractice, nextProgram, bonus };
});

export const habitRouter = { today };

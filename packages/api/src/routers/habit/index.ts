import { db } from "@habitutor/db";
import { user } from "@habitutor/db/schema/auth";
import { contentPracticeAnswer } from "@habitutor/db/schema/content-practice-answer";
import { userProgress } from "@habitutor/db/schema/subtest";
import { eq, sql } from "drizzle-orm";
import { authed } from "../../index";
import { startOfJakartaDay } from "./day";

/**
 * Status tiga habit harian siswa (Brain Gym, materi, latihan kelas), dihitung dari data yang sudah ada.
 * GET /habit/today
 */
const today = authed.route({ path: "/habit/today", method: "GET", tags: ["Habit"] }).handler(async ({ context }) => {
  const userId = context.session.user.id;
  const start = startOfJakartaDay(new Date());

  const [row] = await db
    .select({
      brainGym: sql<boolean>`coalesce(${user.lastCompletedFlashcardAt} >= ${start}, false)`,
      material: sql<boolean>`exists (
          select 1 from ${userProgress}
          where ${userProgress.userId} = ${userId}
            and (${userProgress.videoCompleted} or ${userProgress.noteCompleted})
            and ${userProgress.updatedAt} >= ${start}
        )`,
      practice: sql<boolean>`exists (
          select 1 from ${contentPracticeAnswer}
          where ${contentPracticeAnswer.userId} = ${userId} and ${contentPracticeAnswer.answeredAt} >= ${start}
        )`,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  return {
    brainGym: Boolean(row?.brainGym),
    material: Boolean(row?.material),
    practice: Boolean(row?.practice),
  };
});

export const habitRouter = { today };

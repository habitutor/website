import { boolean, date, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { user } from "./auth";

/** Hari (tanggal Jakarta) saat siswa menyelesaikan semua misi harian. Dasar bonus Streak Save mingguan. */
export const habitMissionDay = pgTable(
  "habit_mission_day",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    /** True kalau hari ini yang menghasilkan bonus Streak Save. */
    saveGranted: boolean("save_granted").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

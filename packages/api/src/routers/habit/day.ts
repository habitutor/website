import { getJakartaDayNumber, jakartaDayNumberToDate } from "../streak/logic";

/** Awal hari ini menurut Asia/Jakarta, sama dengan batas hari streak. */
export function startOfJakartaDay(now: Date) {
  return jakartaDayNumberToDate(getJakartaDayNumber(now));
}

/** Kode kelas program habit. Misi program bergiliran satu per hari menurut urutan ini. */
export const HABIT_PROGRAMS = ["LBI", "LBing", "HAB"] as const;

export function programForDay(now: Date) {
  return HABIT_PROGRAMS[getJakartaDayNumber(now) % HABIT_PROGRAMS.length]!;
}

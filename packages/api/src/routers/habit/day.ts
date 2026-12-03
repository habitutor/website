import { getJakartaDayNumber, jakartaDayNumberToDate } from "../streak/logic";

/** Awal hari ini menurut Asia/Jakarta, sama dengan batas hari streak. */
export function startOfJakartaDay(now: Date) {
  return jakartaDayNumberToDate(getJakartaDayNumber(now));
}

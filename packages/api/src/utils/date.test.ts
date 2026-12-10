import { describe, expect, test } from "bun:test";
import { getStartOfDay } from "@habitutor/shared/date";

// Server berjalan dengan jam UTC, sedangkan siswa hidup di WIB (UTC+7).
// Awal hari harus jam 00.00 WIB = 17.00 UTC hari sebelumnya, apa pun zona waktu servernya.
const startOf = (iso: string) => getStartOfDay(new Date(iso)).toISOString();

describe("getStartOfDay", () => {
  test("returns 00.00 WIB for a time in the WIB afternoon", () => {
    expect(startOf("2026-12-10T07:00:00.000Z")).toBe("2026-12-09T17:00:00.000Z");
  });

  test("a student at 01.30 WIB is already on the new day", () => {
    // 01.30 WIB tanggal 4 = 18.30 UTC tanggal 3. Dulu dihitung masih tanggal 3.
    expect(startOf("2026-12-03T18:30:00.000Z")).toBe("2026-12-03T17:00:00.000Z");
  });

  test("23.59 WIB still belongs to that day, 00.00 WIB starts the next", () => {
    expect(startOf("2026-12-03T16:59:59.999Z")).toBe("2026-12-02T17:00:00.000Z");
    expect(startOf("2026-12-03T17:00:00.000Z")).toBe("2026-12-03T17:00:00.000Z");
  });

  test("crosses the year boundary in WIB", () => {
    expect(startOf("2026-12-31T17:30:00.000Z")).toBe("2026-12-31T17:00:00.000Z");
  });

  test("does not modify the original date and defaults to now", () => {
    const original = new Date("2026-12-10T07:00:00.000Z");
    getStartOfDay(original);
    expect(original.toISOString()).toBe("2026-12-10T07:00:00.000Z");
    expect(getStartOfDay().getTime()).toBeLessThanOrEqual(Date.now());
    expect(Date.now() - getStartOfDay().getTime()).toBeLessThan(24 * 60 * 60 * 1000);
  });
});

import { describe, expect, test } from "bun:test";
import { programForDay, startOfJakartaDay } from "./day";

describe("startOfJakartaDay", () => {
  test("23:59 WIB still belongs to that Jakarta day", () => {
    expect(startOfJakartaDay(new Date("2026-12-03T16:59:00Z")).toISOString()).toBe("2026-12-02T17:00:00.000Z");
  });

  test("midnight WIB starts a new day", () => {
    expect(startOfJakartaDay(new Date("2026-12-03T17:00:00Z")).toISOString()).toBe("2026-12-03T17:00:00.000Z");
  });
});

describe("programForDay", () => {
  test("rotates through the three habit programs, one per Jakarta day", () => {
    const week = [0, 1, 2, 3].map((offset) => programForDay(new Date(Date.UTC(2026, 11, 5 + offset, 5))));
    expect(new Set(week.slice(0, 3))).toEqual(new Set(["LBI", "LBing", "HAB"]));
    expect(week[3]).toBe(week[0]!);
  });

  test("changes at midnight WIB, not at midnight UTC", () => {
    expect(programForDay(new Date("2026-12-05T16:59:00Z"))).not.toBe(programForDay(new Date("2026-12-05T17:00:00Z")));
  });
});

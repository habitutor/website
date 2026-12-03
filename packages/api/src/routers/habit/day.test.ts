import { describe, expect, test } from "bun:test";
import { startOfJakartaDay } from "./day";

describe("startOfJakartaDay", () => {
  test("23:59 WIB still belongs to that Jakarta day", () => {
    expect(startOfJakartaDay(new Date("2026-12-03T16:59:00Z")).toISOString()).toBe("2026-12-02T17:00:00.000Z");
  });

  test("midnight WIB starts a new day", () => {
    expect(startOfJakartaDay(new Date("2026-12-03T17:00:00Z")).toISOString()).toBe("2026-12-03T17:00:00.000Z");
  });
});

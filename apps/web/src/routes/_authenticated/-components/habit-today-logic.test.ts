import { describe, expect, test } from "bun:test";
import { habitItems, jakartaWeekdayIndex } from "./habit-today-logic";

const status = { brainGym: true, material: false, practice: false };
const recent = (patch: Record<string, unknown> = {}) => ({
  contentId: 76,
  contentTitle: "Video Pembahasan PU 7",
  subtestShortName: "pu",
  hasVideo: true,
  hasNote: false,
  hasPracticeQuestions: true,
  ...patch,
});

describe("habitItems", () => {
  test("lists Brain Gym, material and practice in order, mirroring today's status", () => {
    const items = habitItems(status, recent());
    expect(items.map((item) => [item.key, item.done])).toEqual([
      ["brainGym", true],
      ["material", false],
      ["practice", false],
    ]);
    expect(items[0]!.to).toBe("/dashboard/flashcard");
  });

  test("points material and practice to the last opened material", () => {
    const [, material, practice] = habitItems(status, recent());
    expect(material!.to).toBe("/classes/pu/76/video");
    expect(material!.hint).toBe("Video Pembahasan PU 7");
    expect(practice!.to).toBe("/classes/pu/76/latihan-soal");
  });

  test("opens the notes when the material has no video", () => {
    expect(habitItems(status, recent({ hasVideo: false, hasNote: true }))[1]!.to).toBe("/classes/pu/76/notes");
  });

  test("sends practice to the class page when that material has no practice", () => {
    expect(habitItems(status, recent({ hasPracticeQuestions: false }))[2]!.to).toBe("/classes/pu");
  });

  test("falls back to the class list without a recent material", () => {
    const [, material, practice] = habitItems(status, undefined);
    expect([material!.to, practice!.to]).toEqual(["/classes", "/classes"]);
    expect(material!.hint).toBeUndefined();
  });
});

describe("jakartaWeekdayIndex", () => {
  test("counts Monday as 0 and follows the Jakarta date, not UTC", () => {
    // Rabu 23:59 WIB, lalu Kamis 00:00 WIB.
    expect(jakartaWeekdayIndex(new Date("2026-12-02T16:59:00Z"))).toBe(2);
    expect(jakartaWeekdayIndex(new Date("2026-12-02T17:00:00Z"))).toBe(3);
  });

  test("puts Sunday last", () => {
    expect(jakartaWeekdayIndex(new Date("2026-12-06T05:00:00Z"))).toBe(6);
  });
});

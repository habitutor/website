import { describe, expect, test } from "bun:test";
import { bonusMessage, habitItems, jakartaWeekdayIndex } from "./habit-today-logic";

const target = (patch: Record<string, unknown> = {}) => ({
  contentId: 76,
  title: "Video Pembahasan PU 7",
  shortName: "pu",
  hasVideo: true,
  review: false,
  ...patch,
});
const data = (patch: Record<string, unknown> = {}) => ({
  brainGym: false,
  material: false,
  practice: false,
  program: false,
  nextProgram: target({ contentId: 3, title: "Reading Habits 2", shortName: "LBI", hasVideo: false }),
  nextMaterial: target(),
  nextPractice: target({ contentId: 80, title: "Latihan PU 8" }),
  ...patch,
});

describe("habitItems", () => {
  test("shows the Brain Gym total score once there is one", () => {
    expect(habitItems(data(), 340)[0]!.hint).toBe("5 soal, total skor 340");
    expect(habitItems(data({ brainGym: true }), 340)[0]!.hint).toBe("Selesai, total skor 340");
    expect(habitItems(data())[0]!.hint).toBe("5 soal, 10 menit");
  });

  test("adds today's program as the fourth mission", () => {
    const program = habitItems(data())[3]!;
    expect([program.label, program.hint, program.to]).toEqual([
      "Reading Habits",
      "Reading Habits 2",
      "/classes/LBI/3/notes",
    ]);
    const done = habitItems(data({ program: true, programName: "LBing" }))[3]!;
    expect([done.label, done.hint, done.done]).toEqual(["Mabok Vocab", "Selesai hari ini", true]);
  });

  test("links a finished program to the program it is named after", () => {
    // Giliran hari ini Reading Habits (LBI), tapi siswa membuka Mabok Vocab.
    expect(habitItems(data({ program: true, programName: "LBing" }))[3]!.to).toBe("/classes/LBing");
    expect(habitItems(data({ program: true, programName: "LBI" }))[3]!.to).toBe("/classes/LBI/3/notes");
  });

  test("names Anti Burnout and marks a repeat", () => {
    const program = habitItems(
      data({ nextProgram: target({ title: "Kenali Burnout", shortName: "HAB", review: true }) }),
    )[3]!;
    expect([program.label, program.hint]).toEqual(["Anti Burnout", "Ulang: Kenali Burnout"]);
  });

  test("leaves the program mission out when there is nothing to open", () => {
    expect(habitItems(data({ nextProgram: null })).map((item) => item.key)).toEqual([
      "brainGym",
      "material",
      "practice",
    ]);
  });

  test("points each habit at the next unfinished thing", () => {
    const [brainGym, material, practice] = habitItems(data());
    expect(brainGym!.to).toBe("/dashboard/flashcard");
    expect([material!.label, material!.hint, material!.to]).toEqual([
      "Belajar 1 materi",
      "Video Pembahasan PU 7",
      "/classes/pu/76/video",
    ]);
    expect([practice!.hint, practice!.to]).toEqual(["Latihan PU 8", "/classes/pu/80/latihan-soal"]);
  });

  test("opens the notes when the next material has no video", () => {
    expect(habitItems(data({ nextMaterial: target({ hasVideo: false }) }))[1]!.to).toBe("/classes/pu/76/notes");
  });

  test("says which weak subtest a mission was picked for, until it is done", () => {
    const focused = {
      nextMaterial: target({ shortName: "PU", focus: "Penalaran Umum" }),
      nextPractice: target({ shortName: "PM", focus: "Penalaran Matematika" }),
    };
    const items = habitItems(data(focused));
    expect(items.map((item) => item.focus)).toEqual([undefined, "PU", "PM", undefined]);
    expect(habitItems(data({ ...focused, material: true }))[1]!.focus).toBeUndefined();
    expect(habitItems(data())[1]!.focus).toBeUndefined();
  });

  test("offers a review once everything is finished", () => {
    const [, material, practice] = habitItems(
      data({ nextMaterial: target({ review: true }), nextPractice: target({ review: true }) }),
    );
    expect(material!.label).toBe("Ulang 1 materi");
    expect(practice!.label).toBe("Ulangi latihan");
    expect(practice!.hint).toBe("Tekan Ulangi di halaman latihan");
  });

  test("marks finished habits and sends a finished Brain Gym to its result", () => {
    const items = habitItems(data({ brainGym: true, material: true, nextMaterial: target({ review: true }) }));
    expect(items.map((item) => item.done)).toEqual([true, true, false, false]);
    expect(items[0]!.to).toBe("/dashboard/flashcard/result");
    expect([items[1]!.label, items[1]!.hint]).toEqual(["Belajar 1 materi", "Selesai hari ini"]);
  });

  test("falls back to the class list without a target", () => {
    const [, material, practice] = habitItems(data({ nextMaterial: null, nextPractice: undefined, nextProgram: null }));
    expect([material!.to, practice!.to]).toEqual(["/classes", "/classes"]);
    expect(material!.hint).toBe("Pilih materi di kelas");
  });
});

describe("bonusMessage", () => {
  const bonus = (patch = {}) => ({ days: 2, needed: 5, todayCounted: false, saveGranted: false, ...patch });
  const [MON, THU, FRI, SUN] = [0, 3, 4, 6];

  test("names the reward while it is still reachable", () => {
    for (const [days, weekday] of [
      [0, MON],
      [2, FRI],
      [4, SUN],
    ] as const)
      expect(bonusMessage(bonus({ days }), weekday)).toBe("dapat 1 pelindung streak");
  });

  test("does not promise a bonus that can no longer be reached", () => {
    // Hari ini sudah tercatat, jadi tinggal Sabtu dan Minggu untuk 3 hari.
    expect(bonusMessage(bonus({ todayCounted: true }), FRI)).toContain("Senin");
    expect(bonusMessage(bonus({ days: 0 }), THU)).toContain("Senin");
  });

  test("tells a granted bonus apart from full saves", () => {
    expect(bonusMessage(bonus({ days: 6, saveGranted: true }), SUN)).toContain("+1");
    expect(bonusMessage(bonus({ days: 5 }), SUN)).toContain("sudah penuh");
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

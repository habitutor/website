import { describe, expect, test } from "bun:test";
import { habitItems } from "./habit-today-logic";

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
  nextMaterial: target(),
  nextPractice: target({ contentId: 80, title: "Latihan PU 8" }),
  ...patch,
});

describe("habitItems", () => {
  test("shows the Brain Gym total score once there is one", () => {
    expect(habitItems(data(), 340)[0]!.hint).toBe("5 soal, total skor 340");
    expect(habitItems(data({ brainGym: true }), 340)[0]!.hint).toBe("Beres, total skor 340");
    expect(habitItems(data(), 0)[0]!.hint).toBe("5 soal, 10 menit");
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
    expect(items.map((item) => item.done)).toEqual([true, true, false]);
    expect(items[0]!.to).toBe("/dashboard/flashcard/result");
    expect([items[1]!.label, items[1]!.hint]).toEqual(["Belajar 1 materi", "Beres hari ini"]);
  });

  test("falls back to the class list without a target", () => {
    const [, material, practice] = habitItems(data({ nextMaterial: null, nextPractice: undefined }));
    expect([material!.to, practice!.to]).toEqual(["/classes", "/classes"]);
    expect(material!.hint).toBe("Pilih materi di kelas");
  });
});

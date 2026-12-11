import { describe, expect, test } from "bun:test";
import { formatScore, inviteContent, streakCardContent, tryoutCardContent, wrapText } from "./share-card-content";

describe("formatScore", () => {
  test("keeps whole numbers and uses a comma for decimals", () => {
    expect(formatScore(687)).toBe("687");
    expect(formatScore(612.456)).toBe("612,5");
    expect(formatScore(0)).toBe("0");
  });
});

describe("tryoutCardContent", () => {
  test("shows the total and only the best subtest", () => {
    expect(
      tryoutCardContent({
        totalSkor: 687.25,
        subtes: [
          { namaSubtes: "Penalaran Umum", skor: 720 },
          { namaSubtes: "Pengetahuan Kuantitatif", skor: 410 },
        ],
      }),
    ).toEqual({ lead: "Skor Try Out-ku", value: "687,3", badge: "Jago di Penalaran Umum: 720" });
  });

  test("works without subtests", () => {
    expect(tryoutCardContent({ totalSkor: 500, subtes: [] })).toEqual({
      lead: "Skor Try Out-ku",
      value: "500",
      badge: null,
    });
  });
});

describe("streakCardContent", () => {
  test("labels study and Brain Gym streaks differently", () => {
    expect(streakCardContent(12, "belajar")).toEqual({
      lead: "Streak belajarku",
      value: "12",
      badge: "hari beruntun tanpa bolong",
    });
    expect(streakCardContent(5, "braingym")).toEqual({
      lead: "Streak Brain Gym-ku",
      value: "5",
      badge: "hari Brain Gym beruntun",
    });
  });
});

describe("inviteContent", () => {
  test("uses the student's code and the current discount", () => {
    expect(inviteContent("SAIRA15", 15)).toEqual({
      headline: "Belajar SNBT bareng aku di Habitutor!",
      offer: "Coba juga, diskon 15% pakai kodeku",
      code: "SAIRA15",
      link: "habitutor.id/r/SAIRA15",
    });
  });

  test("still invites when the code is unavailable", () => {
    expect(inviteContent(null, 15)).toEqual({
      headline: "Belajar SNBT bareng aku di Habitutor!",
      offer: null,
      code: null,
      link: "habitutor.id",
    });
  });

  test("encodes unusual codes in the link", () => {
    expect(inviteContent("A B", 10).link).toBe("habitutor.id/r/A%20B");
  });
});

describe("wrapText", () => {
  const measure = (text: string) => text.length * 10;

  test("breaks on spaces to fit the width", () => {
    expect(wrapText(measure, "Try Out UTBK Akbar Nasional 3", 120, 3)).toEqual(["Try Out UTBK", "Akbar", "Nasional 3"]);
  });

  test("adds an ellipsis when lines run out", () => {
    expect(wrapText(measure, "satu dua tiga empat lima enam", 90, 2)).toEqual(["satu dua", "tiga…"]);
  });

  test("keeps a single long word on its own line", () => {
    expect(wrapText(measure, "Penalaranumumsekali", 50, 2)).toEqual(["Penalaranumumsekali"]);
  });
});

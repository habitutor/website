import { describe, expect, test } from "bun:test";
import {
  dashboardAction,
  filterItems,
  answerIds,
  isCorrectPick,
  isMastered,
  parseMastered,
  parseTried,
  practiceOrder,
  previewText,
  pruneMastered,
  sourceCounts,
  subtestsOf,
  togglePick,
  weakestSubtest,
} from "./wrong-logic";

const item = (
  key: string,
  source: "tryout" | "kelas" | "brainGym" | "paket",
  subtest: string | null,
  answeredAt = "2026-12-01T00:00:00.000Z",
) => ({ key, source, subtest, answeredAt });
const items = [
  item("t:1", "tryout", "Penalaran Umum"),
  item("q:2", "brainGym", null),
  item("q:3", "kelas", "Pengetahuan Kuantitatif", "2026-12-05T00:00:00.000Z"),
  item("q:4", "kelas", "Penalaran Umum"),
];
const at = (iso: string) => new Date(iso).getTime();
// q:4 dikuasai untuk jawaban salahnya yang sekarang; q:3 dikuasai sebelum siswa salah lagi tanggal 5.
const mastered = new Map([
  ["q:4", at("2026-12-01T00:00:00.000Z")],
  ["q:3", at("2026-12-02T00:00:00.000Z")],
]);

describe("isMastered", () => {
  test("holds only for the wrong answer that was fixed, not a newer one", () => {
    expect(isMastered(items[3], mastered)).toBe(true);
    expect(isMastered(items[2], mastered)).toBe(false);
    expect(isMastered(items[0], mastered)).toBe(false);
  });
});

describe("filterItems", () => {
  test("splits mastered from the rest and applies source and subtest filters", () => {
    const keys = (options: Parameters<typeof filterItems>[1]) => filterItems(items, options).map((i) => i.key);
    expect(keys({ source: "all", subtest: "all", mastered, tab: "todo" })).toEqual(["t:1", "q:2", "q:3"]);
    expect(keys({ source: "all", subtest: "all", mastered, tab: "done" })).toEqual(["q:4"]);
    expect(keys({ source: "kelas", subtest: "all", mastered, tab: "todo" })).toEqual(["q:3"]);
    expect(keys({ source: "all", subtest: "Penalaran Umum", mastered, tab: "todo" })).toEqual(["t:1"]);
  });
});

describe("sourceCounts", () => {
  test("counts questions not yet mastered per source", () => {
    expect(sourceCounts(items, mastered)).toEqual({ all: 3, tryout: 1, kelas: 1, brainGym: 1, paket: 0 });
  });
});

describe("pruneMastered", () => {
  test("drops marks for questions that left the list or were answered wrong again", () => {
    const stored = new Map([...mastered, ["q:99", at("2026-12-01T00:00:00.000Z")]]);
    expect([...pruneMastered(stored, items)]).toEqual([["q:4", at("2026-12-01T00:00:00.000Z")]]);
  });
});

describe("subtestsOf", () => {
  test("lists known subtests once, sorted", () => {
    expect(subtestsOf(items)).toEqual(["Penalaran Umum", "Pengetahuan Kuantitatif"]);
  });
});

describe("parseMastered", () => {
  test("reads stored marks and ignores anything broken", () => {
    expect([...parseMastered('{"q:1":5,"t:2":7,"x":"y"}')]).toEqual([
      ["q:1", 5],
      ["t:2", 7],
    ]);
    expect([...parseMastered('["q:1"]')]).toEqual([]);
    expect([...parseMastered("rusak")]).toEqual([]);
    expect([...parseMastered(null)]).toEqual([]);
  });
});

describe("previewText", () => {
  test("flattens a Tiptap document or plain text into one line", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Jika semua" },
            { type: "text", text: " A adalah B" },
          ],
        },
        { type: "paragraph", content: [{ type: "text", text: "maka..." }] },
      ],
    };
    expect(previewText({ doc })).toBe("Jika semua A adalah B maka...");
    expect(previewText({ text: "Baris satu\nbaris dua" })).toBe("Baris satu baris dua");
  });
});

describe("weakestSubtest", () => {
  test("picks the subtest with the most open questions", () => {
    expect(weakestSubtest(items, new Map())).toEqual({ subtest: "Penalaran Umum", keys: ["t:1", "q:4"] });
  });

  test("says nothing when no subtest has at least two open questions", () => {
    expect(weakestSubtest(items, mastered)).toBeNull();
    expect(weakestSubtest([], new Map())).toBeNull();
  });
});

describe("togglePick", () => {
  test("replaces the choice for single answers and toggles for multiple answers", () => {
    expect(togglePick(["a"], "b", false)).toEqual(["b"]);
    expect(togglePick(["a"], "b", true)).toEqual(["a", "b"]);
    expect(togglePick(["a", "b"], "a", true)).toEqual(["b"]);
  });
});

describe("isCorrectPick", () => {
  test("needs exactly the correct set, in any order", () => {
    expect(isCorrectPick(["c", "a"], ["a", "c"])).toBe(true);
    expect(isCorrectPick(["a"], ["a", "c"])).toBe(false);
    expect(isCorrectPick(["a", "b", "c"], ["a", "c"])).toBe(false);
    expect(isCorrectPick([], [])).toBe(false);
  });
});

describe("answerIds", () => {
  test("falls back to the single id fields sent by an older API", () => {
    expect(answerIds({ correctId: "a", chosenId: "b" })).toEqual({ correct: ["a"], chosen: ["b"] });
    expect(answerIds({ correctId: "a", chosenId: "b", correctIds: ["a", "c"], chosenIds: ["b", "d"] })).toEqual({
      correct: ["a", "c"],
      chosen: ["b", "d"],
    });
  });
});

describe("practiceOrder", () => {
  test("puts questions already tried today at the back, keeping the rest in order", () => {
    expect(practiceOrder(["a", "b", "c", "d"], new Set(["a", "c"]))).toEqual(["b", "d", "a", "c"]);
  });

  test("keeps the order when nothing was tried today", () => {
    expect(practiceOrder(["a", "b"], new Set())).toEqual(["a", "b"]);
  });
});

describe("parseTried", () => {
  test("remembers today's tries and forgets them the next day", () => {
    const raw = JSON.stringify({ day: "2026-12-22", keys: ["a", "b"] });
    expect([...parseTried(raw, "2026-12-22")]).toEqual(["a", "b"]);
    expect(parseTried(raw, "2026-12-23").size).toBe(0);
  });

  test("ignores missing or broken data", () => {
    expect(parseTried(null, "2026-12-22").size).toBe(0);
    expect(parseTried("{rusak", "2026-12-22").size).toBe(0);
    expect(parseTried(JSON.stringify({ day: "2026-12-22", keys: "a" }), "2026-12-22").size).toBe(0);
  });
});

describe("dashboardAction", () => {
  test("offers a short set when there are questions left", () => {
    expect(dashboardAction({ open: 40, locked: false })).toEqual({ label: "Latihan 5 soal", start: true });
    expect(dashboardAction({ open: 3, locked: false })).toEqual({ label: "Latihan 3 soal", start: true });
  });

  test("does not offer practice that cannot start", () => {
    expect(dashboardAction({ open: 0, locked: false })).toEqual({ label: "Lihat", start: false });
    expect(dashboardAction({ open: 12, locked: true })).toEqual({ label: "Premium", start: false });
  });
});

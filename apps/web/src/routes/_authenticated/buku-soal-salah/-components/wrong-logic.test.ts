import { describe, expect, test } from "bun:test";
import { filterItems, parseMastered, previewText, sourceCounts, subtestsOf } from "./wrong-logic";

const item = (key: string, source: "tryout" | "kelas" | "brainGym" | "paket", subtest: string | null) => ({
  key,
  source,
  subtest,
});
const items = [
  item("t:1", "tryout", "Penalaran Umum"),
  item("q:2", "brainGym", null),
  item("q:3", "kelas", "Pengetahuan Kuantitatif"),
  item("q:4", "kelas", "Penalaran Umum"),
];

describe("filterItems", () => {
  test("splits mastered from the rest and applies source and subtest filters", () => {
    const mastered = new Set(["q:4"]);
    expect(filterItems(items, { source: "all", subtest: "all", mastered, tab: "todo" }).map((i) => i.key)).toEqual([
      "t:1",
      "q:2",
      "q:3",
    ]);
    expect(filterItems(items, { source: "all", subtest: "all", mastered, tab: "done" }).map((i) => i.key)).toEqual([
      "q:4",
    ]);
    expect(filterItems(items, { source: "kelas", subtest: "all", mastered, tab: "todo" }).map((i) => i.key)).toEqual([
      "q:3",
    ]);
    expect(
      filterItems(items, { source: "all", subtest: "Penalaran Umum", mastered, tab: "todo" }).map((i) => i.key),
    ).toEqual(["t:1"]);
  });
});

describe("sourceCounts", () => {
  test("counts questions not yet mastered per source", () => {
    expect(sourceCounts(items, new Set(["q:4"]))).toEqual({ all: 3, tryout: 1, kelas: 1, brainGym: 1, paket: 0 });
  });
});

describe("subtestsOf", () => {
  test("lists known subtests once, sorted", () => {
    expect(subtestsOf(items)).toEqual(["Penalaran Umum", "Pengetahuan Kuantitatif"]);
  });
});

describe("parseMastered", () => {
  test("reads a stored list and ignores anything broken", () => {
    expect([...parseMastered('["q:1","t:2"]')]).toEqual(["q:1", "t:2"]);
    expect([...parseMastered("rusak")]).toEqual([]);
    expect([...parseMastered('{"a":1}')]).toEqual([]);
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

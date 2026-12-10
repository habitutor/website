import { describe, expect, test } from "bun:test";
import { pickWrong, type AnswerRow } from "./logic";

const row = (patch: Partial<AnswerRow>): AnswerRow => ({
  key: "q:1",
  source: "kelas",
  sourceName: "Latihan kelas: Silogisme",
  subtest: "Penalaran Umum",
  correct: false,
  answeredAt: new Date("2026-12-01T10:00:00Z"),
  ...patch,
});

describe("pickWrong", () => {
  test("keeps a question only when its latest answer is wrong", () => {
    const rows = [
      row({ key: "q:1", correct: false, answeredAt: new Date("2026-12-01T10:00:00Z") }),
      row({ key: "q:1", source: "brainGym", correct: true, answeredAt: new Date("2026-12-02T10:00:00Z") }),
      row({ key: "q:2", correct: true, answeredAt: new Date("2026-12-01T10:00:00Z") }),
      row({ key: "q:2", source: "paket", correct: false, answeredAt: new Date("2026-12-03T10:00:00Z") }),
    ];
    expect(pickWrong(rows).map((r) => [r.key, r.source])).toEqual([["q:2", "paket"]]);
  });

  test("sorts newest first and caps the list", () => {
    const rows = [1, 2, 3].map((n) =>
      row({ key: `t:${n}`, source: "tryout", answeredAt: new Date(Date.UTC(2026, 11, n)) }),
    );
    expect(pickWrong(rows).map((r) => r.key)).toEqual(["t:3", "t:2", "t:1"]);
    expect(pickWrong(rows, 2).map((r) => r.key)).toEqual(["t:3", "t:2"]);
  });

  test("returns nothing for no answers", () => {
    expect(pickWrong([])).toEqual([]);
  });
});

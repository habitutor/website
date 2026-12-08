import { describe, expect, test } from "bun:test";
import { buildCards, formatClock, missingMeanings, reviewQueue, splitVocab, timerFor } from "./study-logic";

const p = (text?: string) => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
const doc = (...content: unknown[]) => ({ type: "doc", content });

describe("splitVocab", () => {
  test("turns each run of bullet words into its own section, in place", () => {
    const segments = splitVocab(
      doc(
        p("Teks satu"),
        p("Vocabulary Check"),
        p("● Offering :"),
        p("● Crash : jatuh"),
        p(),
        p("●Gap : "),
        p("Teks dua"),
        p("● Prevalent:"),
        p("● Deputy ;"),
        p("● Proliferated"),
      ),
    );
    expect(segments.map((s) => s.type)).toEqual(["content", "vocab", "content", "vocab"]);
    const [, first, , second] = segments;
    expect(first!.type === "vocab" && first.entries).toEqual([
      { term: "Offering", meaning: "" },
      { term: "Crash", meaning: "jatuh" },
      { term: "Gap", meaning: "" },
    ]);
    expect(second!.type === "vocab" && second.entries.map((e) => e.term)).toEqual([
      "Prevalent",
      "Deputy",
      "Proliferated",
    ]);
  });

  test("reads numbered word lines too, but not numbered sentences or questions", () => {
    const segments = splitVocab(doc(p("10. Respiratory : "), p("11. Encouraged : "), p("12) Amid : di tengah")));
    expect(segments[0]!.type === "vocab" && segments[0].entries).toEqual([
      { term: "Respiratory", meaning: "" },
      { term: "Encouraged", meaning: "" },
      { term: "Amid", meaning: "di tengah" },
    ]);
    expect(
      splitVocab(doc(p("1. Bacalah teksnya"), p("2. Jawab soalnya"), p("3. Kirim jawaban"))).map((x) => x.type),
    ).toEqual(["content"]);
  });

  test("reads a bullet list that follows a Vocabulary Check heading", () => {
    const item = (text: string) => ({ type: "listItem", content: [p(text)] });
    const segments = splitVocab(
      doc(p("Vocabulary Check"), { type: "bulletList", content: [item("seeds:"), item("infant:"), item("wheat:")] }),
    );
    expect(segments[1]!.type === "vocab" && segments[1].entries.map((e) => e.term)).toEqual([
      "seeds",
      "infant",
      "wheat",
    ]);
  });

  test("leaves questionnaires, long bullets and short runs as normal text", () => {
    const segments = splitVocab(
      doc(
        p("● I try to put off making decisions"),
        p("● I have a hard time planning my free time"),
        p(
          "● Gaining practical experience: Many of the students found that work placements and internships increased their enthusiasm for their academic studies.",
        ),
        p("● Satu:"),
        p("● Dua:"),
      ),
    );
    expect(segments.map((s) => s.type)).toEqual(["content"]);
  });

  test("returns nothing for content that is not a document", () => {
    expect(splitVocab(null)).toEqual([]);
    expect(splitVocab("teks")).toEqual([]);
  });
});

describe("buildCards", () => {
  test("uses the meaning written in the note, once per word, and reports the rest", () => {
    const { cards, missing } = buildCards([
      { term: "Crash", meaning: "jatuh" },
      { term: "crash", meaning: "tabrakan" },
      { term: "Offering", meaning: "" },
    ]);
    expect(cards).toEqual([{ term: "Crash", meaning: "jatuh" }]);
    expect(missing).toEqual(["Offering"]);
  });
});

describe("missingMeanings", () => {
  test("lists vocabulary words still without a meaning, ignoring ordinary text", () => {
    expect(
      missingMeanings(
        doc(
          p("Vocabulary Check"),
          p("● Grandiose : megah"),
          p("● Upstart :"),
          p("1. Fodder : "),
          p("● Cocky :"),
          p("Teks biasa"),
        ),
      ),
    ).toEqual(["Upstart", "Fodder", "Cocky"]);
    expect(missingMeanings(doc(p("● Satu : a"), p("● Dua : b"), p("● Tiga : c")))).toEqual([]);
    expect(missingMeanings(null)).toEqual([]);
  });
});

describe("reviewQueue", () => {
  test("drops a known word and sends an unknown one to the back", () => {
    expect(reviewQueue([0, 1, 2], true)).toEqual([1, 2]);
    expect(reviewQueue([0, 1, 2], false)).toEqual([1, 2, 0]);
    expect(reviewQueue([], false)).toEqual([]);
  });
});

describe("timer", () => {
  test("gives Mabok Vocab 50 minutes and Reading Habits a stopwatch", () => {
    expect(timerFor("Mabok Vocab 7")).toEqual({ limit: 3000 });
    expect(timerFor("Reading Habits 2")).toEqual({ limit: null });
    expect(timerFor("Ide Pokok Paragraf")).toBeNull();
  });

  test("formats seconds as minutes and seconds", () => {
    expect(formatClock(3000)).toBe("50:00");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(-3)).toBe("00:00");
  });
});

import { describe, expect, test } from "bun:test";
import { areLetterOnlyOptions } from "./option-labels";

const options = (...contents: string[]) => contents.map((content, i) => ({ code: "ABCDE"[i]!, content }));
const tiptap = (...nodes: unknown[]) =>
  JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: nodes }] });

describe("areLetterOnlyOptions", () => {
  test.each([
    ["bare letters", ["A", "B", "C"]],
    ["letters with punctuation", ["A.", "B)", "(C)", "D:", " e. "]],
    ["a lone dot, as typed by admins", [".", ".", ".", ".", "."]],
    ["other filler marks and empty options", ["-", "…", "", " . ", "E."]],
    ["Tiptap JSON holding only a dot", [tiptap({ type: "text", text: "." }), tiptap({ type: "text", text: "." })]],
    [
      "Tiptap JSON holding only the letter",
      [tiptap({ type: "text", text: "A." }), tiptap({ type: "text", text: "B." })],
    ],
  ])("detects %s", (_, contents) => {
    expect(areLetterOnlyOptions(options(...contents))).toBe(true);
  });

  test.each([
    ["real answer text", ["A. Jakarta", "B. Bandung"]],
    ["one option with text among letters", ["A.", "B.", "Semua benar"]],
    ["a letter that is the answer, not its label", ["B", "A"]],
    ["numbers", ["1", "2"]],
    ["signs that can be real answers", ["+", "<", ">", "="]],
    ["a negative number", ["-1", "-2"]],
    ["dots mixed with real text", [".", "Semua benar"]],
    ["an image option", [tiptap({ type: "text", text: "A." }, { type: "image", attrs: { src: "x.png" } }), "B."]],
    ["broken JSON", ["{A", "B"]],
  ])("keeps the full list for %s", (_, contents) => {
    expect(areLetterOnlyOptions(options(...contents))).toBe(false);
  });

  test("needs at least one option", () => {
    expect(areLetterOnlyOptions([])).toBe(false);
  });
});

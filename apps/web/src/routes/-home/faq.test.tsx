import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DATA } from "./data";
import { FAQ } from "./faq";

describe("FAQ server-rendered HTML", () => {
  const html = renderToStaticMarkup(<FAQ />);

  test("contains every answer, including the closed ones", () => {
    for (const item of DATA.faq) expect(html).toContain(item.answer);
  });

  test("only closed answers are inert, so keyboard and screen readers skip them", () => {
    expect(html.match(/ inert=""/g)).toHaveLength(DATA.faq.length - 1);
  });

  test("each question button points at its own answer panel", () => {
    const controlled = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);

    expect(new Set(controlled).size).toBe(DATA.faq.length);
    for (const id of controlled) expect(html).toContain(`id="${id}"`);
  });
});

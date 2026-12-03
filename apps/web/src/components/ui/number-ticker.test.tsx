import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { NumberTicker } from "./number-ticker";

// renderToStaticMarkup menghasilkan HTML mentah tanpa JavaScript di browser.
// Ini yang dilihat crawler Google dan pengunjung yang scriptnya belum jalan.
describe("NumberTicker server-rendered HTML", () => {
  test("shows the real value, not the animation start value", () => {
    const html = renderToStaticMarkup(<NumberTicker value={60} />);

    expect(html).toContain(">60<");
    expect(html).not.toContain(">0<");
  });

  test("ignores a custom start value in the server HTML", () => {
    expect(renderToStaticMarkup(<NumberTicker value={60} startValue={25} />)).toContain(">60<");
  });

  test("formats large values with Indonesian thousand separators", () => {
    expect(renderToStaticMarkup(<NumberTicker value={20000} />)).toContain(">20.000<");
  });

  test("respects decimal places", () => {
    expect(renderToStaticMarkup(<NumberTicker value={4.5} decimalPlaces={1} />)).toContain(">4,5<");
  });

  test("passes className and other span props through", () => {
    const html = renderToStaticMarkup(<NumberTicker value={7} className="text-red-500" data-testid="ticker" />);

    expect(html).toContain("text-red-500");
    expect(html).toContain('data-testid="ticker"');
  });
});

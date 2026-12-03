import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CountUp } from "./motion-bits";

describe("CountUp server-rendered HTML", () => {
  test("shows the real number so crawlers and slow phones never see 0", () => {
    expect(renderToStaticMarkup(<CountUp to={20000} suffix="+" />)).toContain("20.000+");
  });

  test("keeps prefix and suffix around the real number", () => {
    expect(renderToStaticMarkup(<CountUp to={150000} prefix="Rp" />)).toContain("Rp150.000");
  });

  test("a real zero is still shown as zero", () => {
    expect(renderToStaticMarkup(<CountUp to={0} />)).toContain(">0<");
  });
});

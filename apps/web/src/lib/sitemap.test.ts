import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const readPublic = (name: string) => readFileSync(new URL(`../../public/${name}`, import.meta.url), "utf8");

const sitemapPaths = [...readPublic("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(
  (match) => new URL(match[1] ?? "").pathname,
);
const disallowed = [...readPublic("robots.txt").matchAll(/^Disallow:\s*(\S+)/gm)].map((match) => match[1] ?? "");

describe("sitemap.xml", () => {
  test("lists the public sales pages", () => {
    expect(sitemapPaths).toEqual(expect.arrayContaining(["/", "/home-premium", "/ptntour"]));
  });

  test("never lists a page that robots.txt tells crawlers to skip", () => {
    expect(sitemapPaths.filter((path) => disallowed.some((rule) => path.startsWith(rule)))).toEqual([]);
  });

  test("does not list the /pricing page, which does not exist", () => {
    expect(sitemapPaths).not.toContain("/pricing");
  });
});

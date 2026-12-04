import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const baca = (nama: string) => readFileSync(new URL(`./${nama}.tsx`, import.meta.url), "utf8");

describe("tombol ajakan daftar di landing page", () => {
  test.each(["hero", "statistics", "testimonial", "call-to-action"])("%s memakai label utama yang sama", (nama) => {
    expect(baca(nama)).toContain("Mulai Belajar Sekarang");
  });
});

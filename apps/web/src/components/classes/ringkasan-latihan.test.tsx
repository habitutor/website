import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { RingkasanLatihan } from "./ringkasan-latihan";

const teks = (benar: number, total: number) =>
  renderToStaticMarkup(<RingkasanLatihan benar={benar} total={total} />)
    .replaceAll("<!-- -->", "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

describe("RingkasanLatihan", () => {
  test("menampilkan jumlah benar, total, dan persentase", () => {
    expect(teks(7, 10)).toContain("7 dari 10 benar");
    expect(teks(7, 10)).toContain("70");
  });

  test("persentase dibulatkan", () => {
    expect(teks(2, 3)).toContain("67");
  });

  test("semua benar dipuji", () => {
    expect(teks(5, 5)).toContain("Semua benar");
  });

  test("hasil rendah diarahkan ke pembahasan, tanpa menghakimi", () => {
    expect(teks(1, 10)).toContain("pembahasan");
  });

  test("diumumkan ke pembaca layar", () => {
    expect(renderToStaticMarkup(<RingkasanLatihan benar={1} total={2} />)).toContain('role="status"');
  });

  test("tanpa soal tidak menampilkan apa pun", () => {
    expect(renderToStaticMarkup(<RingkasanLatihan benar={0} total={0} />)).toBe("");
  });
});

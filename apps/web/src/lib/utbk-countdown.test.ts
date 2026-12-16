import { describe, expect, test } from "bun:test";
import { awalHariUtbk, TARGET_UTBK, tanggalUtbkTeks } from "./utbk-countdown";

const target = { tanggal: "2027-04-21", perkiraan: true };

describe("awalHariUtbk", () => {
  test("hari pertama UTBK dimulai jam 00.00 WIB", () => {
    expect(new Date(awalHariUtbk(target)).toISOString()).toBe("2027-04-20T17:00:00.000Z");
  });
});

describe("tanggalUtbkTeks", () => {
  test("menulis tanggal dengan nama bulan Indonesia", () => {
    expect(tanggalUtbkTeks(target)).toBe("21 April 2027");
    expect(tanggalUtbkTeks({ tanggal: "2027-05-03", perkiraan: false })).toBe("3 Mei 2027");
  });
});

describe("TARGET_UTBK", () => {
  test("memakai hari pertama UTBK dari jadwal resmi SNPMB", () => {
    expect(TARGET_UTBK).toEqual({ tanggal: "2027-04-20", perkiraan: false });
  });
});

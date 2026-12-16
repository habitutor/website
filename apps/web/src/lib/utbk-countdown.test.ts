import { describe, expect, test } from "bun:test";
import { awalHariUtbk, TARGET_UTBK, tahapUtbk, tanggalUtbkTeks } from "./utbk-countdown";

const target = { tanggal: "2027-04-21", terakhir: "2027-04-30", perkiraan: true };

describe("awalHariUtbk", () => {
  test("hari pertama UTBK dimulai jam 00.00 WIB", () => {
    expect(new Date(awalHariUtbk(target)).toISOString()).toBe("2027-04-20T17:00:00.000Z");
  });
});

describe("tanggalUtbkTeks", () => {
  test("menulis tanggal dengan nama bulan Indonesia", () => {
    expect(tanggalUtbkTeks(target)).toBe("21 April 2027");
    expect(tanggalUtbkTeks({ ...target, tanggal: "2027-05-03" })).toBe("3 Mei 2027");
  });
});

describe("TARGET_UTBK", () => {
  test("memakai hari pertama UTBK dari jadwal resmi SNPMB", () => {
    expect(TARGET_UTBK).toEqual({ tanggal: "2027-04-20", terakhir: "2027-04-29", perkiraan: false });
  });
});

describe("tahapUtbk", () => {
  const resmi = { tanggal: "2027-04-20", terakhir: "2027-04-29", perkiraan: false };
  test.each([
    ["2027-03-19T23:59:59+07:00", "biasa"],
    ["2027-03-20T00:00:01+07:00", "dekat"],
    ["2027-04-12T00:00:00+07:00", "dekat"],
    ["2027-04-12T00:00:01+07:00", "mingguTerakhir"],
    ["2027-04-19T00:00:00+07:00", "mingguTerakhir"],
    ["2027-04-19T00:00:01+07:00", "besok"],
    ["2027-04-20T00:00:00+07:00", "berlangsung"],
    ["2027-04-29T23:59:59+07:00", "berlangsung"],
    ["2027-04-30T00:00:00+07:00", "selesai"],
  ])("%s masuk tahap %s", (waktu, tahap) => {
    expect(tahapUtbk(new Date(waktu).getTime(), resmi)).toBe(tahap as ReturnType<typeof tahapUtbk>);
  });
});

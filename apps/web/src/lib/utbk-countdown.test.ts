import { describe, expect, test } from "bun:test";
import { hitungMundurUtbk } from "./utbk-countdown";

const target = { tanggal: "2027-04-21", perkiraan: true };

describe("hitungMundurUtbk", () => {
  test("menghitung hari kalender menuju tanggal UTBK", () => {
    const hasil = hitungMundurUtbk(new Date("2026-12-14T03:00:00Z"), target);
    expect(hasil).toEqual({ hari: 128, tanggalTeks: "21 April 2027", perkiraan: true });
  });

  test("hari berganti jam 00.00 WIB, bukan 00.00 UTC", () => {
    // 20 April 2027 17:30 UTC = 21 April 00:30 WIB, sudah hari H.
    expect(hitungMundurUtbk(new Date("2027-04-20T17:30:00Z"), target)?.hari).toBe(0);
    // 20 April 2027 16:30 UTC = 20 April 23:30 WIB, masih H-1.
    expect(hitungMundurUtbk(new Date("2027-04-20T16:30:00Z"), target)?.hari).toBe(1);
  });

  test("setelah tanggal UTBK lewat, hitung mundur disembunyikan", () => {
    expect(hitungMundurUtbk(new Date("2027-04-22T00:00:00Z"), target)).toBeNull();
  });

  test("tanggal resmi tidak diberi label perkiraan", () => {
    const hasil = hitungMundurUtbk(new Date("2027-01-01T00:00:00Z"), { tanggal: "2027-04-21", perkiraan: false });
    expect(hasil?.perkiraan).toBe(false);
  });
});

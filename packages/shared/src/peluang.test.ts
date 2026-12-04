import { describe, expect, test } from "bun:test";
import { hitungKeketatan, nilaiPeluang, PENGATURAN_PELUANG_BAWAAN, periksaPengaturan } from "./peluang";

const aktif = { ...PENGATURAN_PELUANG_BAWAAN, aktif: true };
const data = (skor: number, ubah: Partial<Parameters<typeof nilaiPeluang>[0]> = {}) => ({
  skor,
  jumlahTryout: 3,
  passingGrade: 600,
  dayaTampung: 100,
  peminat: 1000,
  pengaturan: aktif,
  ...ubah,
});

describe("hitungKeketatan", () => {
  test("daya tampung dibagi peminat dalam persen", () => {
    expect(hitungKeketatan(100, 2000)).toBe(5);
    expect(hitungKeketatan(45, 3000)).toBe(1.5);
  });

  test("data kosong atau tidak masuk akal menghasilkan null", () => {
    expect(hitungKeketatan(null, 100)).toBeNull();
    expect(hitungKeketatan(100, null)).toBeNull();
    expect(hitungKeketatan(100, 0)).toBeNull();
    expect(hitungKeketatan(0, 100)).toBeNull();
  });
});

describe("nilaiPeluang", () => {
  test("bawaannya mati sampai admin menyalakan", () => {
    expect(PENGATURAN_PELUANG_BAWAAN.aktif).toBe(false);
    expect(nilaiPeluang(data(700, { pengaturan: PENGATURAN_PELUANG_BAWAAN }))).toBeNull();
  });

  test("batas aman, waspada, dan berat tepat di tepinya", () => {
    expect(nilaiPeluang(data(630))?.label).toBe("aman");
    expect(nilaiPeluang(data(629))?.label).toBe("waspada");
    expect(nilaiPeluang(data(570))?.label).toBe("waspada");
    expect(nilaiPeluang(data(569))?.label).toBe("berat");
  });

  test("menyebut skor minimal tiap tingkat", () => {
    expect(nilaiPeluang(data(500))).toMatchObject({ skorAman: 630, skorWaspada: 570, selisih: -100 });
  });

  test("prodi sangat ketat menaikkan semua batas", () => {
    const ketat = { dayaTampung: 50, peminat: 1000 };

    expect(nilaiPeluang(data(640, ketat))).toMatchObject({
      label: "waspada",
      sangatKetat: true,
      skorAman: 650,
      skorWaspada: 590,
    });
    expect(nilaiPeluang(data(650, ketat))?.label).toBe("aman");
  });

  test("tidak menebak kalau data prodi belum lengkap", () => {
    expect(nilaiPeluang(data(700, { dayaTampung: null }))).toBeNull();
    expect(nilaiPeluang(data(700, { peminat: null }))).toBeNull();
    expect(nilaiPeluang(data(700, { passingGrade: 0 }))).toBeNull();
  });

  test("tidak menebak kalau try out belum cukup", () => {
    expect(nilaiPeluang(data(700, { jumlahTryout: 1 }))).toBeNull();
    expect(nilaiPeluang(data(700, { jumlahTryout: 2 }))).not.toBeNull();
  });

  test("batas tidak melewati skala skor", () => {
    const hasil = nilaiPeluang(data(800, { passingGrade: 790 }));

    expect(hasil?.skorAman).toBe(800);
    expect(hasil?.label).toBe("aman");
  });
});

describe("periksaPengaturan", () => {
  test("pengaturan bawaan sah", () => {
    expect(periksaPengaturan(PENGATURAN_PELUANG_BAWAAN)).toBeNull();
  });

  test("menolak angka di luar rentang atau bukan bilangan bulat", () => {
    expect(periksaPengaturan({ ...aktif, selisihAman: -1 })).toContain("Selisih aman");
    expect(periksaPengaturan({ ...aktif, selisihWaspada: 301 })).toContain("Selisih waspada");
    expect(periksaPengaturan({ ...aktif, persenSangatKetat: 101 })).toContain("keketatan");
    expect(periksaPengaturan({ ...aktif, tambahanSangatKetat: 1.5 })).toContain("Tambahan");
    expect(periksaPengaturan({ ...aktif, minTryout: 0 })).toContain("try out");
    expect(periksaPengaturan({ ...aktif, minTryout: 4 })).toContain("try out");
  });
});

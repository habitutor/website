import { describe, expect, test } from "bun:test";
import { cocokkanKelas } from "./subtes-kelas";

const KELAS = ["HAB", "PU", "PPU", "PBM", "PK", "LBI", "LBing", "PM", "TKA"].map((shortName) => ({ shortName }));

describe("cocokkanKelas", () => {
  test("nama lengkap subtes SNBT dikenali", () => {
    expect(cocokkanKelas("Penalaran Umum", KELAS)).toBe("PU");
    expect(cocokkanKelas("Pengetahuan dan Pemahaman Umum", KELAS)).toBe("PPU");
    expect(cocokkanKelas("Pemahaman Bacaan dan Menulis", KELAS)).toBe("PBM");
    expect(cocokkanKelas("Pengetahuan Kuantitatif", KELAS)).toBe("PK");
    expect(cocokkanKelas("Literasi Bahasa Indonesia", KELAS)).toBe("LBI");
    expect(cocokkanKelas("Literasi Bahasa Inggris", KELAS)).toBe("LBing");
    expect(cocokkanKelas("Penalaran Matematika", KELAS)).toBe("PM");
  });

  test("nama versi kelas dan variasi penulisan juga dikenali", () => {
    expect(cocokkanKelas("Kemampuan Penalaran Umum", KELAS)).toBe("PU");
    expect(cocokkanKelas("Kemampuan Memahami Bacaan dan Menulis", KELAS)).toBe("PBM");
    expect(cocokkanKelas("Literasi dalam Bahasa Inggris", KELAS)).toBe("LBing");
    expect(cocokkanKelas("  pengetahuan   KUANTITATIF ", KELAS)).toBe("PK");
    expect(cocokkanKelas("Pengetahuan & Pemahaman Umum", KELAS)).toBe("PPU");
  });

  test("singkatan, sendiri atau di dalam kurung, dikenali", () => {
    expect(cocokkanKelas("PK", KELAS)).toBe("PK");
    expect(cocokkanKelas("lbe", KELAS)).toBe("LBing");
    expect(cocokkanKelas("Pengetahuan Kuantitatif (PK)", KELAS)).toBe("PK");
    expect(cocokkanKelas("Subtes 4 (PK)", KELAS)).toBe("PK");
  });

  test("nama yang tidak dikenal tidak ditebak-tebak", () => {
    expect(cocokkanKelas("Penalaran", KELAS)).toBeNull();
    expect(cocokkanKelas("Subtes 1", KELAS)).toBeNull();
    expect(cocokkanKelas("", KELAS)).toBeNull();
  });

  test("kelas yang tidak ada di server tidak ditautkan", () => {
    expect(cocokkanKelas("Penalaran Matematika", [{ shortName: "PU" }])).toBeNull();
  });

  test("mengikuti penulisan kode kelas di server", () => {
    expect(cocokkanKelas("Literasi Bahasa Inggris", [{ shortName: "lbing" }])).toBe("lbing");
  });
});

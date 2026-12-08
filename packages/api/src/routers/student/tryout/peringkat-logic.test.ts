import { describe, expect, test } from "bun:test";
import { hitungPeringkat, type SesiPeserta } from "./peringkat-logic";

const sesi = (sesiId: string, userId: string, totalSkor: number, hari = 1, adaJawaban = true): SesiPeserta => ({
  sesiId,
  userId,
  totalSkor,
  adaJawaban,
  mulaiAt: new Date(Date.UTC(2026, 10, hari)),
});

const banyakPeserta = (jumlah: number) =>
  Array.from({ length: jumlah }, (_, i) => sesi(`s${i + 1}`, `u${i + 1}`, 800 - i * 10));

describe("hitungPeringkat", () => {
  test("sesi yang belum selesai tidak punya peringkat", () => {
    expect(hitungPeringkat([sesi("a", "u1", 500)], "tidak-ada")).toBeNull();
  });

  test("posisi dihitung dari jumlah peserta yang skornya lebih tinggi", () => {
    const hasil = hitungPeringkat([sesi("a", "u1", 700), sesi("b", "u2", 500), sesi("c", "u3", 600)], "c");

    expect(hasil).toMatchObject({ posisi: 2, jumlahPeserta: 3 });
  });

  test("skor sama mendapat posisi yang sama", () => {
    const daftar = [sesi("a", "u1", 600), sesi("b", "u2", 600), sesi("c", "u3", 500)];

    expect(hitungPeringkat(daftar, "a")?.posisi).toBe(1);
    expect(hitungPeringkat(daftar, "b")?.posisi).toBe(1);
    expect(hitungPeringkat(daftar, "c")?.posisi).toBe(3);
  });

  test("siswa yang mengulang hanya dihitung sekali, dari percobaan pertamanya", () => {
    const daftar = [sesi("pertama", "u1", 400, 1), sesi("ulang", "u1", 790, 5), sesi("lain", "u2", 600, 2)];
    const hasil = hitungPeringkat(daftar, "lain");

    expect(hasil).toMatchObject({ posisi: 1, jumlahPeserta: 2 });
  });

  test("halaman hasil percobaan ulang memakai peringkat percobaan pertama", () => {
    const daftar = [sesi("pertama", "u1", 400, 1), sesi("ulang", "u1", 790, 5), sesi("lain", "u2", 600, 2)];

    expect(hitungPeringkat(daftar, "ulang")).toEqual({
      posisi: 2,
      jumlahPeserta: 2,
      persenTeratas: null,
      dariPercobaanPertama: false,
      skorAcuan: 400,
    });
  });

  test("persentil hanya untuk setengah teratas", () => {
    const daftar = banyakPeserta(100);

    expect(hitungPeringkat(daftar, "s4")?.persenTeratas).toBe(4);
    expect(hitungPeringkat(daftar, "s50")?.persenTeratas).toBe(50);
    expect(hitungPeringkat(daftar, "s51")?.persenTeratas).toBeNull();
  });

  test("persentil dibulatkan ke atas dan minimal 1", () => {
    expect(hitungPeringkat(banyakPeserta(340), "s1")?.persenTeratas).toBe(1);
    expect(hitungPeringkat(banyakPeserta(340), "s12")?.persenTeratas).toBe(4);
  });

  test("peserta terlalu sedikit tidak diberi persentil", () => {
    expect(hitungPeringkat(banyakPeserta(9), "s1")?.persenTeratas).toBeNull();
    expect(hitungPeringkat(banyakPeserta(10), "s1")?.persenTeratas).toBe(10);
  });

  test("percobaan kosong tidak ikut menjadi peserta", () => {
    const daftar = [sesi("a", "u1", 600), sesi("kosong", "u2", 200, 1, false), sesi("b", "u3", 500)];

    expect(hitungPeringkat(daftar, "b")).toMatchObject({ posisi: 2, jumlahPeserta: 2 });
  });

  test("percobaan pertama yang dihitung adalah yang benar-benar dikerjakan", () => {
    const daftar = [
      sesi("ditinggal", "u1", 200, 1, false),
      sesi("dikerjakan", "u1", 540, 2),
      sesi("ulang", "u1", 690, 3),
      sesi("lain", "u2", 600, 1),
    ];

    expect(hitungPeringkat(daftar, "ulang")).toMatchObject({ posisi: 2, skorAcuan: 540, dariPercobaanPertama: false });
    expect(hitungPeringkat(daftar, "dikerjakan")).toMatchObject({ posisi: 2, dariPercobaanPertama: true });
  });

  test("percobaan kosong itu sendiri tidak punya peringkat", () => {
    expect(hitungPeringkat([sesi("kosong", "u1", 200, 1, false), sesi("b", "u2", 500)], "kosong")).toBeNull();
  });

  test("percobaan pertama ditentukan oleh waktu mulai, bukan urutan data", () => {
    const daftar = [sesi("ulang", "u1", 790, 5), sesi("pertama", "u1", 400, 1)];

    expect(hitungPeringkat(daftar, "ulang")?.skorAcuan).toBe(400);
  });
});

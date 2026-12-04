import { describe, expect, test } from "bun:test";
import { PENGATURAN_PELUANG_BAWAAN } from "@habitutor/shared/peluang";
import { renderToStaticMarkup } from "react-dom/server";
import { PeluangInfo } from "./peluang-info";

type Props = Parameters<typeof PeluangInfo>[0];

const dasar: Props = {
  skor: { score: 640, count: 3 },
  prodi: { passedGrade: 600, dayaTampung: 100, peminat: 1000, sumber: "SNPMB", tahun: 2026 },
  pengaturan: { ...PENGATURAN_PELUANG_BAWAAN, aktif: true },
};

const html = (ubah: Partial<Props> = {}) => renderToStaticMarkup(<PeluangInfo {...dasar} {...ubah} />);
const teks = (ubah: Partial<Props> = {}) =>
  html(ubah)
    .replaceAll("<!-- -->", "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

describe("PeluangInfo", () => {
  test("selalu menyatakan estimasi, bukan angka resmi, beserta sumber dan tahunnya", () => {
    expect(teks({ pengaturan: PENGATURAN_PELUANG_BAWAAN })).toContain("Estimasi, bukan angka resmi");
    expect(teks()).toContain("Sumber: SNPMB, 2026");
  });

  test("daya tampung, peminat, dan keketatan tampil walau label dimatikan", () => {
    const hasil = teks({ pengaturan: PENGATURAN_PELUANG_BAWAAN });

    expect(hasil).toContain("Daya tampung");
    expect(hasil).toContain("1.000");
    expect(hasil).toContain("10%");
    expect(hasil).not.toContain("Peluang:");
  });

  test("label ditulis dengan kata beserta batas skornya", () => {
    expect(teks()).toContain("Peluang: Aman");
    expect(teks()).toContain("Aman kalau skormu minimal 630");
    expect(teks({ skor: { score: 600, count: 3 } })).toContain("Peluang: Waspada");
    expect(teks({ skor: { score: 400, count: 3 } })).toContain("Peluang: Berat");
  });

  test("tidak menyebut batas dinaikkan kalau tambahannya nol", () => {
    const prodi = { ...dasar.prodi, dayaTampung: 10 };

    expect(teks({ prodi })).toContain("batasnya dinaikkan");
    expect(
      teks({ prodi, pengaturan: { ...PENGATURAN_PELUANG_BAWAAN, aktif: true, tambahanSangatKetat: 0 } }),
    ).not.toContain("batasnya dinaikkan");
  });

  test("try out belum cukup dijelaskan, bukan ditebak", () => {
    const hasil = teks({ skor: { score: 700, count: 1 } });

    expect(hasil).not.toContain("Peluang:");
    expect(hasil).toContain("minimal 2 try out");
  });

  test("tanpa data prodi tambahan hanya disclaimer yang tampil", () => {
    const hasil = teks({ prodi: { passedGrade: 600 } });

    expect(hasil).toContain("Estimasi, bukan angka resmi");
    expect(hasil).not.toContain("Daya tampung");
    expect(hasil).not.toContain("Peluang:");
  });

  test("pengaturan yang belum termuat tidak menampilkan label", () => {
    expect(teks({ pengaturan: undefined })).not.toContain("Peluang:");
  });
});

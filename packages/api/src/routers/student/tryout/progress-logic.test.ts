import { describe, expect, test } from "bun:test";
import { type SesiSelesai, susunPerkembangan } from "./progress-logic";

const subtes = (subtesId: string, urutan: number, poinDidapat: number | null, poinMaksimal = 100) => ({
  subtesId,
  namaSubtes: subtesId.toUpperCase(),
  urutan,
  poinDidapat,
  poinMaksimal,
});

const sesi = (
  sesiId: string,
  tanggal: string,
  daftar: SesiSelesai["subtes"],
  jumlahSubtes = daftar.length,
  adaJawaban = true,
) => ({
  sesiId,
  adaJawaban,
  tryoutId: `to-${sesiId}`,
  judul: `Try Out ${sesiId}`,
  waktu: new Date(tanggal),
  jumlahSubtes,
  subtes: daftar,
});

describe("susunPerkembangan", () => {
  test("belum pernah menyelesaikan try out menghasilkan keadaan kosong", () => {
    expect(susunPerkembangan([])).toEqual({
      riwayat: [],
      ringkasan: null,
      selisihTerakhir: null,
      subtesTerlemah: [],
      kosong: [],
    });
  });

  test("riwayat diurutkan dari yang paling lama supaya grafik berjalan ke kanan", () => {
    const hasil = susunPerkembangan([
      sesi("b", "2026-11-20", [subtes("pu", 1, 50)]),
      sesi("a", "2026-11-01", [subtes("pu", 1, 20)]),
    ]);

    expect(hasil.riwayat.map((item) => item.sesiId)).toEqual(["a", "b"]);
  });

  test("skor memakai skala 200 sampai 800 yang sama dengan halaman hasil", () => {
    const hasil = susunPerkembangan([sesi("a", "2026-11-01", [subtes("pu", 1, 0), subtes("pk", 2, 100)])]);

    expect(hasil.riwayat[0]?.subtes.map((item) => item.skor)).toEqual([200, 800]);
    expect(hasil.riwayat[0]?.totalSkor).toBe(500);
  });

  test("subtes yang tidak sempat dikerjakan tetap dihitung 200 di total", () => {
    const hasil = susunPerkembangan([sesi("a", "2026-11-01", [subtes("pu", 1, 100)], 2)]);

    expect(hasil.riwayat[0]?.totalSkor).toBe(500);
  });

  test("ringkasan dihitung dari semua try out, bukan hanya yang terbaru", () => {
    const daftar = [100, 20, 30, 40, 50, 60, 70].map((poin, i) =>
      sesi(`s${i}`, `2026-11-${10 + i}`, [subtes("pu", 1, poin)]),
    );

    expect(susunPerkembangan(daftar).ringkasan).toEqual({ skorTerakhir: 620, skorTertinggi: 800, jumlah: 7 });
  });

  test("percobaan tanpa jawaban tidak masuk grafik, ringkasan, maupun subtes terlemah", () => {
    const hasil = susunPerkembangan([
      sesi("a", "2026-11-01", [subtes("pu", 1, 50)]),
      sesi("ditinggal", "2026-11-20", [subtes("pk", 1, 0)], 1, false),
    ]);

    expect(hasil.riwayat.map((item) => item.sesiId)).toEqual(["a"]);
    expect(hasil.ringkasan).toEqual({ skorTerakhir: 500, skorTertinggi: 500, jumlah: 1 });
    expect(hasil.subtesTerlemah.map((item) => item.subtesId)).toEqual(["pu"]);
    expect(hasil.kosong).toEqual(["ditinggal"]);
  });

  test("selisih membandingkan try out terakhir dengan yang sebelumnya", () => {
    const hasil = susunPerkembangan([
      sesi("a", "2026-11-01", [subtes("pu", 1, 50)]),
      sesi("b", "2026-11-20", [subtes("pu", 1, 25)]),
    ]);

    expect(hasil.selisihTerakhir).toBe(-150);
  });

  test("satu try out saja belum punya pembanding", () => {
    expect(susunPerkembangan([sesi("a", "2026-11-01", [subtes("pu", 1, 50)])]).selisihTerakhir).toBeNull();
  });

  test("subtes terlemah diambil dari try out terakhir, paling rendah dulu, maksimal tiga", () => {
    const hasil = susunPerkembangan([
      sesi("lama", "2026-11-01", [subtes("lama", 1, 0)]),
      sesi("baru", "2026-11-20", [
        subtes("pu", 1, 90),
        subtes("ppu", 2, 30),
        subtes("pbm", 3, 10),
        subtes("pk", 4, 60),
      ]),
    ]);

    expect(hasil.subtesTerlemah.map((item) => item.subtesId)).toEqual(["pbm", "ppu", "pk"]);
  });

  test("skor yang sama diurutkan menurut urutan subtes", () => {
    const hasil = susunPerkembangan([sesi("a", "2026-11-01", [subtes("kedua", 2, 10), subtes("pertama", 1, 10)])]);

    expect(hasil.subtesTerlemah.map((item) => item.subtesId)).toEqual(["pertama", "kedua"]);
  });

  test("subtes dengan nilai penuh tidak disebut terlemah", () => {
    const hasil = susunPerkembangan([sesi("a", "2026-11-01", [subtes("pu", 1, 100), subtes("pk", 2, 40)])]);

    expect(hasil.subtesTerlemah.map((item) => item.subtesId)).toEqual(["pk"]);
  });

  test("tidak mengubah data masukan", () => {
    const masukan = [
      sesi("b", "2026-11-20", [subtes("pu", 2, 50), subtes("pk", 1, 40)]),
      sesi("a", "2026-11-01", [subtes("pu", 1, 20)]),
    ];
    const salinan = structuredClone(masukan);

    susunPerkembangan(masukan);

    expect(masukan).toEqual(salinan);
  });
});

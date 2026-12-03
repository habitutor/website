import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PeringkatInfo } from "./peringkat-info";

const render = (posisi: Partial<Parameters<typeof PeringkatInfo>[0]["posisi"]>) =>
  renderToStaticMarkup(
    <PeringkatInfo
      posisi={{
        posisi: 12,
        jumlahPeserta: 340,
        persenTeratas: 4,
        dariPercobaanPertama: true,
        skorAcuan: 600,
        ...posisi,
      }}
    />,
  )
    .replaceAll("<!-- -->", "")
    .replace(/<[^>]+>/g, "");

describe("PeringkatInfo", () => {
  test("peringkat dan persentil untuk setengah teratas", () => {
    expect(render({})).toBe("Peringkat 12 dari 340 peserta, masuk 4% teratas");
  });

  test("tanpa persentil, hanya peringkat", () => {
    expect(render({ posisi: 280, persenTeratas: null })).toBe("Peringkat 280 dari 340 peserta");
  });

  test("angka ribuan memakai titik", () => {
    expect(render({ posisi: 1200, jumlahPeserta: 2500, persenTeratas: null })).toContain("1.200 dari 2.500");
  });

  test("percobaan ulang menjelaskan asal peringkatnya", () => {
    expect(render({ dariPercobaanPertama: false, skorAcuan: 520 })).toContain(
      "Peringkat memakai percobaan pertamamu (skor 520)",
    );
  });

  test("satu-satunya peserta tidak disebut peringkat 1 dari 1", () => {
    expect(render({ posisi: 1, jumlahPeserta: 1, persenTeratas: null })).toBe(
      "Kamu peserta pertama yang menyelesaikan try out ini.",
    );
  });
});

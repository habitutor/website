import { describe, expect, test } from "bun:test";
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type Progress, ProgressView } from "./progress-panel";

async function render(node: ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => node }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return renderToStaticMarkup(<RouterProvider router={router} />).replaceAll("<!-- -->", "");
}

const sesi = (n: number, totalSkor: number) => ({
  sesiId: `sesi-${n}`,
  tryoutId: `to-${n}`,
  judul: `Try Out ${n}`,
  waktu: new Date(Date.UTC(2026, 10, n)),
  totalSkor,
  subtes: [{ subtesId: `pu-${n}`, namaSubtes: "Penalaran Umum", skor: totalSkor }],
});

const data = (riwayat: Progress["riwayat"], selisihTerakhir: number | null): Progress => ({
  riwayat,
  ringkasan: riwayat.length
    ? {
        skorTerakhir: riwayat.at(-1)?.totalSkor ?? 0,
        skorTertinggi: Math.max(...riwayat.map((item) => item.totalSkor)),
        jumlah: riwayat.length,
      }
    : null,
  selisihTerakhir,
  subtesTerlemah: riwayat.at(-1)?.subtes ?? [],
  peringkatTerakhir: null,
  kosong: [],
});

const peringkat = (posisi: number, jumlahPeserta: number) => ({
  posisi,
  jumlahPeserta,
  persenTeratas: null,
  dariPercobaanPertama: true,
  skorAcuan: 500,
});

const banyak = (jumlah: number) =>
  data(
    Array.from({ length: jumlah }, (_, i) => sesi(i + 1, 400)),
    0,
  );

describe("ProgressView", () => {
  test("belum ada try out selesai menjelaskan cara memunculkan analisis", async () => {
    expect(await render(<ProgressView data={data([], null)} />)).toContain("Selesaikan satu try out");
  });

  test("satu try out belum punya pembanding", async () => {
    const html = await render(<ProgressView data={data([sesi(1, 500)], null)} />);

    expect(html).toContain("Kerjakan satu lagi untuk melihat perubahan");
  });

  test("kenaikan dan penurunan ditulis dengan kata, bukan warna saja", async () => {
    const naik = await render(<ProgressView data={data([sesi(1, 450), sesi(2, 500)], 50)} />);
    const turun = await render(<ProgressView data={data([sesi(1, 500), sesi(2, 450)], -50)} />);
    const tetap = await render(<ProgressView data={data([sesi(1, 500), sesi(2, 500)], 0)} />);

    expect(naik).toContain("Naik 50 poin");
    expect(turun).toContain("Turun 50 poin");
    expect(tetap).toContain("Sama dengan try out sebelumnya");
  });

  test("tempat grafik punya tinggi tetap dan nama untuk pembaca layar", async () => {
    const html = await render(<ProgressView data={banyak(12)} />);

    expect(html).toContain('aria-label="Grafik skor dari try out ke-1 sampai ke-12"');
    expect(html).toMatch(/<figure class="mt-4 h-56 /);
  });

  test("ringkasan menampilkan skor terakhir, tertinggi, dan jumlah try out", async () => {
    const html = await render(<ProgressView data={data([sesi(1, 610), sesi(2, 523)], -87)} />);

    expect(html).toMatch(/Terakhir<\/dt><dd[^>]*>523</);
    expect(html).toMatch(/Tertinggi<\/dt><dd[^>]*>610</);
    expect(html).toMatch(/Selesai<\/dt><dd[^>]*>2</);
  });

  test("kotak ketiga menampilkan peringkat try out terakhir", async () => {
    const html = await render(
      <ProgressView data={{ ...data([sesi(1, 500)], null), peringkatTerakhir: peringkat(1200, 3400) }} />,
    );

    expect(html).toMatch(/Peringkat terakhir<\/dt><dd[^>]*>1\.200<span[^>]*>\/3\.400</);
    expect(html).not.toContain("Selesai</dt>");
  });

  test("tanpa peringkat, kotak ketiga kembali menampilkan jumlah try out selesai", async () => {
    const html = await render(<ProgressView data={data([sesi(1, 500), sesi(2, 510)], 10)} />);

    expect(html).toMatch(/Selesai<\/dt><dd[^>]*>2</);
  });

  test("subtes terlemah dengan rekomendasi menautkan langsung ke videonya", async () => {
    const riwayat = [
      {
        ...sesi(1, 400),
        subtes: [
          { subtesId: "pk", namaSubtes: "Pengetahuan Kuantitatif", skor: 380 },
          { subtesId: "pu", namaSubtes: "Penalaran Umum", skor: 420 },
        ],
      },
    ];
    const html = await render(
      <ProgressView
        data={data(riwayat, null)}
        kelas={[{ shortName: "PK" }, { shortName: "PU" }]}
        rekomendasi={[{ shortName: "PK", contentId: 42, judul: "Barisan dan Deret" }]}
      />,
    );

    expect(html).toContain('href="/classes/pk/42/video"');
    expect(html).toContain("Tonton: Barisan dan Deret");
    expect(html).toContain('aria-label="Tonton video Barisan dan Deret untuk Pengetahuan Kuantitatif"');
    expect(html).toContain('href="/classes/pu"');
  });

  test("subtes terlemah menautkan ke hasil try out terakhir", async () => {
    const html = await render(<ProgressView data={data([sesi(1, 500), sesi(2, 300)], -200)} />);

    expect(html).toContain('href="/tryout/result/sesi-2"');
  });

  test("subtes terlemah yang dikenali menautkan ke kelasnya", async () => {
    const riwayat = [
      {
        ...sesi(1, 400),
        subtes: [
          { subtesId: "pk", namaSubtes: "Pengetahuan Kuantitatif", skor: 380 },
          { subtesId: "x", namaSubtes: "Subtes Bebas", skor: 420 },
        ],
      },
    ];
    const html = await render(<ProgressView data={data(riwayat, null)} kelas={[{ shortName: "PK" }]} />);

    expect(html).toContain('href="/classes/pk"');
    expect(html).toContain('aria-label="Buka kelas Pengetahuan Kuantitatif"');
    expect(html.match(/Buka kelasnya/g)).toHaveLength(1);
  });
});

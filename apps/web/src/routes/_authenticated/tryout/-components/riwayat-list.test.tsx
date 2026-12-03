import { describe, expect, test } from "bun:test";
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type RiwayatItem, RiwayatView, susunRiwayat } from "./riwayat-list";

async function render(node: ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => node }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return renderToStaticMarkup(<RouterProvider router={router} />).replaceAll("<!-- -->", "");
}

const item = (n: number, status: RiwayatItem["status"] = "selesai"): RiwayatItem => ({
  id: `sesi-${n}`,
  tryoutId: `to-${n}`,
  judul: `Try Out ${n}`,
  status,
  totalSkor: 400 + n,
  mulaiAt: new Date(Date.UTC(2026, 10, n)),
  selesaiAt: status === "berjalan" ? null : new Date(Date.UTC(2026, 10, n, 3)),
});

describe("susunRiwayat", () => {
  test("try out yang sedang dikerjakan tidak masuk riwayat (sudah ada di tab Try Out)", () => {
    const hasil = susunRiwayat([item(1), item(9, "berjalan"), item(2)], new Map(), new Set());

    expect(hasil.map((row) => row.id)).toEqual(["sesi-2", "sesi-1"]);
  });

  test("percobaan kosong ditandai", () => {
    const hasil = susunRiwayat([item(1), item(2, "expired")], new Map(), new Set(["sesi-2"]));

    expect(hasil.map((row) => [row.id, row.kosong])).toEqual([
      ["sesi-2", true],
      ["sesi-1", false],
    ]);
  });

  test("nomor mengikuti grafik dan diurutkan dari yang terbaru", () => {
    const nomor = new Map([
      ["sesi-1", 1],
      ["sesi-3", 3],
      ["sesi-2", 2],
    ]);

    const hasil = susunRiwayat([item(1), item(3), item(2)], nomor, new Set());

    expect(hasil.map((row) => [row.id, row.nomor])).toEqual([
      ["sesi-3", 3],
      ["sesi-2", 2],
      ["sesi-1", 1],
    ]);
  });

  test("tanpa data grafik tetap urut dari waktu selesai terbaru", () => {
    const hasil = susunRiwayat([item(1), item(3), item(2)], new Map(), new Set());

    expect(hasil.map((row) => row.id)).toEqual(["sesi-3", "sesi-2", "sesi-1"]);
    expect(hasil.every((row) => row.nomor === null)).toBe(true);
  });

  test("tidak mengubah data masukan", () => {
    const masukan = [item(1), item(2)];
    const salinan = structuredClone(masukan);

    susunRiwayat(masukan, new Map(), new Set());

    expect(masukan).toEqual(salinan);
  });
});

describe("RiwayatView", () => {
  test("try out selesai menautkan judulnya ke halaman hasil dan menampilkan skor", async () => {
    const html = await render(<RiwayatView rows={susunRiwayat([item(1)], new Map([["sesi-1", 1]]), new Set())} />);

    expect(html).toContain('href="/tryout/result/sesi-1"');
    expect(html).toContain(">401<");
  });

  test("seluruh baris try out selesai adalah satu tautan, termasuk skornya", async () => {
    const html = await render(<RiwayatView rows={susunRiwayat([item(1)], new Map([["sesi-1", 1]]), new Set())} />);
    const tautan = html.match(/<a [^>]*href="\/tryout\/result\/sesi-1"[^>]*>(.*?)<\/a>/)?.[1] ?? "";

    expect(tautan).toContain("Try Out 1");
    expect(tautan).toContain(">401<");
    expect(html.match(/href="\/tryout\/result\/sesi-1"/g)).toHaveLength(1);
  });

  test("tautan baris punya nama yang jelas untuk pembaca layar", async () => {
    const html = await render(<RiwayatView rows={susunRiwayat([item(1, "expired")], new Map(), new Set())} />);

    expect(html).toContain('aria-label="Lihat hasil Try Out 1, skor 401, waktu habis"');
  });

  test("percobaan kosong diberi label, bukan dianggap hasil biasa", async () => {
    const html = await render(
      <RiwayatView rows={susunRiwayat([item(3, "expired")], new Map(), new Set(["sesi-3"]))} />,
    );

    expect(html).toContain("Tidak ada jawaban");
    expect(html).toContain('aria-label="Lihat hasil Try Out 3, tidak ada jawaban"');
  });

  test("tanpa try out selesai, daftar tidak ditampilkan", async () => {
    expect(await render(<RiwayatView rows={susunRiwayat([item(4, "berjalan")], new Map(), new Set())} />)).toBe("");
  });

  test("waktu habis tetap ditandai", async () => {
    expect(await render(<RiwayatView rows={susunRiwayat([item(2, "expired")], new Map(), new Set())} />)).toContain(
      "Waktu habis",
    );
  });

  test("awalnya sepuluh baris, sisanya lewat tombol", async () => {
    const rows = susunRiwayat(
      Array.from({ length: 12 }, (_, i) => item(i + 1)),
      new Map(),
      new Set(),
    );
    const html = await render(<RiwayatView rows={rows} />);

    expect(html).toContain("Try Out 3<");
    expect(html).not.toContain("Try Out 2<");
    expect(html).toContain("Tampilkan semua (12)");
    expect(html).toContain('aria-expanded="false"');
  });

  test("sepuluh baris atau kurang tidak butuh tombol", async () => {
    const rows = susunRiwayat(
      Array.from({ length: 10 }, (_, i) => item(i + 1)),
      new Map(),
      new Set(),
    );

    expect(await render(<RiwayatView rows={rows} />)).not.toContain("Tampilkan semua");
  });
});

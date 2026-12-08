import { describe, expect, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CallToAction } from "@/routes/home-premium/-components/call-to-action";
import { PremiumPackageGrid } from "@/routes/home-premium/-components/pricing";
import { ambilHargaAwal, HargaAwalProvider } from "./harga-awal";
import { getFallbackPremiumPackages } from "./premium-packages";

const paket = getFallbackPremiumPackages().map((item, i) => ({ ...item, currentPrice: 123_000 + i }));

async function render(node: ReactNode, client = new QueryClient()) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => node }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("ambilHargaAwal", () => {
  test("mengembalikan harga dari server", async () => {
    expect(await ambilHargaAwal(async () => paket)).toEqual(paket);
  });

  test("server error menghasilkan null, bukan harga cadangan", async () => {
    expect(await ambilHargaAwal(async () => Promise.reject(new Error("mati")))).toBeNull();
  });

  test("server terlalu lambat menghasilkan null supaya halaman tidak ikut menunggu", async () => {
    const lambat = () => new Promise<typeof paket>((resolve) => setTimeout(() => resolve(paket), 200));

    expect(await ambilHargaAwal(lambat, 20)).toBeNull();
  });
});

describe("harga di HTML awal", () => {
  test("harga dari server tampil tanpa menunggu JavaScript", async () => {
    const html = await render(
      <HargaAwalProvider value={paket}>
        <PremiumPackageGrid />
      </HargaAwalProvider>,
    );

    expect(html).toContain("Rp123.000");
  });

  test("tanpa harga dari server tidak ada angka cadangan di HTML", async () => {
    const html = await render(<PremiumPackageGrid />);

    expect(html).not.toMatch(/Rp\d{2,3}\.000/);
  });

  test("harga awal tidak disimpan ke cache yang dipakai bersama antar pengunjung", async () => {
    const client = new QueryClient();
    await render(
      <HargaAwalProvider value={paket}>
        <PremiumPackageGrid />
      </HargaAwalProvider>,
      client,
    );
    const html = await render(<PremiumPackageGrid />, client);

    expect(html).not.toContain("Rp123.000");
  });
});

describe("bagian ajakan di bawah halaman Premium", () => {
  test("tanpa harga dari server tidak menampilkan harga cadangan", async () => {
    expect(await render(<CallToAction />)).not.toMatch(/Rp\s?\d{2,3}\.000/);
  });

  test("dengan harga dari server menampilkan yang termurah", async () => {
    const html = await render(
      <HargaAwalProvider value={paket}>
        <CallToAction />
      </HargaAwalProvider>,
    );

    expect(html).toContain("Rp123.000");
  });
});

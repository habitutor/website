import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@habitutor/db";
import { tryout, tryoutSesi, tryoutSesiSubtes, tryoutSoal, tryoutSubtes } from "@habitutor/db/schema/tryout";
import { user } from "@habitutor/db/schema/user";
import { inArray } from "drizzle-orm";
import { tryoutRepo } from "./repo";

const SISWA = ["integration-peringkat-a", "integration-peringkat-b", "integration-peringkat-c"] as const;
const [A, B, C] = SISWA;
const TO = "00000000-0000-0000-0000-000000000301";
const SUBTES = "00000000-0000-0000-0000-000000000302";
const id = (n: number) => `00000000-0000-0000-0000-0000000003${String(n).padStart(2, "0")}`;
const [A_PERTAMA, A_ULANG, B_SATU, C_BERJALAN] = [id(11), id(12), id(13), id(14)];

const sesi = (sesiId: string, userId: string, status: "selesai" | "expired" | "berjalan", hari: number) => ({
  id: sesiId,
  userId,
  tryoutId: TO,
  status,
  mulaiAt: new Date(Date.UTC(2026, 10, hari)),
});

const skor = (sesiId: string, poin: number) => ({
  sesiId,
  subtesId: SUBTES,
  urutanPengerjaan: 1,
  skorSubtes: poin,
  mulaiAt: new Date(),
  deadlineAt: new Date(),
  status: "selesai" as const,
});

async function bersihkan() {
  await db.delete(tryout).where(inArray(tryout.id, [TO]));
  await db.delete(user).where(inArray(user.id, [...SISWA]));
}

describe("peringkat di halaman hasil - integration", () => {
  beforeAll(async () => {
    await bersihkan();
    await db.insert(user).values(SISWA.map((userId) => ({ id: userId, name: userId, email: `${userId}@test.local` })));
    await db.insert(tryout).values({ id: TO, dibuatOleh: A, judul: "TO Peringkat", status: "published" });
    await db
      .insert(tryoutSubtes)
      .values({ id: SUBTES, tryoutId: TO, namaSubtes: "PU", urutan: 1, jumlahSoal: 1, durasiMenit: 30 });
    await db.insert(tryoutSoal).values({ subtesId: SUBTES, pertanyaan: "soal", poin: 100 });
    await db
      .insert(tryoutSesi)
      .values([
        sesi(A_PERTAMA, A, "selesai", 1),
        sesi(A_ULANG, A, "selesai", 5),
        sesi(B_SATU, B, "expired", 2),
        sesi(C_BERJALAN, C, "berjalan", 3),
      ]);
    // Skala 200-800: 20 poin = 320, 95 poin = 770, 50 poin = 500, 0 poin = 200.
    await db
      .insert(tryoutSesiSubtes)
      .values([skor(A_PERTAMA, 20), skor(A_ULANG, 95), skor(B_SATU, 50), skor(C_BERJALAN, 0)]);
  });

  afterAll(bersihkan);

  test("try out yang masih berjalan tidak ikut dihitung", async () => {
    const hasil = await tryoutRepo.getResult({ sesiId: B_SATU });

    expect(hasil.posisi).toMatchObject({ posisi: 1, jumlahPeserta: 2 });
    expect(hasil.peringkat).toBe(1);
  });

  test("percobaan ulang memakai peringkat percobaan pertama", async () => {
    const hasil = await tryoutRepo.getResult({ sesiId: A_ULANG });

    expect(hasil.totalSkor).toBe(770);
    expect(hasil.posisi).toEqual({
      posisi: 2,
      jumlahPeserta: 2,
      persenTeratas: null,
      dariPercobaanPertama: false,
      skorAcuan: 320,
    });
  });

  test("sesi yang belum berakhir tidak punya posisi tapi tetap punya angka peringkat lama", async () => {
    const hasil = await tryoutRepo.getResult({ sesiId: C_BERJALAN });

    expect(hasil.posisi).toBeNull();
    expect(typeof hasil.peringkat).toBe("number");
  });
});

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "@habitutor/db";
import {
  tryout,
  tryoutSesi,
  tryoutSesiSoal,
  tryoutSesiSubtes,
  tryoutSoal,
  tryoutSubtes,
} from "@habitutor/db/schema/tryout";
import { user } from "@habitutor/db/schema/user";
import { inArray } from "drizzle-orm";
import { tryoutRepo as adminTryoutRepo } from "../../admin/tryout/repo";
import { tryoutRepo } from "./repo";

const SISWA = [
  "integration-peringkat-a",
  "integration-peringkat-b",
  "integration-peringkat-c",
  "integration-peringkat-d",
] as const;
const [A, B, C, D] = SISWA;
const TO = "00000000-0000-0000-0000-000000000301";
const SUBTES = "00000000-0000-0000-0000-000000000302";
const id = (n: number) => `00000000-0000-0000-0000-0000000003${String(n).padStart(2, "0")}`;
const [A_PERTAMA, A_ULANG, B_SATU, C_BERJALAN, A_KOSONG, D_KOSONG] = [id(11), id(12), id(13), id(14), id(15), id(16)];
// Dibuka lalu ditinggal: tidak ada satu soal pun dijawab.
const KOSONG = new Set([A_KOSONG, D_KOSONG]);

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
    const [soal] = await db
      .insert(tryoutSoal)
      .values({ subtesId: SUBTES, pertanyaan: "soal", poin: 100 })
      .returning({ id: tryoutSoal.id });
    await db.insert(tryoutSesi).values([
      sesi(A_PERTAMA, A, "selesai", 1),
      sesi(A_ULANG, A, "selesai", 5),
      sesi(B_SATU, B, "expired", 2),
      sesi(C_BERJALAN, C, "berjalan", 3),
      // Percobaan kosong A terjadi sebelum percobaan pertamanya yang sungguhan.
      sesi(A_KOSONG, A, "expired", 0),
      sesi(D_KOSONG, D, "expired", 2),
    ]);
    // Skala 200-800: 20 poin = 320, 95 poin = 770, 50 poin = 500, 0 poin = 200.
    const sesiSubtes = await db
      .insert(tryoutSesiSubtes)
      .values([
        skor(A_PERTAMA, 20),
        skor(A_ULANG, 95),
        skor(B_SATU, 50),
        skor(C_BERJALAN, 0),
        skor(A_KOSONG, 0),
        skor(D_KOSONG, 0),
      ])
      .returning({ id: tryoutSesiSubtes.id, sesiId: tryoutSesiSubtes.sesiId });
    await db.insert(tryoutSesiSoal).values(
      sesiSubtes.map((row) => ({
        sesiSubtesId: row.id,
        soalId: soal!.id,
        urutanTampil: 1,
        isDijawab: !KOSONG.has(row.sesiId),
      })),
    );
  });

  afterAll(bersihkan);

  test("percobaan kosong tidak menjadi peserta dan tidak punya peringkat", async () => {
    expect((await tryoutRepo.getResult({ userId: B, sesiId: B_SATU })).posisi?.jumlahPeserta).toBe(2);
    expect((await tryoutRepo.getResult({ userId: D, sesiId: D_KOSONG })).posisi).toBeNull();
    expect((await tryoutRepo.getResult({ userId: A, sesiId: A_KOSONG })).posisi).toBeNull();
  });

  test("peringkat versi admin memakai aturan yang sama dengan siswa", async () => {
    for (const sesiId of [A_PERTAMA, A_ULANG, B_SATU]) {
      const siswa = await tryoutRepo.getResult({ userId: sesiId === B_SATU ? B : A, sesiId });
      expect((await adminTryoutRepo.getResult({ sesiId })).peringkat).toBe(siswa.peringkat);
    }
    expect((await adminTryoutRepo.getResult({ sesiId: D_KOSONG })).peringkat).toBe(0);
  });

  test("jumlah peserta di daftar admin sama dengan yang dilihat siswa", async () => {
    const { items } = await adminTryoutRepo.listTryouts({ search: "TO Peringkat" });
    const item = items.find((row) => row.id === TO)!;
    const siswa = await tryoutRepo.getResult({ userId: B, sesiId: B_SATU });

    expect(item.peserta).toBe(siswa.posisi!.jumlahPeserta);
    // A, B, C, dan D pernah membuka, termasuk yang belum selesai atau tidak menjawab apa pun.
    expect(item.sempatMulai).toBe(4);
  });

  test("try out yang masih berjalan tidak ikut dihitung", async () => {
    const hasil = await tryoutRepo.getResult({ userId: B, sesiId: B_SATU });

    expect(hasil.posisi).toMatchObject({ posisi: 1, jumlahPeserta: 2 });
    expect(hasil.peringkat).toBe(1);
  });

  test("percobaan ulang memakai peringkat percobaan pertama", async () => {
    const hasil = await tryoutRepo.getResult({ userId: A, sesiId: A_ULANG });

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
    const hasil = await tryoutRepo.getResult({ userId: C, sesiId: C_BERJALAN });

    expect(hasil.posisi).toBeNull();
    expect(typeof hasil.peringkat).toBe("number");
  });
});

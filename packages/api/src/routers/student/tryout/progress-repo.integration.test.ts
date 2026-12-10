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
import { susunPerkembangan } from "./progress-logic";
import { progressRepo } from "./progress-repo";
import { tryoutRepo } from "./repo";

const SISWA = "integration-progress-siswa";
const SISWA_LAIN = "integration-progress-siswa-lain";
const id = (n: number) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, "0")}`;
const TO_A = id(1);
const TO_B = id(2);
const [A_PU, A_PK, B_PU, B_PK] = [id(11), id(12), id(21), id(22)];
const [SESI_A, SESI_B, SESI_BERJALAN, SESI_ORANG_LAIN, SESI_KOSONG] = [id(31), id(32), id(33), id(34), id(35)];
// Sesi yang punya minimal satu jawaban. SESI_KOSONG dibuka lalu ditinggal: tidak ada jawaban sama sekali.
const DIJAWAB = new Set([SESI_A, SESI_B, SESI_BERJALAN, SESI_ORANG_LAIN]);

const subtes = (subtesId: string, tryoutId: string, namaSubtes: string, urutan: number) => ({
  id: subtesId,
  tryoutId,
  namaSubtes,
  urutan,
  jumlahSoal: 2,
  durasiMenit: 30,
});

const sesi = (
  sesiId: string,
  userId: string,
  tryoutId: string,
  status: "berjalan" | "selesai" | "expired",
  hari: number,
) => ({
  id: sesiId,
  userId,
  tryoutId,
  status,
  mulaiAt: new Date(Date.UTC(2026, 10, hari)),
  selesaiAt: status === "berjalan" ? null : new Date(Date.UTC(2026, 10, hari, 3)),
});

const dikerjakan = (sesiId: string, subtesId: string, urutan: number, skorSubtes: number | null) => ({
  sesiId,
  subtesId,
  urutanPengerjaan: urutan,
  skorSubtes,
  mulaiAt: new Date(),
  deadlineAt: new Date(),
  status: "selesai" as const,
});

async function bersihkan() {
  await db.delete(tryout).where(inArray(tryout.id, [TO_A, TO_B]));
  await db.delete(user).where(inArray(user.id, [SISWA, SISWA_LAIN]));
}

describe("progressRepo - integration", () => {
  beforeAll(async () => {
    await bersihkan();
    await db.insert(user).values(
      [SISWA, SISWA_LAIN].map((userId) => ({
        id: userId,
        name: userId,
        email: `${userId}@test.local`,
        emailVerified: false,
      })),
    );
    await db.insert(tryout).values(
      [TO_A, TO_B].map((tryoutId, i) => ({
        id: tryoutId,
        dibuatOleh: SISWA,
        judul: `TO ${i + 1}`,
        status: "published" as const,
      })),
    );
    await db
      .insert(tryoutSubtes)
      .values([
        subtes(A_PU, TO_A, "PU", 1),
        subtes(A_PK, TO_A, "PK", 2),
        subtes(B_PU, TO_B, "PU", 1),
        subtes(B_PK, TO_B, "PK", 2),
      ]);
    // Tiap subtes: dua soal, total 100 poin.
    const soal = await db
      .insert(tryoutSoal)
      .values(
        [A_PU, A_PK, B_PU, B_PK].flatMap((subtesId) =>
          [60, 40].map((poin) => ({ subtesId, pertanyaan: "soal", poin })),
        ),
      )
      .returning({ id: tryoutSoal.id, subtesId: tryoutSoal.subtesId });
    await db.insert(tryoutSesi).values([
      sesi(SESI_A, SISWA, TO_A, "selesai", 1),
      // Waktu habis: subtes kedua tidak sempat dibuka.
      sesi(SESI_B, SISWA, TO_B, "expired", 20),
      sesi(SESI_BERJALAN, SISWA, TO_A, "berjalan", 25),
      sesi(SESI_ORANG_LAIN, SISWA_LAIN, TO_A, "selesai", 28),
      sesi(SESI_KOSONG, SISWA, TO_B, "expired", 22),
    ]);
    const sesiSubtes = await db
      .insert(tryoutSesiSubtes)
      .values([
        dikerjakan(SESI_A, A_PK, 1, 40),
        dikerjakan(SESI_A, A_PU, 2, 100),
        dikerjakan(SESI_B, B_PU, 1, 60),
        dikerjakan(SESI_BERJALAN, A_PU, 1, null),
        dikerjakan(SESI_ORANG_LAIN, A_PU, 1, 0),
        dikerjakan(SESI_KOSONG, B_PU, 1, 0),
      ])
      .returning({ id: tryoutSesiSubtes.id, sesiId: tryoutSesiSubtes.sesiId, subtesId: tryoutSesiSubtes.subtesId });
    await db.insert(tryoutSesiSoal).values(
      sesiSubtes.map((row) => ({
        sesiSubtesId: row.id,
        soalId: soal.find((item) => item.subtesId === row.subtesId)!.id,
        urutanTampil: 1,
        isDijawab: DIJAWAB.has(row.sesiId),
      })),
    );
  });

  afterAll(bersihkan);

  const perkembangan = async (userId: string) => susunPerkembangan(await progressRepo.getSesiSelesai({ userId }));

  test("hanya try out milik siswa itu yang sudah berakhir, urut dari yang lama", async () => {
    const hasil = await perkembangan(SISWA);

    expect(hasil.riwayat.map((item) => item.sesiId)).toEqual([SESI_A, SESI_B]);
  });

  test("percobaan tanpa jawaban tidak masuk grafik tapi dilaporkan", async () => {
    expect((await perkembangan(SISWA)).kosong).toEqual([SESI_KOSONG]);
  });

  test("total skor sama persis dengan halaman hasil dan riwayat", async () => {
    const hasil = await perkembangan(SISWA);
    const riwayat = await tryoutRepo.getHistory({ userId: SISWA });

    for (const item of hasil.riwayat) {
      expect(item.totalSkor).toBe((await tryoutRepo.getResult({ userId: SISWA, sesiId: item.sesiId })).totalSkor);
      expect(item.totalSkor).toBe(riwayat.find((row) => row.id === item.sesiId)?.totalSkor ?? -1);
    }
  });

  test("skor per subtes sama dengan halaman hasil", async () => {
    const hasil = await perkembangan(SISWA);
    const halamanHasil = await tryoutRepo.getResult({ userId: SISWA, sesiId: SESI_A });
    const skor = Object.fromEntries(halamanHasil.skorPerSubtes.map((item) => [item.namaSubtes, item.skor]));

    expect(hasil.riwayat[0]?.subtes.map((item) => [item.namaSubtes, item.skor])).toEqual([
      ["PU", skor.PU as number],
      ["PK", skor.PK as number],
    ]);
  });

  test("siswa tanpa try out mendapat keadaan kosong", async () => {
    expect(await perkembangan("tidak-ada")).toEqual({
      riwayat: [],
      ringkasan: null,
      selisihTerakhir: null,
      subtesTerlemah: [],
      kosong: [],
    });
  });
});

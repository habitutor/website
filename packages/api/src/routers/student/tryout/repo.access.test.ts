import { describe, expect, test } from "bun:test";
import { tryoutRepo } from "./repo";

type Db = Parameters<typeof tryoutRepo.getSesiSubtesInfo>[0]["db"];

const MINUTE = 60_000;

function fakeDb({ status = "berjalan", deadlineInMs = 10 * MINUTE } = {}) {
  const writes: string[] = [];
  const sesi = { id: "sesi-1", userId: "pemilik", tryoutId: "to-1" };
  const sesiSubtes = {
    id: "ss-1",
    sesiId: "sesi-1",
    status,
    deadlineAt: new Date(Date.now() + deadlineInMs),
    mulaiAt: new Date(),
    skorSubtes: 0,
    isLulus: false,
    urutanPengerjaan: 1,
    sesi,
    subtes: { namaSubtes: "PU", jumlahSoal: 1, durasiMenit: 30, urutan: 1, nilaiMinimum: 0 },
  };
  const sesiSoal = {
    id: "soal-sesi-1",
    sesiSubtesId: "ss-1",
    sesiSubtes,
    soal: { tipe: "pilgan", poin: 5, pilihanJawaban: [{ id: "a", isBenar: true }] },
  };
  const write = (kind: string) => () => {
    writes.push(kind);
    const chain = {
      set: () => chain,
      values: () => chain,
      where: () => chain,
      returning: async () => [{ ...sesiSubtes, id: "hasil" }],
    };
    return chain;
  };
  const db = {
    query: {
      tryoutSesi: { findFirst: async () => ({ ...sesi, user: null, tryout: { judul: "TO" } }) },
      tryoutSesiSubtes: { findFirst: async () => sesiSubtes },
      // Harus berisi: daftar kosong membuat getQuestions memanggil dirinya terus.
      tryoutSesiSoal: { findFirst: async () => sesiSoal, findMany: async () => [sesiSoal] },
      tryoutJawaban: { findFirst: async () => undefined, findMany: async () => [] },
      tryoutSubtes: { findFirst: async () => undefined },
    },
    select: () => ({ from: () => ({ innerJoin: () => ({ where: async () => [] }) }) }),
    update: write("update"),
    insert: write("insert"),
  } as unknown as Db;
  return { db, writes };
}

const answer = { sesiId: "sesi-1", sesiSoalId: "soal-sesi-1", pilihanId: "a", isRagu: false };

describe("sesi try out hanya bisa diakses pemiliknya", () => {
  const cases = {
    getSesiSubtesInfo: (db: Db) => tryoutRepo.getSesiSubtesInfo({ db, userId: "orang-lain", sesiSubtesId: "ss-1" }),
    getQuestions: (db: Db) => tryoutRepo.getQuestions({ db, userId: "orang-lain", sesiSubtesId: "ss-1" }),
    submitAnswer: (db: Db) => tryoutRepo.submitAnswer({ db, userId: "orang-lain", ...answer }),
    submitSubtest: (db: Db) => tryoutRepo.submitSubtest({ db, userId: "orang-lain", sesiSubtesId: "ss-1" }),
    autoSubmitSubtest: (db: Db) => tryoutRepo.autoSubmitSubtest({ db, userId: "orang-lain", sesiSubtesId: "ss-1" }),
    getResult: (db: Db) => tryoutRepo.getResult({ db, userId: "orang-lain", sesiId: "sesi-1" }),
  };

  for (const [name, call] of Object.entries(cases)) {
    test(name, async () => {
      const { db, writes } = fakeDb();
      await expect(call(db)).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(writes).toEqual([]);
    });
  }
});

describe("jawaban terkunci setelah subtes ditutup", () => {
  test("diterima selagi subtes berjalan", async () => {
    const { db, writes } = fakeDb();
    await tryoutRepo.submitAnswer({ db, userId: "pemilik", ...answer });
    expect(writes).toContain("insert");
  });

  for (const [name, options] of Object.entries({
    "subtes sudah selesai": { status: "selesai" },
    "subtes sudah expired": { status: "expired" },
    "waktu sudah habis": { deadlineInMs: -5 * MINUTE },
  })) {
    test(`ditolak: ${name}`, async () => {
      const { db, writes } = fakeDb(options);
      await expect(tryoutRepo.submitAnswer({ db, userId: "pemilik", ...answer })).rejects.toMatchObject({
        code: "CONFLICT",
      });
      expect(writes).toEqual([]);
    });
  }

  test("ditolak kalau soal bukan bagian dari sesi yang dikirim", async () => {
    const { db, writes } = fakeDb();
    await expect(
      tryoutRepo.submitAnswer({ db, userId: "pemilik", ...answer, sesiId: "sesi-lain" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(writes).toEqual([]);
  });

  test("submit ulang subtes yang sudah selesai tidak mengubah skor", async () => {
    const { db, writes } = fakeDb({ status: "selesai" });
    const result = await tryoutRepo.submitSubtest({ db, userId: "pemilik", sesiSubtesId: "ss-1" });
    expect(result.alreadyClosed).toBe(true);
    expect(writes).toEqual([]);
  });
});

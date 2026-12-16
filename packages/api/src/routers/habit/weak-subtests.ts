import type { DrizzleDatabase } from "@habitutor/db";
import { subtest } from "@habitutor/db/schema/subtest";
import { cocokkanKelas } from "@habitutor/shared/subtes-kelas";
import { susunPerkembangan } from "../student/tryout/progress-logic";
import { progressRepo } from "../student/tryout/progress-repo";

/**
 * Kode kelas dari subtes terlemah di try out terakhir siswa, skor terendah dulu.
 * Perhitungannya sama dengan "Subtes yang perlu dikejar" di halaman Try Out, supaya sarannya tidak berbeda.
 */
export async function findWeakSubtests(db: DrizzleDatabase, userId: string) {
  const { subtesTerlemah } = susunPerkembangan(await progressRepo.getSesiSelesai({ db, userId }));
  if (subtesTerlemah.length === 0) return [];

  const kelas = await db.select({ shortName: subtest.shortName }).from(subtest);
  const kode = subtesTerlemah.map((item) => cocokkanKelas(item.namaSubtes, kelas)).filter((item) => item !== null);
  return [...new Set(kode)];
}

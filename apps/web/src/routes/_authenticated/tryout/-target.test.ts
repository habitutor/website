import { describe, expect, test } from "bun:test";
import { compareWithTarget, matchProfileTarget, recentUtbkScore } from "./-target";

const session = (judul: string, totalSkor: number, mulaiAt: string, status = "selesai") => ({
  judul,
  totalSkor,
  status,
  mulaiAt: new Date(mulaiAt),
});

describe("recentUtbkScore", () => {
  test("averages the three latest finished UTBK try outs", () => {
    const history = [
      session("Try Out UTBK 1", 500, "2026-10-01"),
      session("Try Out UTBK 2", 600, "2026-10-08"),
      session("Try Out UTBK 3", 650, "2026-10-15"),
      session("Try Out UTBK 4", 700, "2026-10-22", "expired"),
    ];
    expect(recentUtbkScore(history)).toEqual({ score: 650, count: 3 });
  });

  test("skips running sessions, TKA and Mandiri try outs", () => {
    const history = [
      session("Try Out UTBK", 600, "2026-10-01"),
      session("Try Out UTBK baru", 800, "2026-10-09", "berjalan"),
      session("Try Out TKA Matematika", 790, "2026-10-10"),
      session("Simulasi Mandiri UGM", 780, "2026-10-11"),
    ];
    expect(recentUtbkScore(history)).toEqual({ score: 600, count: 1 });
  });

  test("is null without any finished UTBK try out", () => {
    expect(recentUtbkScore([session("Try Out TKA", 700, "2026-10-01")])).toBeNull();
  });
});

describe("compareWithTarget", () => {
  test("says how far below or above the target the score is", () => {
    expect(compareWithTarget(690, 744)).toEqual({ status: "below", points: 54 });
    expect(compareWithTarget(760, 744)).toEqual({ status: "above", points: 16 });
    expect(compareWithTarget(744, 744)).toEqual({ status: "above", points: 0 });
  });
});

describe("matchProfileTarget", () => {
  const universities = [
    { id: 1, namaUniv: "Universitas Indonesia", programStudi: [{ id: 10, nama: "Ilmu Komputer", passedGrade: 744 }] },
    { id: 2, namaUniv: "Universitas Gadjah Mada", programStudi: [{ id: 20, nama: "Hukum", passedGrade: 680 }] },
  ];

  test("finds the university by abbreviation and the program by name", () => {
    const match = matchProfileTarget({ dreamCampus: "UI", dreamMajor: "S1 ilmu  komputer" }, universities);
    expect([match.university?.id, match.prodi?.id]).toEqual([1, 10]);
  });

  test("keeps the university when the program is not in the data", () => {
    const match = matchProfileTarget({ dreamCampus: "UGM", dreamMajor: "Kedokteran" }, universities);
    expect([match.university?.id, match.prodi]).toEqual([2, undefined]);
  });

  test("does not take a program that only contains the dream major", () => {
    const match = matchProfileTarget({ dreamCampus: "UGM", dreamMajor: "Huk" }, universities);
    expect(match.prodi).toBeUndefined();
  });

  test("finds nothing for an unknown or empty campus", () => {
    expect(matchProfileTarget({ dreamCampus: "Universitas Terbuka", dreamMajor: "Hukum" }, universities)).toEqual({});
    expect(matchProfileTarget({ dreamCampus: null, dreamMajor: null }, universities)).toEqual({});
  });
});

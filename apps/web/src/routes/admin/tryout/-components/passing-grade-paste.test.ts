import { describe, expect, test } from "bun:test";
import { planPassingGradePaste } from "./passing-grade-paste";

const existing = [{ id: 1, nama: "Ilmu Komputer", passedGrade: 744 }];
const statuses = (text: string) => planPassingGradePaste(text, existing).map((row) => row.status);

describe("planPassingGradePaste", () => {
  test("reads two columns pasted from Excel", () => {
    expect(planPassingGradePaste("Hukum\t680\r\nPendidikan Dokter\t729\r\n", existing)).toEqual([
      { status: "baru", line: 1, nama: "Hukum", passedGrade: 680 },
      { status: "baru", line: 2, nama: "Pendidikan Dokter", passedGrade: 729 },
    ]);
  });

  test("accepts a semicolon and keeps commas inside the name", () => {
    expect(planPassingGradePaste("Teknik Sipil, Bangunan; 701", [])).toEqual([
      { status: "baru", line: 1, nama: "Teknik Sipil, Bangunan", passedGrade: 701 },
    ]);
  });

  test("skips blank lines and the header row", () => {
    expect(statuses("Nama Program Studi\tPassing Grade\n\nHukum\t680\n")).toEqual(["baru"]);
  });

  test("marks a program that already has the same grade, ignoring case and spacing", () => {
    expect(statuses("  ilmu   KOMPUTER \t744")).toEqual(["sama"]);
  });

  test("marks a program whose grade changed and carries the id and old grade", () => {
    expect(planPassingGradePaste("Ilmu Komputer\t750", existing)).toEqual([
      { status: "berubah", line: 1, nama: "Ilmu Komputer", passedGrade: 750, id: 1, oldGrade: 744 },
    ]);
  });

  test("counts a name repeated inside the paste only once", () => {
    expect(statuses("Hukum\t680\nhukum\t690")).toEqual(["baru", "salah"]);
  });

  test.each([
    ["Hukum 680", "no separator"],
    ["Hukum\t", "empty grade"],
    ["Hukum\t680,5", "decimal grade"],
    ["Hukum\t-1", "negative grade"],
    ["Hukum\t1001", "grade above 1000"],
    ["\t680", "empty name"],
    ["Hukum\t680\t12", "three columns"],
  ])("rejects %p (%s)", (line) => {
    expect(statuses(`Manajemen\t672\n${line}`)).toEqual(["baru", "salah"]);
  });

  test("keeps a first row whose name looks like a header but has a number", () => {
    expect(statuses("Program Studi Nilai\t700")).toEqual(["baru"]);
  });

  test("does not silently drop a bad first data row", () => {
    expect(statuses("Hukum\tabc")).toEqual(["salah"]);
  });
});

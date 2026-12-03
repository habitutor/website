import { describe, expect, test } from "bun:test";
import { type ImportRow, parseImportText, planImport } from "./passing-grade-import";

const rows = (text: string) => parseImportText(text).flatMap((line) => (line.row ? [line.row] : []));
const reasons = (text: string) => parseImportText(text).flatMap((line) => (line.row ? [] : [line.reason]));

describe("parseImportText", () => {
  test("reads an Excel paste with header and all five columns", () => {
    const text =
      "Universitas\tProgram Studi\tPassing Grade\tDaya Tampung\tPeminat\r\nUI\tIlmu  Komputer\t744\t60\t2.500\r\n";
    expect(rows(text)).toEqual([
      { universitas: "UI", nama: "Ilmu Komputer", passedGrade: 744, dayaTampung: 60, peminat: 2500 },
    ]);
  });

  test("accepts semicolons and leaves the optional columns empty", () => {
    expect(rows("Universitas Gadjah Mada; Kedokteran; 733\nUGM;Hukum;680;;900")).toEqual([
      {
        universitas: "Universitas Gadjah Mada",
        nama: "Kedokteran",
        passedGrade: 733,
        dayaTampung: null,
        peminat: null,
      },
      { universitas: "UGM", nama: "Hukum", passedGrade: 680, dayaTampung: null, peminat: 900 },
    ]);
  });

  test("never drops a data row that only looks like a header", () => {
    const text = "Universitas Terbuka;Program Vokasi;500\nUniversitas Terbuka;Prodi Dua;510";
    expect(rows(text).map((row) => row.passedGrade)).toEqual([500, 510]);
  });

  test.each([
    ["UI;Hukum", "two columns"],
    ["UI;Hukum;680;1;2;3", "six columns"],
    [";Hukum;680", "no university"],
    ["UI;;680", "no program"],
    ["UI;Hukum;680,5", "decimal grade"],
    ["UI;Hukum;1001", "grade too high"],
    ["UI;Hukum;680;banyak", "capacity not a number"],
    ["UI;Hukum;680;10;2,5", "applicants not an integer"],
  ])("rejects %p (%s)", (line) => {
    expect(reasons(line)).toHaveLength(1);
  });

  test("counts the same program twice only once, ignoring case and spacing", () => {
    expect(reasons("UI;Hukum;680\nui ; HUKUM ;690")).toEqual(["Prodi ini sudah ada di baris sebelumnya"]);
  });

  test("allows the same program name at two universities", () => {
    expect(rows("UI;Hukum;680\nUGM;Hukum;670")).toHaveLength(2);
  });
});

describe("planImport", () => {
  const existing = [
    {
      id: 1,
      namaUniv: "UI",
      programStudi: [{ id: 10, nama: "Hukum", passedGrade: 680, dayaTampung: 100, peminat: null }],
    },
  ];
  const row = (patch: Partial<ImportRow>): ImportRow => ({
    universitas: "ui",
    nama: "hukum",
    passedGrade: 680,
    dayaTampung: null,
    peminat: null,
    ...patch,
  });
  const status = (patch: Partial<ImportRow>) => planImport([row(patch)], existing).rows[0]!.status;

  test("an empty optional column does not count as a change", () => {
    expect(status({})).toBe("sama");
  });

  test("a new grade, capacity or applicant count counts as a change", () => {
    expect(status({ passedGrade: 690 })).toBe("berubah");
    expect(status({ dayaTampung: 120 })).toBe("berubah");
    expect(status({ peminat: 5 })).toBe("berubah");
  });

  test("lists each unknown university once", () => {
    const plan = planImport([row({ universitas: "ITB" }), row({ universitas: "itb", nama: "STEI" })], existing);
    expect(plan.newUniversities).toEqual(["ITB"]);
    expect(plan.rows.map((r) => r.status)).toEqual(["baru", "baru"]);
  });
});

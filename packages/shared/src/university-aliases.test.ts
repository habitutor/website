import { describe, expect, test } from "bun:test";
import { renameUniversity, suggestUniversityName } from "./university-aliases";

const existing = (...names: string[]) => names.map((namaUniv) => ({ namaUniv }));

describe("suggestUniversityName", () => {
  test("points an abbreviation to the university already in the data", () => {
    expect(suggestUniversityName("UI", existing("Universitas Indonesia"))).toBe("Universitas Indonesia");
    expect(suggestUniversityName(" ugm ", existing("Universitas Gadjah Mada"))).toBe("Universitas Gadjah Mada");
  });

  test("follows the spelling already used in the data", () => {
    expect(suggestUniversityName("IPB", existing("IPB University"))).toBe("IPB University");
    expect(suggestUniversityName("Institut Pertanian Bogor", existing("IPB University"))).toBe("IPB University");
  });

  test("suggests the full name for an abbreviation even when the university is new", () => {
    expect(suggestUniversityName("ITB", [])).toBe("Institut Teknologi Bandung");
  });

  test("leaves full names and unknown universities alone", () => {
    expect(suggestUniversityName("Universitas Indonesia", existing("Universitas Indonesia"))).toBeNull();
    expect(suggestUniversityName("Universitas Indonesia", [])).toBeNull();
    expect(suggestUniversityName("Universitas Terbuka", existing("Universitas Indonesia"))).toBeNull();
  });
});

describe("renameUniversity", () => {
  test("changes only the university column of matching rows, keeping the separator", () => {
    const text = "UI\tHukum\t680\nui ; Psikologi; 690\nUGM;UI dan Masyarakat;600\nUniversitas Indonesia;FK;700";
    expect(renameUniversity(text, "UI", "Universitas Indonesia")).toBe(
      "Universitas Indonesia\tHukum\t680\nUniversitas Indonesia; Psikologi; 690\nUGM;UI dan Masyarakat;600\nUniversitas Indonesia;FK;700",
    );
  });
});

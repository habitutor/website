import { describe, expect, test } from "bun:test";
import { checkHealth } from "./health";

describe("checkHealth", () => {
  test("ok kalau database menjawab", async () => {
    expect(await checkHealth(async () => {})).toEqual({ ok: true });
  });

  test("tidak ok kalau database error, tanpa membocorkan pesan error", async () => {
    const result = await checkHealth(async () => {
      throw new Error("password authentication failed for user x");
    });
    expect(result).toEqual({ ok: false });
  });

  test("tidak ok kalau database terlalu lama menjawab", async () => {
    const result = await checkHealth(() => new Promise<void>(() => {}), 20);
    expect(result).toEqual({ ok: false });
  });
});

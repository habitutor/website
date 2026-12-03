import { describe, expect, test } from "bun:test";
import { parseTryoutSearch } from "./tryout-tab";

describe("parseTryoutSearch", () => {
  test("selalu menulis kunci tab supaya nilai mentah dari URL tertimpa", () => {
    expect(Object.hasOwn(parseTryoutSearch({ tab: "ngawur" }), "tab")).toBe(true);
  });

  test("tab yang dikenal disimpan", () => {
    expect(parseTryoutSearch({ tab: "hasil" })).toEqual({ tab: "hasil" });
    expect(parseTryoutSearch({ tab: "passing_grade" })).toEqual({ tab: "passing_grade" });
  });

  test("tab bawaan tidak ditulis ke URL", () => {
    expect(parseTryoutSearch({ tab: "daftar_tryout" })).toStrictEqual({ tab: undefined });
    expect(parseTryoutSearch({})).toStrictEqual({ tab: undefined });
  });

  test("nilai asing dari URL tidak membuat halaman error", () => {
    expect(parseTryoutSearch({ tab: "ngawur" })).toStrictEqual({ tab: undefined });
    expect(parseTryoutSearch({ tab: 123 })).toStrictEqual({ tab: undefined });
    expect(parseTryoutSearch({ tab: ["hasil"] })).toStrictEqual({ tab: undefined });
  });
});

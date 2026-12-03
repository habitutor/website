import { describe, expect, test } from "bun:test";
import { classPageMeta } from "./class-page-meta";

const titleOf = (meta: ReturnType<typeof classPageMeta>) => meta.find((tag) => "title" in tag);

describe("classPageMeta", () => {
  test("builds a tab title from the section and the subject code", () => {
    expect(titleOf(classPageMeta("pu", "Video"))).toEqual({ title: "Video PU | Habitutor" });
    expect(titleOf(classPageMeta("pbm", "Latihan Soal"))).toEqual({ title: "Latihan Soal PBM | Habitutor" });
  });

  test("class pages stay hidden from search engines", () => {
    expect(classPageMeta("pu", "Kelas")).toContainEqual({ name: "robots", content: "noindex, nofollow" });
  });
});

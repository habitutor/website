import { describe, expect, test } from "bun:test";
import { shareImage } from "./share-image";

const file = () => new Blob(["png"], { type: "image/png" });

describe("shareImage", () => {
  test("opens the share sheet when the device can share files", async () => {
    const shared: unknown[] = [];
    const result = await shareImage(file(), "hasil.png", "teks", {
      canShare: () => true,
      share: async (data) => {
        shared.push(data);
      },
      download: () => {
        throw new Error("tidak boleh mengunduh");
      },
    });
    expect(result).toBe("shared");
    expect(shared).toHaveLength(1);
    expect((shared[0] as { files: File[] }).files[0]!.name).toBe("hasil.png");
    expect((shared[0] as { text: string }).text).toBe("teks");
  });

  test("treats closing the share sheet as cancelled, not an error", async () => {
    const result = await shareImage(file(), "hasil.png", "teks", {
      canShare: () => true,
      share: async () => {
        throw new DOMException("dibatalkan", "AbortError");
      },
      download: () => {
        throw new Error("tidak boleh mengunduh");
      },
    });
    expect(result).toBe("cancelled");
  });

  test("downloads when sharing files is not supported or fails", async () => {
    const downloaded: string[] = [];
    const download = (_: Blob, name: string) => downloaded.push(name);
    expect(await shareImage(file(), "a.png", "t", { canShare: () => false, share: async () => {}, download })).toBe(
      "downloaded",
    );
    expect(
      await shareImage(file(), "b.png", "t", {
        canShare: () => true,
        share: async () => {
          throw new Error("NotAllowedError");
        },
        download,
      }),
    ).toBe("downloaded");
    expect(downloaded).toEqual(["a.png", "b.png"]);
  });
});

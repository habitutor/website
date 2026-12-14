import { describe, expect, mock, test } from "bun:test";

let dbOk = true;
mock.module("@habitutor/api/health", () => ({
  checkHealth: async () => ({ ok: dbOk }),
}));

const { default: server } = await import("./index");

describe("GET /health", () => {
  test("200 dan status ok kalau database sehat", async () => {
    dbOk = true;
    const res = await server.fetch(new Request("http://localhost/health"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "ok" });
  });

  test("503 kalau database bermasalah", async () => {
    dbOk = false;
    const res = await server.fetch(new Request("http://localhost/health"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: "error" });
  });
});

import { describe, expect, it, vi } from "vitest";
import { FetchJsonError, fetchJson } from "@/lib/nasa/http";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("fetchJson", () => {
  it("devuelve el JSON", async () => {
    const fetchImpl = vi.fn(async () => json({ ok: 1 }));
    await expect(fetchJson("https://x.test", { fetchImpl })).resolves.toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("reintenta una vez ante 503 y luego funciona", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json({ ok: 2 }));
    await expect(fetchJson("https://x.test", { fetchImpl })).resolves.toEqual({ ok: 2 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("no reintenta un 404 (la API archivada de Mars Rover Photos)", async () => {
    const fetchImpl = vi.fn(async () => json({}, 404));
    await expect(fetchJson("https://x.test", { fetchImpl, retries: 3 })).rejects.toMatchObject({
      name: "FetchJsonError",
      status: 404,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("falla con un error claro si la respuesta es HTML", async () => {
    const fetchImpl = vi.fn(async () => new Response("<!DOCTYPE html>", { status: 200 }));
    await expect(fetchJson("https://x.test", { fetchImpl })).rejects.toThrow(/no es JSON/);
  });

  it("agota los reintentos ante errores de red", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const error: unknown = await fetchJson("https://x.test", { fetchImpl, retries: 1 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(FetchJsonError);
    expect((error as FetchJsonError).message).toBe("fetch failed");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("corta por timeout", async () => {
    const fetchImpl = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_, reject) =>
          init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)),
        ),
    ) as unknown as typeof fetch;
    await expect(fetchJson("https://x.test", { fetchImpl, timeoutMs: 20, retries: 0 })).rejects.toThrow();
  });
});

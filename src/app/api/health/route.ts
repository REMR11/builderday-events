/**
 * GET /api/health — estado de cada fuente de NASA, sin caché.
 * Útil antes de presentar: si algo está caído, el sitio usará el snapshot.
 */
import { connection } from "next/server";
import { snapshotGeneratedAt } from "@/lib/nasa/fallback";
import { describeError, fetchJson } from "@/lib/nasa/http";
import { libraryUrl } from "@/lib/nasa/image-library";
import { feedUrl } from "@/lib/nasa/mars-feed";

type Check = { name: string; url: string; ok: boolean; ms: number; detail?: string };

async function check(name: string, url: string): Promise<Check> {
  const started = performance.now();
  try {
    await fetchJson(url, { timeoutMs: 5_000, retries: 0 });
    return { name, url, ok: true, ms: Math.round(performance.now() - started) };
  } catch (error) {
    return { name, url, ok: false, ms: Math.round(performance.now() - started), detail: describeError(error) };
  }
}

export async function GET() {
  await connection(); // siempre en tiempo de petición, nunca prerenderizado

  const checks = await Promise.all([
    check("feed-perseverance", feedUrl("perseverance", { latest: "true" })),
    check("feed-curiosity", feedUrl("curiosity", { latest: "true" })),
    check("image-library", libraryUrl("perseverance")),
  ]);
  const ok = checks.every((c) => c.ok);

  return Response.json(
    {
      status: ok ? "ok" : "degraded",
      checkedAt: new Date().toISOString(),
      snapshotGeneratedAt: snapshotGeneratedAt(),
      checks,
    },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}

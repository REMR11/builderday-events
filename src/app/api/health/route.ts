/**
 * GET /api/health — estado de cada fuente de NASA, sin caché.
 * Útil antes de presentar: si algo está caído, esa sección mostrará "no disponible".
 */
import { connection } from "next/server";
import { eonetUrl } from "@/lib/nasa/eonet";
import { epicUrl } from "@/lib/nasa/epic";
import { describeError, fetchJson } from "@/lib/nasa/http";
import { libraryUrl } from "@/lib/nasa/image-library";
import { feedUrl } from "@/lib/nasa/mars-feed";
import { dialAMoonUrl } from "@/lib/nasa/moon";
import { dialAMoonTime } from "@/lib/nasa/normalize-earth";

type Check = { name: string; url: string; ok: boolean; ms: number; detail?: string };

async function check(name: string, url: string): Promise<Check> {
  const started = performance.now();
  try {
    await fetchJson(url, { timeoutMs: 8_000, retries: 0 });
    return { name, url, ok: true, ms: Math.round(performance.now() - started) };
  } catch (error) {
    return { name, url, ok: false, ms: Math.round(performance.now() - started), detail: describeError(error) };
  }
}

export async function GET() {
  await connection(); // siempre en tiempo de petición, nunca prerenderizado

  const now = new Date();
  now.setUTCMinutes(0, 0, 0);
  const checks = await Promise.all([
    check("feed-perseverance", feedUrl("perseverance", { latest: "true" })),
    check("feed-curiosity", feedUrl("curiosity", { latest: "true" })),
    check("image-library", libraryUrl("perseverance")),
    check("epic", epicUrl()),
    check("eonet", eonetUrl({ days: 7, limit: 1 })),
    check("dial-a-moon", dialAMoonUrl(dialAMoonTime(now))),
  ]);
  const ok = checks.every((c) => c.ok);

  return Response.json(
    { status: ok ? "ok" : "degraded", checkedAt: new Date().toISOString(), checks },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}

/**
 * Cliente del feed raw_images de mars.nasa.gov, con caché de Next ("use cache").
 *
 * Las funciones en caché nunca lanzan: devuelven `FetchOutcome` (ver types.ts). Un fallo se
 * guarda solo unos segundos para reintentar pronto; el respaldo lo decide `lib/nasa/index.ts`.
 */
import { cacheLife, cacheTag } from "next/cache";
import { ROVERS, type LiveRoverId } from "@/lib/mars/rovers";
import { describeError, fetchJson } from "@/lib/nasa/http";
import {
  normalizeFeedImages,
  normalizeLatest,
  type RawFeedLatest,
  type RawFeedList,
  type RawFeedSol,
} from "@/lib/nasa/normalize";
import type { FetchOutcome, LatestInfo, MarsPhoto } from "@/lib/nasa/types";

const FEED_BASE = "https://mars.nasa.gov/rss/api/";

/** Perfiles de caché (segundos). Ver ARCHITECTURE.md §7. */
const LATEST_LIFE = { stale: 300, revalidate: 900, expire: 3_600 };
const PAST_SOL_LIFE = { stale: 3_600, revalidate: 86_400, expire: 604_800 };

export function feedUrl(rover: LiveRoverId, params: Record<string, string | number>): string {
  const category = ROVERS[rover].feedCategory;
  if (!category) throw new Error(`El rover ${rover} no tiene feed`);
  const url = new URL(FEED_BASE);
  url.searchParams.set("feed", "raw_images");
  url.searchParams.set("category", category);
  url.searchParams.set("feedtype", "json");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  return url.toString();
}

/** Sol más reciente con fotos y soles recientes. */
export async function fetchLatest(
  rover: LiveRoverId,
): Promise<FetchOutcome<Omit<LatestInfo, "origin">>> {
  "use cache";
  cacheTag("nasa-feed", `latest-${rover}`);
  try {
    const raw = await fetchJson<RawFeedLatest>(feedUrl(rover, { latest: "true" }));
    cacheLife(LATEST_LIFE);
    return { ok: true, data: normalizeLatest(raw) };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

/** Fotos más recientes (listado general, paginado por la API). */
export async function fetchRecent(
  rover: LiveRoverId,
  num: number,
  page: number,
): Promise<FetchOutcome<{ photos: MarsPhoto[]; total: number | null }>> {
  "use cache";
  cacheTag("nasa-feed", `recent-${rover}`);
  try {
    const raw = await fetchJson<RawFeedList>(
      feedUrl(rover, { num, page, order: "sol desc" }),
    );
    if (!Array.isArray(raw.images)) throw new Error("Respuesta sin images[]");
    cacheLife(LATEST_LIFE);
    return {
      ok: true,
      data: { photos: normalizeFeedImages(raw.images, rover), total: raw.total_results ?? null },
    };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

/**
 * Todas las fotos de un sol (`&sol=N`). La API devuelve el sol completo y no pagina ni filtra
 * por cámara: eso se hace en `lib/nasa/index.ts`.
 *
 * @param isSettled true si el sol ya no recibe fotos nuevas (permite cachear más tiempo).
 */
export async function fetchSol(
  rover: LiveRoverId,
  sol: number,
  isSettled: boolean,
): Promise<FetchOutcome<MarsPhoto[]>> {
  "use cache";
  cacheTag("nasa-feed", `sol-${rover}-${sol}`);
  try {
    const raw = await fetchJson<RawFeedSol>(feedUrl(rover, { sol }), { timeoutMs: 12_000 });
    if (!Array.isArray(raw.images)) throw new Error("Respuesta sin images[]");
    cacheLife(isSettled ? PAST_SOL_LIFE : LATEST_LIFE);
    return { ok: true, data: normalizeFeedImages(raw.images, rover) };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

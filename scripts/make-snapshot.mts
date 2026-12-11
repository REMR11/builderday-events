/**
 * Genera src/data/snapshot/snapshot.json con fotos reales de NASA para el modo respaldo.
 *
 *   npm run snapshot
 *
 * Requiere Node ≥ 22.6 (ejecuta TypeScript con --experimental-strip-types) y red hacia
 * mars.nasa.gov e images-api.nasa.gov. Reutiliza los normalizadores de la app.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ROVERS } from "../src/lib/mars/rovers.ts";
import { ARCHIVE_QUERIES } from "../src/lib/nasa/archive-queries.ts";
import {
  normalizeFeedImages,
  normalizeLatest,
  normalizeLibrarySearch,
  type RawFeedLatest,
  type RawFeedList,
  type RawLibrarySearch,
} from "../src/lib/nasa/normalize.ts";
import type { MarsPhoto } from "../src/lib/nasa/types.ts";

const OUT = fileURLToPath(new URL("../src/data/snapshot/snapshot.json", import.meta.url));
const PHOTOS_PER_ROVER = 30;
const MAX_PER_CAMERA = 4;
const ARCHIVE_PER_QUERY = 12;
const LIVE = ["perseverance", "curiosity"] as const;

async function getJson<T>(url: string): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (error) {
      if (attempt === 2) throw new Error(`${url}: ${(error as Error).message}`);
      await new Promise((r) => setTimeout(r, 1_000 * (attempt + 1)));
    }
  }
  throw new Error("inalcanzable");
}

function feedUrl(category: string, params: Record<string, string | number>): string {
  const url = new URL("https://mars.nasa.gov/rss/api/");
  url.search = new URLSearchParams({
    feed: "raw_images",
    category,
    feedtype: "json",
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  }).toString();
  return url.toString();
}

/** Variedad: como mucho MAX_PER_CAMERA fotos por cámara. */
function diverse(photos: MarsPhoto[]): MarsPhoto[] {
  const perCamera = new Map<string, number>();
  const out: MarsPhoto[] = [];
  for (const p of photos) {
    const key = p.camera ?? "?";
    const n = perCamera.get(key) ?? 0;
    if (n >= MAX_PER_CAMERA) continue;
    perCamera.set(key, n + 1);
    out.push({ ...p, origin: "snapshot" });
    if (out.length >= PHOTOS_PER_ROVER) break;
  }
  return out;
}

const rovers: Record<string, unknown> = {};
for (const id of LIVE) {
  const category = ROVERS[id].feedCategory!;
  const latest = normalizeLatest(await getJson<RawFeedLatest>(feedUrl(category, { latest: "true" })));
  const list = await getJson<RawFeedList>(feedUrl(category, { num: 200, page: 0, order: "sol desc" }));
  const photos = diverse(normalizeFeedImages(list.images, id));
  rovers[id] = { latestSol: latest.latestSol, recentSols: latest.recentSols, photos };
  console.log(`${id}: sol ${latest.latestSol}, ${photos.length} fotos`);
}

const archive: Record<string, MarsPhoto[]> = {};
for (const [key, query] of Object.entries(ARCHIVE_QUERIES)) {
  const url = new URL("https://images-api.nasa.gov/search");
  url.searchParams.set("q", query.q);
  url.searchParams.set("media_type", "image");
  if (query.center) url.searchParams.set("center", query.center);
  const raw = await getJson<RawLibrarySearch>(url.toString());
  archive[key] = normalizeLibrarySearch(raw, {
    mustMatch: [...query.mustMatch],
    exclude: [...query.exclude],
    rover: query.rover,
  })
    .slice(0, ARCHIVE_PER_QUERY)
    .map((p) => ({ ...p, origin: "snapshot" as const }));
  console.log(`archivo ${key}: ${archive[key].length} fotos`);
}

await writeFile(
  OUT,
  JSON.stringify({ generatedAt: new Date().toISOString(), rovers, archive }, null, 2) + "\n",
);
console.log(`Escrito ${OUT}`);

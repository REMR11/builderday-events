/** Cliente de EPIC (fotos diarias de la Tierra completa), con caché de Next. */
import { cacheLife, cacheTag } from "next/cache";
import { describeError, fetchJson } from "@/lib/nasa/http";
import { normalizeEpicDay, type RawEpicImage } from "@/lib/nasa/normalize-earth";
import type { EarthImage, FetchOutcome } from "@/lib/nasa/types";

const EPIC_API = "https://epic.gsfc.nasa.gov/api/natural";

/** Primer día con fotos de EPIC. */
export const EPIC_FIRST_DAY = "2015-06-13";

export function epicUrl(date?: string): string {
  return date ? `${EPIC_API}/date/${date}` : EPIC_API;
}

/** Fotos del día más reciente publicado (EPIC suele ir 1–3 días atrasado). */
export async function fetchEpicLatest(): Promise<FetchOutcome<EarthImage[]>> {
  "use cache";
  cacheTag("nasa-epic", "epic-latest");
  try {
    const images = normalizeEpicDay(await fetchJson<RawEpicImage[]>(epicUrl()));
    cacheLife("hours");
    return { ok: true, data: images };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

/** Fotos de un día concreto ("YYYY-MM-DD"). Un día pasado no cambia: caché larga. */
export async function fetchEpicDay(date: string): Promise<FetchOutcome<EarthImage[]>> {
  "use cache";
  cacheTag("nasa-epic", `epic-${date}`);
  try {
    const images = normalizeEpicDay(await fetchJson<RawEpicImage[]>(epicUrl(date)));
    if (images.length) cacheLife("max");
    else cacheLife("hours");
    return { ok: true, data: images };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

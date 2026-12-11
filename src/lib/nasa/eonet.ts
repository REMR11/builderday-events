/** Cliente de EONET v3 (eventos naturales), con caché de Next. */
import { cacheLife, cacheTag } from "next/cache";
import { describeError, fetchJson } from "@/lib/nasa/http";
import { normalizeEonetEvents, type RawEonetEvents } from "@/lib/nasa/normalize-earth";
import type { FetchOutcome, NaturalEvent } from "@/lib/nasa/types";

const EONET_EVENTS = "https://eonet.gsfc.nasa.gov/api/v3/events";
const EVENTS_LIFE = { stale: 300, revalidate: 900, expire: 3_600 };

export function eonetUrl({ days = 30, limit = 200 }: { days?: number; limit?: number } = {}): string {
  const url = new URL(EONET_EVENTS);
  url.searchParams.set("status", "open");
  url.searchParams.set("days", String(days));
  url.searchParams.set("limit", String(limit));
  return url.toString();
}

/** Eventos abiertos con actividad en los últimos `days` días. */
export async function fetchOpenEvents(days = 30): Promise<FetchOutcome<NaturalEvent[]>> {
  "use cache";
  cacheTag("nasa-eonet");
  try {
    const events = normalizeEonetEvents(
      await fetchJson<RawEonetEvents>(eonetUrl({ days }), { timeoutMs: 12_000 }),
    );
    cacheLife(EVENTS_LIFE);
    return { ok: true, data: events };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

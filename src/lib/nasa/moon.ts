/** Cliente de NASA SVS Dial-a-Moon (fase de la Luna para un instante), con caché de Next. */
import { cacheLife, cacheTag } from "next/cache";
import { describeError, fetchJson } from "@/lib/nasa/http";
import { dialAMoonTime, normalizeDialAMoon, type RawDialAMoon } from "@/lib/nasa/normalize-earth";
import type { FetchOutcome, MoonPhase } from "@/lib/nasa/types";

export function dialAMoonUrl(time: string): string {
  return `https://svs.gsfc.nasa.gov/api/dialamoon/${time}`;
}

async function load(time: string): Promise<MoonPhase> {
  return normalizeDialAMoon(await fetchJson<RawDialAMoon>(dialAMoonUrl(time)));
}

/** Luna en un instante "YYYY-MM-DDTHH:mm" (UTC). El pasado no cambia: caché máxima. */
export async function fetchMoonAt(time: string): Promise<FetchOutcome<MoonPhase>> {
  "use cache";
  cacheTag("nasa-moon", `moon-${time}`);
  try {
    const moon = await load(time);
    cacheLife("max");
    return { ok: true, data: moon };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

/**
 * Luna "ahora", redondeada a la hora UTC. La hora se fija dentro de la caché, que vive una hora.
 * No reutiliza fetchMoonAt: un cacheLife explícito aquí taparía el "seconds" de un fallo anidado.
 */
export async function fetchMoonNow(): Promise<FetchOutcome<MoonPhase>> {
  "use cache";
  cacheTag("nasa-moon", "moon-now");
  const now = new Date();
  now.setUTCMinutes(0, 0, 0);
  try {
    const moon = await load(dialAMoonTime(now));
    cacheLife("hours");
    return { ok: true, data: moon };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}

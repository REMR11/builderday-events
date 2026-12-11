import { ROVERS, type Rover } from "@/lib/mars/rovers";
import type { RoverId } from "@/lib/nasa/types";

/**
 * Conversión fecha terrestre → sol de misión (ARCHITECTURE.md §9).
 *
 * Usa el Mars Sol Date (Allison & McEwen 2000) más la longitud del sitio: el sol de misión
 * empieza a la medianoche solar media local, no a la hora del aterrizaje.
 * Validado contra el feed de NASA (Perseverance sol 1000/2000, Curiosity sol 4000/5000).
 */

/** Duración de un sol en segundos terrestres. */
export const SOL_SECONDS = 88_775.244147;
const SOL_DAYS = 1.0274912517;
/** TT − UTC = 37 s de segundos intercalares + 32,184 s. Vigente desde 2017. */
const TT_MINUS_UTC_SECONDS = 69.184;
const JD_UNIX_EPOCH = 2_440_587.5;
const MSD_JD_OFFSET = 2_405_522.0028779;

/** Mars Sol Date (día solar medio en el meridiano cero de Marte) para un instante. */
export function marsSolDate(at: Date): number {
  const jdUtc = at.getTime() / 86_400_000 + JD_UNIX_EPOCH;
  const jdTt = jdUtc + TT_MINUS_UTC_SECONDS / 86_400;
  return (jdTt - MSD_JD_OFFSET) / SOL_DAYS;
}

/** Día solar medio local (LMSD) del sitio de un rover. */
export function localMarsSolDate(rover: Rover, at: Date): number {
  return marsSolDate(at) + rover.longitudeEast / 360;
}

/** Sol de misión en un instante (puede ser negativo antes del aterrizaje). */
export function solAt(roverId: RoverId, at: Date): number {
  const rover = ROVERS[roverId];
  return Math.floor(localMarsSolDate(rover, at)) - rover.solEpoch;
}

/** Hora solar media local (LMST) en horas decimales 0–24. Útil para mostrar y para tests. */
export function localMeanSolarHours(roverId: RoverId, at: Date): number {
  const lmsd = localMarsSolDate(ROVERS[roverId], at);
  return (lmsd - Math.floor(lmsd)) * 24;
}

export type SolForDate =
  | { status: "ok"; sol: number; instant: string }
  | { status: "before-landing"; landedAt: string }
  | { status: "after-mission"; sol: number; endedAt: string }
  | { status: "invalid-date" };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Sol que corresponde a una fecha de calendario elegida por el usuario.
 *
 * Un día terrestre se solapa con dos soles, así que la regla es: el sol en curso al
 * **mediodía** de la zona horaria del usuario.
 *
 * @param isoDate "YYYY-MM-DD"
 * @param utcOffsetMinutes desfase de la zona del usuario respecto de UTC, positivo al este
 *   (El Salvador = -360). Ojo: es el signo opuesto a `Date#getTimezoneOffset()`.
 */
export function solForCalendarDate(
  roverId: RoverId,
  isoDate: string,
  utcOffsetMinutes = 0,
): SolForDate {
  const match = ISO_DATE.exec(isoDate);
  if (!match) return { status: "invalid-date" };
  const [, y, m, d] = match.map(Number);
  const noonUtcMs = Date.UTC(y, m - 1, d, 12, 0, 0) - utcOffsetMinutes * 60_000;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return { status: "invalid-date" };
  }

  const rover = ROVERS[roverId];
  const instant = new Date(noonUtcMs);
  if (instant.getTime() < Date.parse(rover.landedAt)) {
    return { status: "before-landing", landedAt: rover.landedAt };
  }
  const sol = solAt(roverId, instant);
  if (rover.endedAt && instant.getTime() > Date.parse(rover.endedAt)) {
    return { status: "after-mission", sol, endedAt: rover.endedAt };
  }
  return { status: "ok", sol, instant: instant.toISOString() };
}

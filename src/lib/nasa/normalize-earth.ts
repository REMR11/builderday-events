/**
 * Normalizadores puros de EPIC, EONET y Dial-a-Moon (sin red ni caché, probados con fixtures).
 */
import { cleanText, toUtcIso } from "@/lib/nasa/normalize";
import type { EarthImage, MoonPhase, MoonPhaseName, NaturalEvent } from "@/lib/nasa/types";

// ---------- EPIC (epic.gsfc.nasa.gov) ----------

export type RawEpicImage = {
  identifier: string;
  caption?: string;
  /** Nombre de archivo sin extensión, p. ej. "epic_1b_20261208003633". */
  image: string;
  /** "2026-12-08 00:31:45", UTC. */
  date: string;
  centroid_coordinates?: { lat: number; lon: number };
};

const EPIC_ARCHIVE = "https://epic.gsfc.nasa.gov/archive/natural";

/** "2026-12-08 00:31:45" → "2026/12/08" (carpeta del archivo de EPIC). */
function epicFolder(date: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return m ? `${m[1]}/${m[2]}/${m[3]}` : null;
}

export function normalizeEpicImage(raw: RawEpicImage): EarthImage | null {
  const folder = epicFolder(raw.date ?? "");
  const takenAt = toUtcIso(raw.date?.replace(" ", "T"));
  const c = raw.centroid_coordinates;
  if (!folder || !takenAt || !raw.image || !c || !Number.isFinite(c.lat) || !Number.isFinite(c.lon)) {
    return null;
  }
  return {
    id: raw.identifier,
    takenAt,
    caption: cleanText(raw.caption),
    centroid: { lat: c.lat, lon: c.lon },
    sources: {
      thumb: `${EPIC_ARCHIVE}/${folder}/thumbs/${raw.image}.jpg`,
      medium: `${EPIC_ARCHIVE}/${folder}/jpg/${raw.image}.jpg`,
      full: `${EPIC_ARCHIVE}/${folder}/png/${raw.image}.png`,
    },
    credit: "NASA EPIC Team / NOAA DSCOVR",
  };
}

export function normalizeEpicDay(raw: RawEpicImage[]): EarthImage[] {
  if (!Array.isArray(raw)) throw new Error("EPIC: se esperaba una lista");
  return raw
    .map(normalizeEpicImage)
    .filter((x): x is EarthImage => x !== null)
    .sort((a, b) => a.takenAt.localeCompare(b.takenAt));
}

/** Foto cuyo centro está más cerca de una longitud (p. ej. para "ver América"). */
export function closestToLongitude(images: EarthImage[], lon: number): EarthImage | null {
  const dist = (a: number) => Math.abs(((a - lon + 540) % 360) - 180);
  return images.reduce<EarthImage | null>(
    (best, img) => (!best || dist(img.centroid.lon) < dist(best.centroid.lon) ? img : best),
    null,
  );
}

// ---------- EONET v3 (eonet.gsfc.nasa.gov) ----------

type RawGeometry = {
  date?: string;
  type: "Point" | "Polygon" | string;
  coordinates: unknown;
  magnitudeValue?: number | null;
  magnitudeUnit?: string | null;
};

export type RawEonetEvent = {
  id: string;
  title: string;
  link?: string;
  closed?: string | null;
  categories?: { id: string; title: string }[];
  sources?: { id: string; url: string }[];
  geometry?: RawGeometry[];
};

export type RawEonetEvents = { events: RawEonetEvent[] };

const CATEGORY_LABELS: Record<string, string> = {
  wildfires: "Incendio",
  severeStorms: "Tormenta",
  volcanoes: "Volcán",
  seaLakeIce: "Hielo marino",
  floods: "Inundación",
  earthquakes: "Sismo",
  drought: "Sequía",
  dustHaze: "Polvo y bruma",
  landslides: "Deslizamiento",
  manmade: "Origen humano",
  snow: "Nieve",
  tempExtremes: "Temperatura extrema",
  waterColor: "Color del agua",
};

export function categoryLabel(id: string, fallback = id): string {
  return CATEGORY_LABELS[id] ?? fallback;
}

function isLonLat(v: unknown): v is [number, number] {
  return Array.isArray(v) && v.length >= 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]);
}

/** Posición de una geometría: el punto, o el centroide simple del anillo exterior. */
export function geometryPosition(g: RawGeometry): [number, number] | null {
  if (g.type === "Point" && isLonLat(g.coordinates)) return [g.coordinates[0], g.coordinates[1]];
  if (g.type === "Polygon" && Array.isArray(g.coordinates) && Array.isArray(g.coordinates[0])) {
    const ring = (g.coordinates[0] as unknown[]).filter(isLonLat);
    if (!ring.length) return null;
    const lon = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    return [Number(lon.toFixed(4)), Number(lat.toFixed(4))];
  }
  return null;
}

export function normalizeEonetEvent(raw: RawEonetEvent): NaturalEvent {
  const geometry = [...(raw.geometry ?? [])].sort((a, b) =>
    (a.date ?? "").localeCompare(b.date ?? ""),
  );
  const last = geometry.at(-1);
  const cat = raw.categories?.[0];
  return {
    id: raw.id,
    title: cleanText(raw.title),
    category: { id: cat?.id ?? "unknown", label: cat ? categoryLabel(cat.id, cat.title) : "Otro" },
    closedAt: toUtcIso(raw.closed ?? null),
    firstSeenAt: toUtcIso(geometry[0]?.date),
    lastSeenAt: toUtcIso(last?.date),
    position: last ? geometryPosition(last) : null,
    magnitude:
      last && Number.isFinite(last.magnitudeValue) && last.magnitudeUnit
        ? { value: last.magnitudeValue as number, unit: last.magnitudeUnit }
        : null,
    sources: (raw.sources ?? []).filter((s) => s.url),
    link: raw.link ?? `https://eonet.gsfc.nasa.gov/api/v3/events/${raw.id}`,
  };
}

/** Eventos ordenados del más reciente al más antiguo. */
export function normalizeEonetEvents(raw: RawEonetEvents): NaturalEvent[] {
  if (!Array.isArray(raw?.events)) throw new Error("EONET: respuesta sin events[]");
  return raw.events
    .map(normalizeEonetEvent)
    .sort((a, b) => (b.lastSeenAt ?? "").localeCompare(a.lastSeenAt ?? ""));
}

export function countByCategory(events: NaturalEvent[]): { id: string; label: string; count: number }[] {
  const map = new Map<string, { id: string; label: string; count: number }>();
  for (const e of events) {
    const entry = map.get(e.category.id) ?? { ...e.category, count: 0 };
    entry.count++;
    map.set(e.category.id, entry);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

// ---------- Dial-a-Moon (svs.gsfc.nasa.gov) ----------

export type RawDialAMoon = {
  time: string;
  phase: number;
  age: number;
  distance: number;
  image?: { url: string; width: number; height: number; alt_text?: string };
};

const SYNODIC_MONTH = 29.530588;

/**
 * Nombre de la fase: la iluminación decide la forma (nueva, creciente, cuarto, gibosa, llena)
 * y la edad lunar si crece o mengua (antes o después de la mitad del mes sinódico).
 */
export function moonPhaseName(ageDays: number, illumination: number): MoonPhaseName {
  const age = ((ageDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const waxing = age < SYNODIC_MONTH / 2;
  if (illumination < 1) return "nueva";
  if (illumination > 99) return "llena";
  if (illumination >= 40 && illumination <= 60) return waxing ? "cuarto creciente" : "cuarto menguante";
  if (illumination < 40) return waxing ? "creciente" : "menguante";
  return waxing ? "gibosa creciente" : "gibosa menguante";
}

/** La API devuelve http://; las imágenes se sirven igual por https. */
export function toHttps(url: string): string {
  return url.replace(/^http:\/\//, "https://");
}

export function normalizeDialAMoon(raw: RawDialAMoon): MoonPhase {
  if (!raw?.image?.url || !Number.isFinite(raw.phase) || !Number.isFinite(raw.age)) {
    throw new Error("Dial-a-Moon: respuesta incompleta");
  }
  const at = toUtcIso(raw.time) ?? raw.time;
  const name = moonPhaseName(raw.age, raw.phase);
  return {
    at,
    illumination: Math.round(raw.phase * 10) / 10,
    ageDays: Math.round(raw.age * 10) / 10,
    phaseName: name,
    distanceKm: Math.round(raw.distance),
    image: {
      url: toHttps(raw.image.url),
      width: raw.image.width,
      height: raw.image.height,
      alt: `La Luna en fase ${name}, ${Math.round(raw.phase)} % iluminada, vista desde la Tierra`,
    },
  };
}

/** "2026-12-10T12:00" — formato de hora que acepta Dial-a-Moon (UTC, sin segundos). */
export function dialAMoonTime(at: Date): string {
  return at.toISOString().slice(0, 16);
}

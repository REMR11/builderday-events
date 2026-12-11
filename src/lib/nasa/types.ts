/**
 * Modelo de dominio, independiente de NASA (ARCHITECTURE.md §6).
 * Los componentes solo conocen estos tipos; cambiar una fuente implica tocar solo `lib/nasa/`.
 */

export type RoverId = "perseverance" | "curiosity" | "opportunity" | "spirit";

/**
 * De qué API salió un dato. El sitio no guarda contenido de NASA: todo se consume en vivo
 * (con caché de Next) y, si una fuente falla, la UI muestra un estado "no disponible".
 */
export type PhotoOrigin = "raw-feed" | "image-library" | "epic";

export type PhotoSources = {
  small: string;
  medium: string;
  large: string;
  full?: string;
};

export type MarsPhoto = {
  /** `imageid` del feed o `nasa_id` de la Image Library. */
  id: string;
  /** null para fotos de archivo no ligadas a un rover. */
  rover: RoverId | null;
  sol: number | null;
  /** `camera.instrument` del feed (p. ej. "NAVCAM_LEFT"). */
  camera: string | null;
  /** ISO 8601 en UTC. */
  takenAt: string | null;
  title: string;
  caption: string;
  /** Siempre se muestra junto a la foto (p. ej. "NASA/JPL-Caltech"). */
  credit: string;
  sources: PhotoSources;
  /** Página de NASA con la foto original. */
  link: string | null;
  /** Solo la Image Library trae dimensiones. */
  width?: number;
  height?: number;
  origin: PhotoOrigin;
};

/**
 * Resultado para las páginas: los datos o el motivo por el que la fuente no respondió.
 * Nunca hay contenido de respaldo guardado (decisión D10).
 */
export type Live<T> = { status: "ok"; data: T } | { status: "unavailable"; reason: string };

export type PhotoPage = {
  photos: MarsPhoto[];
  /** Total disponible en la fuente antes de paginar, si se conoce. */
  total: number | null;
};

export type LatestInfo = {
  latestSol: number;
  /** Soles recientes con fotos nuevas, del más reciente al más antiguo. */
  recentSols: number[];
  /** ISO UTC de la última actualización del feed. */
  updatedAt: string | null;
};

/**
 * Resultado de una llamada en caché. Los errores no se lanzan desde funciones con "use cache"
 * (pierden su tipo al serializarse), se devuelven como valor.
 */
export type FetchOutcome<T> = { ok: true; data: T } | { ok: false; reason: string };

// ---------- Tierra (EPIC), eventos naturales (EONET) y Luna (Dial-a-Moon) ----------

/** Foto de la Tierra completa tomada por la cámara EPIC del satélite DSCOVR. */
export type EarthImage = {
  /** `identifier` de EPIC (p. ej. "20261208003633"). */
  id: string;
  takenAt: string;
  caption: string;
  /** Punto de la Tierra que queda en el centro de la foto. */
  centroid: { lat: number; lon: number };
  sources: { thumb: string; medium: string; full: string };
  credit: string;
};

export type EventCategoryId =
  | "wildfires"
  | "severeStorms"
  | "volcanoes"
  | "seaLakeIce"
  | "floods"
  | "earthquakes"
  | "drought"
  | "dustHaze"
  | "landslides"
  | "manmade"
  | "snow"
  | "tempExtremes"
  | "waterColor";

/** Evento natural en curso o reciente, según EONET. */
export type NaturalEvent = {
  id: string;
  title: string;
  category: { id: string; label: string };
  /** null si sigue abierto. */
  closedAt: string | null;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  /** Última posición conocida [lon, lat] (centroide si es un polígono). */
  position: [number, number] | null;
  magnitude: { value: number; unit: string } | null;
  sources: { id: string; url: string }[];
  link: string;
};

export type MoonPhaseName =
  | "nueva"
  | "creciente"
  | "cuarto creciente"
  | "gibosa creciente"
  | "llena"
  | "gibosa menguante"
  | "cuarto menguante"
  | "menguante";

/** Cómo se veía la Luna desde la Tierra en un instante (NASA SVS Dial-a-Moon). */
export type MoonPhase = {
  at: string;
  /** Porcentaje iluminado (0–100). */
  illumination: number;
  /** Días desde la última luna nueva. */
  ageDays: number;
  phaseName: MoonPhaseName;
  distanceKm: number;
  image: { url: string; width: number; height: number; alt: string };
};

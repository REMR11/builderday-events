/**
 * Modelo de dominio, independiente de NASA (ARCHITECTURE.md §6).
 * Los componentes solo conocen estos tipos; cambiar una fuente implica tocar solo `lib/nasa/`.
 */

export type RoverId = "perseverance" | "curiosity" | "opportunity" | "spirit";

/** De dónde salió un dato: fuente viva o respaldo estático. */
export type PhotoOrigin = "raw-feed" | "image-library" | "snapshot";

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

/** Lo que reciben las páginas: fotos + de dónde vienen (para el aviso de modo respaldo). */
export type PhotoResult = {
  photos: MarsPhoto[];
  origin: PhotoOrigin;
  /** Total disponible en la fuente antes de paginar, si se conoce. */
  total: number | null;
};

export type LatestInfo = {
  latestSol: number;
  /** Soles recientes con fotos nuevas, del más reciente al más antiguo. */
  recentSols: number[];
  /** ISO UTC de la última actualización del feed. */
  updatedAt: string | null;
  origin: PhotoOrigin;
};

/**
 * Resultado de una llamada en caché. Los errores no se lanzan desde funciones con "use cache"
 * (pierden su tipo al serializarse), se devuelven como valor.
 */
export type FetchOutcome<T> = { ok: true; data: T } | { ok: false; reason: string };

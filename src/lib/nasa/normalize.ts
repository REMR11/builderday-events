/**
 * Normalizadores puros: respuesta cruda de NASA → modelo de dominio.
 * Sin red ni caché, para poder probarlos con fixtures.
 */
import type { LatestInfo, MarsPhoto, RoverId } from "@/lib/nasa/types";

// ---------- Feed raw_images (mars.nasa.gov/rss/api) ----------

export type RawFeedImage = {
  imageid: string;
  sol: number;
  camera?: { instrument?: string } | null;
  caption?: string;
  title?: string;
  credit?: string;
  /** Sin zona horaria ("2026-12-10T19:26:31.035"), es UTC. */
  date_taken_utc?: string;
  date_taken_mars?: string;
  /** "Full" (Perseverance), "full" | "subframe" (Curiosity), "Thumbnail"... */
  sample_type?: string;
  link?: string;
  image_files?: { small?: string; medium?: string; large?: string; full_res?: string };
};

/** Respuesta del listado general (`&num=&page=&order=`). */
export type RawFeedList = {
  images: RawFeedImage[];
  total_results?: number;
  per_page?: string | number;
  page?: number;
};

/** Respuesta filtrada por sol (`&sol=N`): trae todas las fotos del sol, sin paginar. */
export type RawFeedSol = {
  sol: number;
  images: RawFeedImage[];
  num_images?: number;
  most_recent?: string;
};

export type RawFeedLatest = {
  latest_sol: number;
  latest_sols?: number[];
  latest?: string;
};

const DEFAULT_CREDIT = "NASA/JPL-Caltech";

/** "2026-12-10T19:26:31.035" → "2026-12-10T19:26:31.035Z". Devuelve null si no es válida. */
export function toUtcIso(value: string | undefined | null): string | null {
  if (!value) return null;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  const ms = Date.parse(hasZone ? value : `${value}Z`);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Limpia el caption: une espacios dobles y saltos de línea múltiples. */
export function cleanText(value: string | undefined | null): string {
  return (value ?? "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*\n\s*/g, "\n\n")
    .trim();
}

/** Solo fotos completas: se descartan miniaturas y recortes ("subframe"). */
export function isDisplayableFeedImage(raw: RawFeedImage): boolean {
  const type = (raw.sample_type ?? "full").toLowerCase();
  const files = raw.image_files;
  return type === "full" && Boolean(files?.small && (files.medium || files.large));
}

export function normalizeFeedImage(raw: RawFeedImage, rover: RoverId): MarsPhoto {
  const files = raw.image_files ?? {};
  const medium = files.medium ?? files.large ?? files.small ?? "";
  const large = files.large ?? medium;
  return {
    id: raw.imageid,
    rover,
    sol: Number.isFinite(raw.sol) ? raw.sol : null,
    camera: raw.camera?.instrument ?? null,
    takenAt: toUtcIso(raw.date_taken_utc),
    title: cleanText(raw.title) || `Sol ${raw.sol}`,
    caption: cleanText(raw.caption),
    credit: cleanText(raw.credit) || DEFAULT_CREDIT,
    sources: {
      small: files.small ?? medium,
      medium,
      large,
      ...(files.full_res ? { full: files.full_res } : {}),
    },
    link: raw.link ?? null,
    origin: "raw-feed",
  };
}

export function normalizeFeedImages(images: RawFeedImage[], rover: RoverId): MarsPhoto[] {
  const seen = new Set<string>();
  const out: MarsPhoto[] = [];
  for (const raw of images) {
    if (!isDisplayableFeedImage(raw) || seen.has(raw.imageid)) continue;
    seen.add(raw.imageid);
    out.push(normalizeFeedImage(raw, rover));
  }
  return out;
}

export function normalizeLatest(raw: RawFeedLatest): Omit<LatestInfo, "origin"> {
  if (!Number.isFinite(raw.latest_sol)) throw new Error("latest_sol ausente en la respuesta");
  return {
    latestSol: raw.latest_sol,
    recentSols: (raw.latest_sols ?? [raw.latest_sol]).filter(Number.isFinite),
    updatedAt: toUtcIso(raw.latest),
  };
}

/** Filtro de cámara en servidor: la API lo ignora (ARCHITECTURE.md §3). */
export function filterByCamera(photos: MarsPhoto[], camera: string | null | undefined): MarsPhoto[] {
  if (!camera) return photos;
  const wanted = camera.toUpperCase();
  return photos.filter((p) => p.camera?.toUpperCase() === wanted);
}

/** Cámaras presentes en una lista, ordenadas por cantidad de fotos (para el FilterBar). */
export function camerasIn(photos: MarsPhoto[]): { camera: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of photos) if (p.camera) counts.set(p.camera, (counts.get(p.camera) ?? 0) + 1);
  return [...counts]
    .map(([camera, count]) => ({ camera, count }))
    .sort((a, b) => b.count - a.count || a.camera.localeCompare(b.camera));
}

// ---------- NASA Image and Video Library (images-api.nasa.gov) ----------

export type RawLibraryLink = {
  href: string;
  rel?: string;
  render?: string;
  width?: number;
  height?: number;
};

export type RawLibraryItem = {
  href?: string;
  data: {
    nasa_id: string;
    title?: string;
    description?: string;
    date_created?: string;
    center?: string;
    photographer?: string;
    secondary_creator?: string;
    keywords?: string[];
    media_type?: string;
  }[];
  links?: RawLibraryLink[];
};

export type RawLibrarySearch = {
  collection: { items: RawLibraryItem[]; metadata?: { total_hits?: number } };
};

/** Variante por sufijo del nombre de archivo (`~small.jpg`, `~medium.jpg`...). */
function linkBySuffix(links: RawLibraryLink[], suffix: string): RawLibraryLink | undefined {
  return links.find((l) => l.href.includes(`~${suffix}.`));
}

/** Créditos: JPL usa NASA/JPL-Caltech; otros centros "NASA/<centro>" o el fotógrafo. */
export function libraryCredit(data: RawLibraryItem["data"][number]): string {
  if (data.secondary_creator) return cleanText(data.secondary_creator);
  if (data.photographer) return `NASA/${cleanText(data.photographer)}`;
  if (data.center === "JPL") return "NASA/JPL-Caltech";
  return data.center ? `NASA/${data.center}` : "NASA";
}

export function normalizeLibraryItem(item: RawLibraryItem, rover: RoverId | null = null): MarsPhoto | null {
  const data = item.data?.[0];
  const links = (item.links ?? []).filter((l) => (l.render ?? "image") === "image");
  if (!data?.nasa_id || (data.media_type && data.media_type !== "image")) return null;

  const small = linkBySuffix(links, "small") ?? linkBySuffix(links, "thumb");
  const medium = linkBySuffix(links, "medium") ?? small;
  const large = linkBySuffix(links, "large") ?? medium;
  if (!small || !medium || !large) return null;

  return {
    id: data.nasa_id,
    rover,
    sol: null,
    camera: null,
    takenAt: toUtcIso(data.date_created),
    title: cleanText(data.title) || data.nasa_id,
    caption: cleanText(data.description),
    credit: libraryCredit(data),
    sources: { small: small.href, medium: medium.href, large: large.href },
    link: `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}`,
    ...(large.width && large.height ? { width: large.width, height: large.height } : {}),
    origin: "image-library",
  };
}

/**
 * La búsqueda es ruidosa ("mars" trae eventos en Mars, Pennsylvania; "curiosity" trae maquetas).
 * Se exige que alguna palabra clave aparezca en título, descripción o keywords.
 */
export function normalizeLibrarySearch(
  raw: RawLibrarySearch,
  {
    mustMatch = [],
    exclude = [],
    rover = null,
  }: { mustMatch?: string[]; exclude?: string[]; rover?: RoverId | null } = {},
): MarsPhoto[] {
  const needles = mustMatch.map((s) => s.toLowerCase());
  const banned = exclude.map((s) => s.toLowerCase());
  const out: MarsPhoto[] = [];
  for (const item of raw.collection?.items ?? []) {
    const data = item.data?.[0];
    if ((needles.length || banned.length) && data) {
      const haystack = [data.title, data.description, ...(data.keywords ?? [])]
        .join(" ")
        .toLowerCase();
      if (needles.length && !needles.some((n) => haystack.includes(n))) continue;
      if (banned.some((b) => haystack.includes(b))) continue;
    }
    const photo = normalizeLibraryItem(item, rover);
    if (photo) out.push(photo);
  }
  return out;
}

/** Cámaras que suelen dar fotos en color y de paisaje, de mejor a peor, para portadas. */
const SCENIC_CAMERAS = ["MCZ_", "MAST_", "NAVCAM", "NAV_", "FRONT_HAZCAM", "FHAZ"];

/** Elige la foto más "de portada" de una lista (por cámara, conservando el orden reciente). */
export function pickScenicPhoto(photos: MarsPhoto[]): MarsPhoto | null {
  for (const prefix of SCENIC_CAMERAS) {
    const hit = photos.find((p) => p.camera?.toUpperCase().startsWith(prefix));
    if (hit) return hit;
  }
  return photos[0] ?? null;
}

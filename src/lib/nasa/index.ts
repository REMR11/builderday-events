/**
 * API pública de datos para páginas y Route Handlers.
 * Todo se consume en vivo desde NASA (con caché de Next). No hay contenido guardado (D10):
 * si una fuente falla se devuelve `{ status: "unavailable" }` y la UI muestra ese estado.
 */
import { isLiveRoverId, type LiveRoverId } from "@/lib/mars/rovers";
import { fetchOpenEvents } from "@/lib/nasa/eonet";
import { fetchEpicDay, fetchEpicLatest } from "@/lib/nasa/epic";
import { fetchArchive, type ArchiveQueryKey } from "@/lib/nasa/image-library";
import { fetchLatest, fetchRecent, fetchSol } from "@/lib/nasa/mars-feed";
import { fetchMoonAt, fetchMoonNow } from "@/lib/nasa/moon";
import { camerasIn, filterByCamera } from "@/lib/nasa/normalize";
import type {
  EarthImage,
  FetchOutcome,
  LatestInfo,
  Live,
  MarsPhoto,
  MoonPhase,
  NaturalEvent,
  PhotoPage,
} from "@/lib/nasa/types";

export { isLiveRoverId };
export type { EarthImage, LatestInfo, Live, MarsPhoto, MoonPhase, NaturalEvent, PhotoPage };

/** Máximo por página: evita que /api/photos sea un proxy abierto (ARCHITECTURE.md §12). */
export const MAX_PAGE_SIZE = 50;
/** Soles con margen para fotos que llegan tarde: el sol se considera "cerrado" después. */
const SETTLED_AFTER_SOLS = 3;

export class InvalidQueryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidQueryError";
  }
}

function clampLimit(limit: number | undefined, fallback = 24): number {
  if (limit === undefined) return fallback;
  if (!Number.isInteger(limit) || limit < 1) throw new InvalidQueryError("limit debe ser un entero ≥ 1");
  return Math.min(limit, MAX_PAGE_SIZE);
}

/** Convierte el resultado de caché en `Live`, dejando rastro en el log si la fuente falló. */
function toLive<T>(what: string, outcome: FetchOutcome<T>): Live<T> {
  if (outcome.ok) return { status: "ok", data: outcome.data };
  console.warn(`[nasa] ${what}: no disponible (${outcome.reason})`);
  return { status: "unavailable", reason: outcome.reason };
}

// ---------- Marte ----------

export async function getLatestInfo(rover: LiveRoverId): Promise<Live<LatestInfo>> {
  return toLive(`latest ${rover}`, await fetchLatest(rover));
}

export async function getRecentPhotos(
  rover: LiveRoverId,
  { limit, page = 0, camera }: { limit?: number; page?: number; camera?: string | null } = {},
): Promise<Live<PhotoPage>> {
  const num = clampLimit(limit);
  if (!Number.isInteger(page) || page < 0) throw new InvalidQueryError("page debe ser un entero ≥ 0");

  const result = toLive(`recent ${rover}`, await fetchRecent(rover, num, page));
  if (result.status !== "ok") return result;
  return {
    status: "ok",
    data: { photos: filterByCamera(result.data.photos, camera), total: result.data.total },
  };
}

export type SolPhotoPage = PhotoPage & {
  sol: number;
  /** Cámaras del sol completo (antes de filtrar), para el FilterBar. */
  cameras: { camera: string; count: number }[];
};

export async function getSolPhotos(
  rover: LiveRoverId,
  sol: number,
  { limit, offset = 0, camera }: { limit?: number; offset?: number; camera?: string | null } = {},
): Promise<Live<SolPhotoPage>> {
  if (!Number.isInteger(sol) || sol < 0) throw new InvalidQueryError("sol debe ser un entero ≥ 0");
  if (!Number.isInteger(offset) || offset < 0) throw new InvalidQueryError("offset debe ser un entero ≥ 0");
  const num = clampLimit(limit);

  const latest = await getLatestInfo(rover);
  if (latest.status === "ok" && sol > latest.data.latestSol) {
    throw new InvalidQueryError(`El sol ${sol} todavía no ocurre (último: ${latest.data.latestSol})`);
  }
  // Sin dato del último sol no sabemos si el sol está "cerrado": caché corta.
  const isSettled = latest.status === "ok" && sol <= latest.data.latestSol - SETTLED_AFTER_SOLS;

  const result = toLive(`sol ${rover}/${sol}`, await fetchSol(rover, sol, isSettled));
  if (result.status !== "ok") return result;

  const filtered = filterByCamera(result.data, camera);
  return {
    status: "ok",
    data: {
      sol,
      photos: filtered.slice(offset, offset + num),
      total: filtered.length,
      cameras: camerasIn(result.data),
    },
  };
}

export async function getArchivePhotos(key: ArchiveQueryKey): Promise<Live<PhotoPage>> {
  const result = toLive(`archive ${key}`, await fetchArchive(key));
  if (result.status !== "ok") return result;
  return { status: "ok", data: { photos: result.data, total: result.data.length } };
}

// ---------- Tierra, eventos naturales y Luna ----------

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Fotos de la Tierra del último día publicado, o de `date` ("YYYY-MM-DD"). */
export async function getEarthImages(date?: string): Promise<Live<EarthImage[]>> {
  if (date !== undefined && !ISO_DAY.test(date)) {
    throw new InvalidQueryError("date debe tener el formato YYYY-MM-DD");
  }
  return toLive(`epic ${date ?? "latest"}`, await (date ? fetchEpicDay(date) : fetchEpicLatest()));
}

export async function getOpenEvents(days = 30): Promise<Live<NaturalEvent[]>> {
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new InvalidQueryError("days debe ser un entero entre 1 y 365");
  }
  return toLive(`eonet ${days}d`, await fetchOpenEvents(days));
}

/** La Luna ahora, o en un instante "YYYY-MM-DDTHH:mm" (UTC). */
export async function getMoon(time?: string): Promise<Live<MoonPhase>> {
  if (time !== undefined && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)) {
    throw new InvalidQueryError("time debe tener el formato YYYY-MM-DDTHH:mm");
  }
  return toLive(`moon ${time ?? "now"}`, await (time ? fetchMoonAt(time) : fetchMoonNow()));
}

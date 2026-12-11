/**
 * API pública de datos para páginas y Route Handlers.
 * Fuente viva → si falla, snapshot. Siempre devuelve `origin` para el aviso de modo respaldo.
 */
import { isLiveRoverId, type LiveRoverId } from "@/lib/mars/rovers";
import {
  snapshotArchive,
  snapshotLatest,
  snapshotRecent,
  snapshotSol,
} from "@/lib/nasa/fallback";
import { fetchArchive, type ArchiveQueryKey } from "@/lib/nasa/image-library";
import { fetchLatest, fetchRecent, fetchSol } from "@/lib/nasa/mars-feed";
import { camerasIn, filterByCamera } from "@/lib/nasa/normalize";
import type { LatestInfo, MarsPhoto, PhotoResult } from "@/lib/nasa/types";

export { isLiveRoverId };
export type { LatestInfo, MarsPhoto, PhotoResult };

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

function logFallback(what: string, reason: string) {
  console.warn(`[nasa] ${what}: usando snapshot (${reason})`);
}

export async function getLatestInfo(rover: LiveRoverId): Promise<LatestInfo> {
  const result = await fetchLatest(rover);
  if (result.ok) return { ...result.data, origin: "raw-feed" };
  logFallback(`latest ${rover}`, result.reason);
  return snapshotLatest(rover);
}

export async function getRecentPhotos(
  rover: LiveRoverId,
  { limit, page = 0, camera }: { limit?: number; page?: number; camera?: string | null } = {},
): Promise<PhotoResult> {
  const num = clampLimit(limit);
  if (!Number.isInteger(page) || page < 0) throw new InvalidQueryError("page debe ser un entero ≥ 0");

  const result = await fetchRecent(rover, num, page);
  if (result.ok) {
    return { photos: filterByCamera(result.data.photos, camera), origin: "raw-feed", total: result.data.total };
  }
  logFallback(`recent ${rover}`, result.reason);
  const photos = filterByCamera(snapshotRecent(rover), camera);
  return { photos: photos.slice(page * num, (page + 1) * num), origin: "snapshot", total: photos.length };
}

export type SolPhotoResult = PhotoResult & {
  sol: number;
  /** Cámaras del sol completo (antes de filtrar), para el FilterBar. */
  cameras: { camera: string; count: number }[];
};

export async function getSolPhotos(
  rover: LiveRoverId,
  sol: number,
  { limit, offset = 0, camera }: { limit?: number; offset?: number; camera?: string | null } = {},
): Promise<SolPhotoResult> {
  if (!Number.isInteger(sol) || sol < 0) throw new InvalidQueryError("sol debe ser un entero ≥ 0");
  if (!Number.isInteger(offset) || offset < 0) throw new InvalidQueryError("offset debe ser un entero ≥ 0");
  const num = clampLimit(limit);

  const latest = await getLatestInfo(rover);
  if (sol > latest.latestSol) {
    throw new InvalidQueryError(`El sol ${sol} todavía no ocurre (último: ${latest.latestSol})`);
  }
  const isSettled = sol <= latest.latestSol - SETTLED_AFTER_SOLS;

  const result = await fetchSol(rover, sol, isSettled);
  let all: MarsPhoto[];
  let origin: PhotoResult["origin"];
  if (result.ok) {
    all = result.data;
    origin = "raw-feed";
  } else {
    logFallback(`sol ${rover}/${sol}`, result.reason);
    all = snapshotSol(rover, sol);
    origin = "snapshot";
  }

  const filtered = filterByCamera(all, camera);
  return {
    sol,
    photos: filtered.slice(offset, offset + num),
    origin,
    total: filtered.length,
    cameras: camerasIn(all),
  };
}

export async function getArchivePhotos(key: ArchiveQueryKey): Promise<PhotoResult> {
  const result = await fetchArchive(key);
  if (result.ok && result.data.length > 0) {
    return { photos: result.data, origin: "image-library", total: result.data.length };
  }
  logFallback(`archive ${key}`, result.ok ? "sin resultados" : result.reason);
  const photos = snapshotArchive(key);
  return { photos, origin: "snapshot", total: photos.length };
}

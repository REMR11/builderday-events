/**
 * Respaldo estático cuando NASA no responde (ARCHITECTURE.md §8).
 * El snapshot se regenera con `npm run snapshot` y se versiona en el repo.
 */
import snapshotJson from "@/data/snapshot/snapshot.json";
import type { LiveRoverId } from "@/lib/mars/rovers";
import type { LatestInfo, MarsPhoto } from "@/lib/nasa/types";

export type Snapshot = {
  generatedAt: string;
  rovers: Record<LiveRoverId, { latestSol: number; recentSols: number[]; photos: MarsPhoto[] }>;
  archive: Record<string, MarsPhoto[]>;
};

const snapshot = snapshotJson as Snapshot;

const asSnapshot = (photos: MarsPhoto[]): MarsPhoto[] =>
  photos.map((p) => ({ ...p, origin: "snapshot" as const }));

export function snapshotGeneratedAt(): string {
  return snapshot.generatedAt;
}

export function snapshotLatest(rover: LiveRoverId): LatestInfo {
  const r = snapshot.rovers[rover];
  return { latestSol: r.latestSol, recentSols: r.recentSols, updatedAt: snapshot.generatedAt, origin: "snapshot" };
}

export function snapshotRecent(rover: LiveRoverId): MarsPhoto[] {
  return asSnapshot(snapshot.rovers[rover].photos);
}

/** Fotos del snapshot para un sol; si no hay, lista vacía (la UI ofrece el sol más cercano). */
export function snapshotSol(rover: LiveRoverId, sol: number): MarsPhoto[] {
  return asSnapshot(snapshot.rovers[rover].photos.filter((p) => p.sol === sol));
}

/** Soles disponibles en el snapshot, para sugerir "el sol más cercano con fotos". */
export function snapshotSols(rover: LiveRoverId): number[] {
  const sols = snapshot.rovers[rover].photos.map((p) => p.sol).filter((s): s is number => s !== null);
  return [...new Set(sols)].sort((a, b) => b - a);
}

export function snapshotArchive(key: string): MarsPhoto[] {
  return asSnapshot(snapshot.archive[key] ?? []);
}

/** Consultas curadas a la Image Library (sin dependencias de Next, se prueban aisladas). */
import type { RoverId } from "@/lib/nasa/types";

/**
 * Consultas curadas: la búsqueda libre es ruidosa (ARCHITECTURE.md §3). `center=JPL` deja fuera
 * maquetas y eventos de otros centros; `mustMatch` exige la palabra en título/descr./keywords.
 */
export const ARCHIVE_QUERIES = {
  perseverance: {
    q: "perseverance rover mars",
    center: "JPL",
    mustMatch: ["perseverance"],
    // "Perseverance Valley" es un lugar que visitó Opportunity.
    exclude: ["perseverance valley"],
    rover: "perseverance",
  },
  curiosity: { q: "curiosity rover mars", center: "JPL", mustMatch: ["curiosity"], exclude: [], rover: "curiosity" },
  opportunity: { q: "opportunity rover mars", center: "JPL", mustMatch: ["opportunity"], exclude: [], rover: "opportunity" },
  spirit: { q: "spirit rover mars", center: "JPL", mustMatch: ["spirit"], exclude: [], rover: "spirit" },
  viking: { q: "viking lander mars", center: null, mustMatch: ["viking"], exclude: [], rover: null },
} as const satisfies Record<
  string,
  {
    q: string;
    center: string | null;
    mustMatch: readonly string[];
    exclude: readonly string[];
    rover: RoverId | null;
  }
>;

export type ArchiveQueryKey = keyof typeof ARCHIVE_QUERIES;

export function isArchiveQueryKey(value: unknown): value is ArchiveQueryKey {
  return typeof value === "string" && Object.hasOwn(ARCHIVE_QUERIES, value);
}

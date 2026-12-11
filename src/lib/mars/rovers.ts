import type { RoverId } from "@/lib/nasa/types";

export type Rover = {
  id: RoverId;
  name: string;
  /** `category` del feed raw_images de mars.nasa.gov; null si el rover no tiene feed. */
  feedCategory: "mars2020" | "msl" | null;
  /** Aterrizaje, ISO UTC. */
  landedAt: string;
  /** Fin de misión (última comunicación), ISO UTC; null si sigue activa. */
  endedAt: string | null;
  landingSite: string;
  /** Longitud este del sitio de aterrizaje, en grados (0–360). Define la hora solar local. */
  longitudeEast: number;
  /**
   * floor(LMSD) en el sol 0 de la misión (ver lib/mars/sol.ts).
   * Curiosity y Perseverance cuentan el aterrizaje como sol 0; Spirit y Opportunity como sol 1.
   */
  solEpoch: number;
};

export const ROVERS: Record<RoverId, Rover> = {
  perseverance: {
    id: "perseverance",
    name: "Perseverance",
    feedCategory: "mars2020",
    landedAt: "2021-02-18T20:55:00Z",
    endedAt: null,
    landingSite: "Cráter Jezero",
    longitudeEast: 77.45,
    solEpoch: 52304,
  },
  curiosity: {
    id: "curiosity",
    name: "Curiosity",
    feedCategory: "msl",
    landedAt: "2012-08-06T05:17:57Z",
    endedAt: null,
    landingSite: "Cráter Gale",
    longitudeEast: 137.4,
    solEpoch: 49269,
  },
  // ⚠ Spirit y Opportunity: épocas calculadas con la misma fórmula, sin validar contra datos de
  // la misión. No tienen feed; solo se usan en /missions.
  opportunity: {
    id: "opportunity",
    name: "Opportunity",
    feedCategory: null,
    landedAt: "2004-01-25T05:05:00Z",
    endedAt: "2018-06-10T00:00:00Z",
    landingSite: "Meridiani Planum",
    longitudeEast: 354.47,
    solEpoch: 46236,
  },
  spirit: {
    id: "spirit",
    name: "Spirit",
    feedCategory: null,
    landedAt: "2004-01-04T04:35:00Z",
    endedAt: "2010-03-22T00:00:00Z",
    landingSite: "Cráter Gusev",
    longitudeEast: 175.47,
    solEpoch: 46215,
  },
};

/** Rovers con fotos vivas en el feed. */
export const LIVE_ROVERS = ["perseverance", "curiosity"] as const satisfies readonly RoverId[];
export type LiveRoverId = (typeof LIVE_ROVERS)[number];

export function isRoverId(value: unknown): value is RoverId {
  return typeof value === "string" && Object.hasOwn(ROVERS, value);
}

export function isLiveRoverId(value: unknown): value is LiveRoverId {
  return typeof value === "string" && (LIVE_ROVERS as readonly string[]).includes(value);
}

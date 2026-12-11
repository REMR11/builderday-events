/**
 * Lógica pura de las client tools del agente de voz (ElevenLabs).
 *
 * El agente nunca toca el DOM: cada herramienta valida sus parámetros y devuelve la URL a la que
 * hay que navegar más un texto para el agente. Así las tools no dependen del diseño de las páginas
 * y se pueden probar sin navegador. Ver docs/VOICE_AGENT.md.
 */
import { MISSIONS } from "@/lib/mars/missions";
import { ROVERS } from "@/lib/mars/rovers";
import { solForCalendarDate } from "@/lib/mars/sol";
import type { RoverId } from "@/lib/nasa/types";

/** Resultado de una tool: a dónde ir (opcional) y qué responderle al agente. */
export type ToolOutcome = { href?: string; reply: string };

/** Páginas a las que el agente puede llevar al visitante (lista permitida). */
export const PAGES = {
  inicio: "/",
  galeria: "/gallery",
  misiones: "/missions",
  "mi-sol": "/my-sol",
  tierra: "/earth",
  eventos: "/events",
} as const;
export type PageKey = keyof typeof PAGES;

const ROVER_IDS = Object.keys(ROVERS) as RoverId[];
/** Rovers con feed de fotos (los únicos que se pueden filtrar en la galería). */
const GALLERY_ROVERS = ROVER_IDS.filter((id) => ROVERS[id].feedCategory !== null);

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();

const PAGE_ALIASES: Record<string, PageKey> = {
  inicio: "inicio",
  home: "inicio",
  portada: "inicio",
  galeria: "galeria",
  gallery: "galeria",
  fotos: "galeria",
  misiones: "misiones",
  missions: "misiones",
  "mi-sol": "mi-sol",
  "mi sol": "mi-sol",
  "my-sol": "mi-sol",
  "tu dia en marte": "mi-sol",
  "mi dia en marte": "mi-sol",
  tierra: "tierra",
  earth: "tierra",
  "la tierra": "tierra",
  eventos: "eventos",
  events: "eventos",
  "eventos naturales": "eventos",
};

export function parsePage(value: unknown): PageKey | null {
  if (typeof value !== "string") return null;
  return PAGE_ALIASES[fold(value)] ?? null;
}

export function parseRover(value: unknown): RoverId | null {
  if (typeof value !== "string") return null;
  const v = fold(value);
  return ROVER_IDS.find((id) => id === v || fold(ROVERS[id].name) === v) ?? null;
}

/** Instrumento del feed: letras, dígitos y guion bajo, en mayúsculas (p. ej. NAVCAM_LEFT). */
export function parseCamera(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return /^[A-Z0-9_]{2,40}$/.test(v) ? v : null;
}

export function parseSol(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.trim()) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 100_000 ? n : null;
}

const has = (v: unknown) => v !== undefined && v !== null && v !== "";

// ─── navegar ────────────────────────────────────────────────────────────────────────────────────

export function navigate(params: { pagina?: unknown }): ToolOutcome {
  const page = parsePage(params.pagina);
  if (!page) {
    return {
      reply: `No conozco la página "${String(params.pagina ?? "")}". Opciones: ${Object.keys(PAGES).join(", ")}.`,
    };
  }
  return { href: PAGES[page], reply: `Listo, abrí la página ${page}.` };
}

// ─── ver_mision ─────────────────────────────────────────────────────────────────────────────────

export function openMission(params: { rover?: unknown }): ToolOutcome {
  const v = typeof params.rover === "string" ? fold(params.rover) : "";
  const mission = v
    ? MISSIONS.find((m) => m.slug === v || fold(m.name) === v || fold(m.name).split(/\s+/)[0] === v)
    : undefined;
  if (!mission) {
    return { reply: `No conozco esa misión. Opciones: ${MISSIONS.map((m) => m.slug).join(", ")}.` };
  }
  return {
    href: `/missions/${mission.slug}`,
    reply: `Abrí la misión ${mission.name} (${mission.years}, ${mission.site}). ${mission.summary}`,
  };
}

// ─── filtrar_galeria ────────────────────────────────────────────────────────────────────────────

export function filterGallery(params: {
  rover?: unknown;
  camara?: unknown;
  sol?: unknown;
}): ToolOutcome {
  const query = new URLSearchParams();
  const applied: string[] = [];

  if (has(params.rover)) {
    const rover = parseRover(params.rover);
    if (!rover || !GALLERY_ROVERS.includes(rover)) {
      return { reply: `La galería solo tiene fotos de ${GALLERY_ROVERS.join(" y ")}.` };
    }
    query.set("rover", rover);
    applied.push(`rover ${ROVERS[rover].name}`);
  }
  if (has(params.camara)) {
    const camera = parseCamera(params.camara);
    if (!camera) return { reply: "Ese nombre de cámara no es válido (ejemplo: NAVCAM_LEFT)." };
    query.set("camera", camera);
    applied.push(`cámara ${camera}`);
  }
  if (has(params.sol)) {
    const sol = parseSol(params.sol);
    if (sol === null) return { reply: "El sol debe ser un número entero, por ejemplo 1000." };
    query.set("sol", String(sol));
    applied.push(`sol ${sol}`);
  }

  const qs = query.toString();
  return {
    href: qs ? `/gallery?${qs}` : "/gallery",
    reply: applied.length ? `Filtré la galería por ${applied.join(", ")}.` : "Quité los filtros de la galería.",
  };
}

// ─── elegir_fecha_mi_sol ────────────────────────────────────────────────────────────────────────

/**
 * @param utcOffsetMinutes desfase del visitante respecto de UTC, positivo al este
 *   (= -new Date().getTimezoneOffset()).
 */
export function pickMySolDate(params: { fecha?: unknown }, utcOffsetMinutes = 0): ToolOutcome {
  const fecha = typeof params.fecha === "string" ? params.fecha.trim() : "";
  const lines: string[] = [];
  let valid = false;

  for (const rover of GALLERY_ROVERS) {
    const r = solForCalendarDate(rover, fecha, utcOffsetMinutes);
    if (r.status === "invalid-date") {
      return { reply: "La fecha debe tener el formato AAAA-MM-DD y existir en el calendario." };
    }
    valid = true;
    const name = ROVERS[rover].name;
    if (r.status === "ok") lines.push(`${name}: sol ${r.sol}`);
    else if (r.status === "after-mission") lines.push(`${name}: sol ${r.sol} (misión ya terminada)`);
    else lines.push(`${name}: aún no había aterrizado (llegó el ${r.landedAt.slice(0, 10)})`);
  }

  return valid
    ? {
        href: `/my-sol?date=${encodeURIComponent(fecha)}&tz=${utcOffsetMinutes}`,
        reply: `Abrí "Tu día en Marte" para el ${fecha}. ${lines.join(". ")}.`,
      }
    : { reply: "No pude calcular el sol para esa fecha." };
}

// ─── leer_pantalla ──────────────────────────────────────────────────────────────────────────────

/** Foto visible en pantalla, tal como la publica la página que la muestra. */
export type ScreenPhoto = {
  id: string;
  rover: string | null;
  camera: string | null;
  sol: number | null;
  date: string | null;
  title?: string;
};

export type ScreenState = {
  pathname: string;
  search: string;
  photos: ScreenPhoto[];
  openPhotoId: string | null;
};

/** Máximo de fotos que se describen al agente (el contexto del LLM es caro). */
export const MAX_PHOTOS_IN_REPLY = 24;

export function describeScreen(state: ScreenState): string {
  const page =
    (Object.entries(PAGES).find(([, path]) =>
      path === "/" ? state.pathname === "/" : state.pathname.startsWith(path),
    )?.[0] as PageKey | undefined) ?? state.pathname;

  const params = new URLSearchParams(state.search);
  const filters = [...params.entries()].map(([k, v]) => `${k}=${v}`).join(", ");

  const parts = [`Página: ${page} (${state.pathname}).`];
  if (filters) parts.push(`Parámetros: ${filters}.`);
  if (state.openPhotoId) parts.push(`Foto abierta: ${state.openPhotoId}.`);

  if (state.photos.length === 0) {
    parts.push("No hay fotos en pantalla.");
  } else {
    const shown = state.photos.slice(0, MAX_PHOTOS_IN_REPLY);
    parts.push(
      `${state.photos.length} fotos en pantalla${state.photos.length > shown.length ? ` (muestro ${shown.length})` : ""}:`,
    );
    shown.forEach((p, i) => {
      const bits = [p.rover, p.camera, p.sol !== null ? `sol ${p.sol}` : null, p.date].filter(Boolean);
      parts.push(`${i + 1}. id=${p.id}${bits.length ? ` (${bits.join(", ")})` : ""}${p.title ? ` "${p.title}"` : ""}`);
    });
  }
  return parts.join("\n");
}

// ─── abrir_foto ─────────────────────────────────────────────────────────────────────────────────

/**
 * Resuelve qué foto abrir: por `id` exacto o por `posicion` (1 = primera foto en pantalla).
 * Devuelve el id o un mensaje de error para el agente.
 */
export function resolvePhoto(
  photos: ScreenPhoto[],
  params: { id?: unknown; posicion?: unknown },
): { id: string } | { error: string } {
  if (photos.length === 0) {
    return { error: "No hay fotos en pantalla. Abre la galería o Tu día en Marte primero." };
  }
  if (has(params.id)) {
    const id = String(params.id);
    return photos.some((p) => p.id === id) ? { id } : { error: `No hay ninguna foto con id ${id} en pantalla.` };
  }
  if (has(params.posicion)) {
    const n = parseSol(params.posicion); // entero ≥ 0
    if (n === null || n < 1 || n > photos.length) {
      return { error: `La posición debe ir de 1 a ${photos.length}.` };
    }
    return { id: photos[n - 1].id };
  }
  return { error: "Indica el id o la posición de la foto." };
}

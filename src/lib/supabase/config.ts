/**
 * Configuración pública de Supabase. Si faltan las variables, las funciones de comunidad
 * (favoritos, compartir, presencia) se ocultan y el resto del sitio sigue igual.
 * La clave "publishable"/anon es pública por diseño: la seguridad la dan las políticas RLS.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export type FavoriteRef = {
  source: "raw-feed" | "image-library" | "epic";
  nasa_id: string;
  rover: string | null;
  sol: number | null;
  image_url: string;
  link: string | null;
};

const NASA_URL = /^https:\/\/[a-z0-9.-]*nasa\.gov\//;

/** Valida una referencia antes de guardarla (mismas reglas que el CHECK de la tabla). */
export function isValidFavorite(f: FavoriteRef): boolean {
  return (
    ["raw-feed", "image-library", "epic"].includes(f.source) &&
    f.nasa_id.length > 0 &&
    f.nasa_id.length <= 120 &&
    NASA_URL.test(f.image_url) &&
    (f.link === null || NASA_URL.test(f.link)) &&
    (f.sol === null || (Number.isInteger(f.sol) && f.sol >= 0))
  );
}

const SLUG_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** Slug de 8 caracteres para "compartir tu sol". */
export function makeSlug(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return Array.from(random(8), (b) => SLUG_ALPHABET[b % SLUG_ALPHABET.length]).join("");
}

export function isSlug(value: string): boolean {
  return /^[a-z0-9]{8}$/.test(value);
}

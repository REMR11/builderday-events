import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSlug, isSupabaseConfigured } from "@/lib/supabase/config";

export type SharedSol = { slug: string; day: string; tzMinutes: number };

/** Lee un enlace compartido (lectura pública por RLS). null si no existe o no hay Supabase. */
export async function getSharedSol(slug: string): Promise<SharedSol | null> {
  if (!isSupabaseConfigured() || !isSlug(slug)) return null;
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .from("shared_sols")
    .select("slug, day, tz_minutes")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.warn("[supabase] shared_sols:", error.message);
    return null;
  }
  return data ? { slug: data.slug, day: data.day, tzMinutes: data.tz_minutes } : null;
}

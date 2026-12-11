"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";

let client: SupabaseClient | null = null;

/** Cliente del navegador (uno por pestaña), o null si Supabase no está configurado. */
export function getBrowserSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return client;
}

/** Devuelve el id del visitante, creando una sesión anónima la primera vez. */
export async function ensureAnonymousUser(): Promise<string | null> {
  const supabase = getBrowserSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.warn("[supabase] sesión anónima no disponible:", error.message);
    return null;
  }
  return signed.user?.id ?? null;
}

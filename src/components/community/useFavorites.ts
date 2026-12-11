"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { ensureAnonymousUser, getBrowserSupabase } from "@/lib/supabase/browser";
import type { FavoriteRef } from "@/lib/supabase/config";

/**
 * Favoritos del visitante, compartidos por todos los botones de la página (un solo fetch).
 * La sesión anónima se crea solo al guardar el primer favorito.
 */
type Store = { ids: Set<string>; rows: (FavoriteRef & { saved_at: string })[]; loaded: boolean };
let state: Store = { ids: new Set(), rows: [], loaded: false };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function emit(next: Store) {
  state = next;
  listeners.forEach((l) => l());
}

const keyOf = (f: Pick<FavoriteRef, "source" | "nasa_id">) => `${f.source}:${f.nasa_id}`;

async function load() {
  const supabase = getBrowserSupabase();
  if (!supabase) return;
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) {
    emit({ ...state, loaded: true });
    return;
  }
  const { data, error } = await supabase
    .from("favorites")
    .select("source, nasa_id, rover, sol, image_url, link, saved_at")
    .order("saved_at", { ascending: false });
  if (error) console.warn("[supabase] favorites:", error.message);
  const rows = (data ?? []) as Store["rows"];
  emit({ rows, ids: new Set(rows.map(keyOf)), loaded: true });
}

export function useFavoriteIds() {
  const enabled = getBrowserSupabase() !== null;
  const snapshot = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );

  useEffect(() => {
    if (enabled && !state.loaded) loading ??= load();
  }, [enabled]);

  const toggle = useCallback(async (fav: FavoriteRef, save: boolean) => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    if (!(await ensureAnonymousUser())) return;
    const key = keyOf(fav);
    if (save) {
      const { error } = await supabase.from("favorites").insert(fav);
      if (error && error.code !== "23505") return console.warn("[supabase] guardar:", error.message);
      emit({
        ...state,
        ids: new Set(state.ids).add(key),
        rows: [{ ...fav, saved_at: new Date().toISOString() }, ...state.rows.filter((r) => keyOf(r) !== key)],
      });
    } else {
      const { error } = await supabase.from("favorites").delete().match({ source: fav.source, nasa_id: fav.nasa_id });
      if (error) return console.warn("[supabase] quitar:", error.message);
      const ids = new Set(state.ids);
      ids.delete(key);
      emit({ ...state, ids, rows: state.rows.filter((r) => keyOf(r) !== key) });
    }
  }, []);

  return { enabled, ids: snapshot.ids, rows: snapshot.rows, loaded: snapshot.loaded, toggle };
}

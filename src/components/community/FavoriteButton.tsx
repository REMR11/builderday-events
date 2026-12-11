"use client";

import { useState } from "react";
import { isValidFavorite, type FavoriteRef } from "@/lib/supabase/config";
import { useFavoriteIds } from "@/components/community/useFavorites";

/** Estrella para guardar una foto. Solo guarda la referencia; la foto sigue en NASA. */
export function FavoriteButton({ favorite }: { favorite: FavoriteRef }) {
  const { ids, toggle, enabled } = useFavoriteIds();
  const [busy, setBusy] = useState(false);
  if (!enabled || !isValidFavorite(favorite)) return null;
  const key = `${favorite.source}:${favorite.nasa_id}`;
  const saved = ids.has(key);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async (e) => {
        e.preventDefault();
        setBusy(true);
        await toggle(favorite, !saved);
        setBusy(false);
      }}
      aria-pressed={saved}
      aria-label={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
      className={`absolute right-1.5 top-1.5 z-10 flex h-8 w-8 items-center justify-center border bg-ink font-mono text-sm transition-colors ${saved ? "border-rust text-rust" : "border-line-strong text-sand opacity-0 group-hover:opacity-100 focus-visible:opacity-100"}`}
    >
      {saved ? "★" : "☆"}
    </button>
  );
}


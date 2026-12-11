"use client";

import Image from "next/image";
import { useFavoriteIds } from "@/components/community/useFavorites";

export function FavoritesList() {
  const { enabled, loaded, rows, toggle } = useFavoriteIds();
  if (!enabled) return <p className="text-dust">Los favoritos todavía no están activados en este sitio.</p>;
  if (!loaded) return <p className="label">Cargando…</p>;
  if (rows.length === 0) {
    return <p className="text-dust">Aún no guardas fotos. Pasa el cursor por una foto de la galería y toca ☆.</p>;
  }
  return (
    <ol className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-4">
      {rows.map((f) => (
        <li key={`${f.source}:${f.nasa_id}`} className="group relative bg-ink">
          <button
            type="button"
            onClick={() => toggle(f, false)}
            aria-label="Quitar de favoritos"
            className="absolute right-1.5 top-1.5 z-10 flex h-8 w-8 items-center justify-center border border-rust bg-ink font-mono text-sm text-rust"
          >
            ★
          </button>
          <a href={f.link ?? f.image_url}>
            <div className="relative aspect-square">
              <Image src={f.image_url} alt={`Foto ${f.nasa_id}`} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
            <p className="label truncate px-2 py-1.5">
              {f.rover ?? "archivo"}
              {f.sol !== null && ` · sol ${f.sol}`}
            </p>
          </a>
        </li>
      ))}
    </ol>
  );
}

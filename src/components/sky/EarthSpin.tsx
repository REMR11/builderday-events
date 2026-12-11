"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export type SpinFrame = { id: string; src: string; label: string };

/**
 * La Tierra girando: las fotos de EPIC de un día, en secuencia (de este a oeste).
 * Todas las tomas se apilan y solo cambia cuál es visible, así no hay parpadeo al avanzar.
 * Con "reducir movimiento" empieza en pausa.
 */
export function EarthSpin({ frames, sizes, intervalMs = 450 }: { frames: SpinFrame[]; sizes: string; intervalMs?: number }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % frames.length), intervalMs);
    return () => window.clearInterval(id);
  }, [playing, frames.length, intervalMs]);

  if (frames.length === 0) return null;
  const current = frames[index];

  return (
    <figure>
      <div className="relative aspect-square bg-black">
        {frames.map((f, i) => (
          <Image
            key={f.id}
            src={f.src}
            alt={i === index ? `La Tierra vista desde DSCOVR, ${f.label}` : ""}
            aria-hidden={i !== index}
            fill
            sizes={sizes}
            preload={i === 0}
            className={i === index ? "object-contain opacity-100" : "object-contain opacity-0"}
          />
        ))}
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="label border border-line-strong px-3 py-1.5 text-sand hover:border-sand"
          aria-pressed={playing}
        >
          {playing ? "Pausa" : "Girar"}
        </button>
        <input
          type="range"
          min={0}
          max={frames.length - 1}
          value={index}
          onChange={(e) => {
            setPlaying(false);
            setIndex(Number(e.target.value));
          }}
          aria-label="Toma del día"
          className="flex-1 accent-[var(--color-rust)]"
        />
        <span className="label w-28 text-right text-sand" aria-live="off">
          {String(index + 1).padStart(2, "0")}/{String(frames.length).padStart(2, "0")} · {current.label}
        </span>
      </figcaption>
    </figure>
  );
}

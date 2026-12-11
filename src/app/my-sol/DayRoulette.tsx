"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const DAY_MS = 86_400_000;
/** Desde el día siguiente al aterrizaje de Curiosity: siempre hay al menos un rover con fotos. */
const FIRST = Date.UTC(2012, 7, 7);

const MEMORABLE = [
  { date: "2012-08-06", label: "Curiosity aterriza" },
  { date: "2021-02-18", label: "Perseverance aterriza" },
  { date: "2021-04-19", label: "Primer vuelo de Ingenuity" },
  { date: "2024-07-21", label: "Roca «Cheyava Falls»" },
];

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function randomDay(lastMs: number): string {
  return iso(FIRST + Math.floor(Math.random() * ((lastMs - FIRST) / DAY_MS + 1)) * DAY_MS);
}

function tzOffset(): number {
  return -new Date().getTimezoneOffset();
}

/**
 * Ruleta del día: la fecha "rueda" como un contador mecánico y frena sola en un día al azar.
 * Con "reducir movimiento" salta directo al resultado.
 */
export function DayRoulette({ current }: { current: string | null }) {
  const router = useRouter();
  const [shown, setShown] = useState(current ?? "····-··-··");
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!spinning && current) setShown(current);
  }, [current, spinning]);
  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function go(date: string) {
    router.push(`/my-sol?date=${date}&tz=${tzOffset()}`, { scroll: false });
  }

  function spin() {
    if (spinning) return;
    const today = Date.now() - 2 * DAY_MS; // los últimos días aún no tienen todas las fotos
    const target = randomDay(today);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      go(target);
      return;
    }
    setSpinning(true);
    const steps = 22;
    let i = 0;
    const tick = () => {
      i++;
      if (i >= steps) {
        setShown(target);
        setSpinning(false);
        go(target);
        return;
      }
      setShown(randomDay(today));
      // Frena como una ruleta: cada paso tarda un poco más que el anterior.
      timer.current = window.setTimeout(tick, 35 + i * i * 0.9);
    };
    tick();
  }

  return (
    <div className="border border-line-strong p-6 sm:p-8">
      <p className="label mb-4">Ruleta del día</p>
      <div className="flex flex-wrap items-center gap-6">
        <output
          aria-live="polite"
          className={`font-mono text-4xl tabular-nums tracking-tight sm:text-6xl ${spinning ? "text-dust" : "text-sand"}`}
        >
          {shown}
        </output>
        <button
          type="button"
          onClick={spin}
          disabled={spinning}
          className="h-12 border border-rust px-6 font-mono text-xs uppercase tracking-[0.14em] text-rust transition-colors hover:bg-rust hover:text-ink disabled:opacity-50"
        >
          {spinning ? "Girando…" : "Girar"}
        </button>
      </div>
      <p className="label mt-6 mb-2">O salta a un día memorable</p>
      <ul className="flex flex-wrap gap-2">
        {MEMORABLE.map((m) => (
          <li key={m.date}>
            <button
              type="button"
              onClick={() => go(m.date)}
              aria-pressed={current === m.date}
              className={`border px-3 py-1.5 font-mono text-xs ${current === m.date ? "border-rust text-rust" : "border-line text-dust hover:border-sand hover:text-sand"}`}
            >
              {m.label} · {m.date}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

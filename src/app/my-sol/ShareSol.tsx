"use client";

import { useState } from "react";
import { ensureAnonymousUser, getBrowserSupabase } from "@/lib/supabase/browser";
import { makeSlug } from "@/lib/supabase/config";

/** Crea un enlace corto /s/xxxxxxxx que guarda solo la fecha y la zona horaria. */
export function ShareSol({ date, tz }: { date: string; tz: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "copied" | "error">("idle");
  if (!getBrowserSupabase()) return null;

  async function share() {
    setState("busy");
    const supabase = getBrowserSupabase();
    const user = await ensureAnonymousUser();
    if (!supabase || !user) return setState("error");
    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = makeSlug();
      const { error } = await supabase.from("shared_sols").insert({ slug, day: date, tz_minutes: tz });
      if (!error) {
        const link = `${window.location.origin}/s/${slug}`;
        setUrl(link);
        try {
          await navigator.clipboard.writeText(link);
          setState("copied");
        } catch {
          setState("idle");
        }
        return;
      }
      if (error.code !== "23505") break; // 23505 = slug repetido: probar otro
    }
    setState("error");
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        onClick={share}
        disabled={state === "busy"}
        className="h-11 border border-line-strong px-5 font-mono text-xs uppercase tracking-[0.14em] hover:border-sand disabled:opacity-50"
      >
        {state === "busy" ? "Creando enlace…" : "Compartir este día"}
      </button>
      {url && (
        <a href={url} className="font-mono text-sm text-rust underline underline-offset-4">
          {url.replace(/^https?:\/\//, "")}
        </a>
      )}
      {state === "copied" && <span className="label">Copiado</span>}
      {state === "error" && <span className="label text-rust">No se pudo crear el enlace</span>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/** "N explorando ahora": Supabase Realtime Presence. No guarda nada en la base de datos. */
export function PresenceCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const key = crypto.randomUUID();
    const channel = supabase.channel("explorers", { config: { presence: { key } } });
    channel
      .on("presence", { event: "sync" }, () => setCount(Object.keys(channel.presenceState()).length))
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ at: Date.now() });
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  if (count === null) return null;
  return (
    <span className="label flex items-center gap-2" title="Personas con el sitio abierto ahora">
      <span aria-hidden className="inline-block h-1.5 w-1.5 bg-rust" />
      {count} explorando ahora
    </span>
  );
}

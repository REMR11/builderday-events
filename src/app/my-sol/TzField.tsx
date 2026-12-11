"use client";

import { useEffect, useRef } from "react";

/** Envía el desfase horario del navegador (minutos al este de UTC) para calcular "tu mediodía". */
export function TzField() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.value = String(-new Date().getTimezoneOffset());
  }, []);
  return <input ref={ref} type="hidden" name="tz" defaultValue="0" />;
}

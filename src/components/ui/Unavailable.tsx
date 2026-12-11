/** Estado cuando una API de NASA no responde. No hay contenido de respaldo guardado (D10). */
export function Unavailable({ source, className = "" }: { source: string; className?: string }) {
  return (
    <div role="status" className={`border border-dashed border-line-strong px-5 py-8 ${className}`}>
      <p className="label">Fuente no disponible · {source}</p>
      <p className="mt-2 max-w-prose text-sm text-dust">
        La API de NASA no respondió. Este sitio no guarda copias del contenido, así que lo
        mostraremos en cuanto la fuente vuelva (se reintenta en un minuto).
      </p>
    </div>
  );
}

/** Marcador mientras carga una sección con datos vivos. */
export function Loading({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div aria-busy="true" className={`border border-line px-5 py-8 ${className}`}>
      <p className="label">Consultando {label}…</p>
    </div>
  );
}

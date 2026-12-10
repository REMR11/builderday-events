/**
 * Único adorno del sitio: 3 manchas de color difuminadas + grano fino.
 * Va detrás del contenido (aria-hidden). El texto nunca se apoya directo sobre el degradado:
 * el contenido debe tener su propio contraste (ver ARCHITECTURE.md §10).
 */
const grain =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function GlowBackground({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute -left-[10%] top-[5%] h-[55vmax] w-[55vmax] animate-drift rounded-full bg-rust/45 blur-[120px]" />
      <div className="absolute right-[-15%] top-[25%] h-[45vmax] w-[45vmax] animate-drift rounded-full bg-amber/25 blur-[140px] [animation-delay:-8s]" />
      <div className="absolute bottom-[-25%] left-[30%] h-[35vmax] w-[35vmax] animate-drift rounded-full bg-dusk/15 blur-[120px] [animation-delay:-14s]" />
      <div
        className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{ backgroundImage: grain }}
      />
      {/* Desvanecido hacia la base para que la siguiente sección empiece sobre negro */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-b from-transparent to-ink" />
    </div>
  );
}

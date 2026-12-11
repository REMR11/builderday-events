import Link from "next/link";
import { cacheLife } from "next/cache";
import { ROVERS } from "@/lib/mars/rovers";
import { solAt } from "@/lib/mars/sol";

/**
 * Soles actuales de los rovers activos. Cálculo local (sin red), en caché una hora:
 * el sol cambia una vez al día en cada sitio, así que una hora de retraso es aceptable.
 */
export async function RoverSols() {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  const rows = (["perseverance", "curiosity"] as const).map((id) => ({
    id,
    name: ROVERS[id].name,
    site: ROVERS[id].landingSite,
    sol: solAt(id, now),
  }));
  return (
    <>
      {rows.map((r) => (
        <IndexRow key={r.id} href="/gallery" term={r.name} value={`sol ${r.sol}`} note={r.site} />
      ))}
    </>
  );
}

export function IndexRow({
  href,
  term,
  value,
  note,
}: {
  href: string;
  term: string;
  value: string;
  note?: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group grid grid-cols-[7.5rem_1fr_auto] items-baseline gap-4 border-b border-line py-3 transition-colors hover:bg-ink-raised"
      >
        <span className="label">{term}</span>
        <span className="font-mono text-sm text-sand group-hover:text-rust">{value}</span>
        <span className="hidden text-right text-xs text-dust sm:block">{note}</span>
      </Link>
    </li>
  );
}

import Link from "next/link";
import { IndexRow } from "@/components/sky/TodayIndex";
import { Unavailable } from "@/components/ui/Unavailable";
import { formatDateUtc, formatLatLon, formatNumber } from "@/lib/format";
import { getOpenEvents, type NaturalEvent } from "@/lib/nasa";
import { countByCategory } from "@/lib/nasa/normalize-earth";

/** Días de actividad que cuentan como "en curso" en todo el sitio. */
export const EVENT_DAYS = 30;

export function EventsTable({ events }: { events: NaturalEvent[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line-strong">
            <th className="label py-2 pr-4 font-normal">Evento</th>
            <th className="label py-2 pr-4 font-normal">Tipo</th>
            <th className="label py-2 pr-4 font-normal">Última señal</th>
            <th className="label py-2 pr-4 font-normal">Posición</th>
            <th className="label py-2 font-normal">Magnitud</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id} className="border-b border-line align-baseline">
              <td className="py-2.5 pr-4">
                <a
                  href={e.sources[0]?.url ?? e.link}
                  className="text-sand underline decoration-line-strong underline-offset-4 hover:text-rust"
                >
                  {e.title}
                </a>
              </td>
              <td className="py-2.5 pr-4 font-mono text-xs text-dust">{e.category.label}</td>
              <td className="py-2.5 pr-4 font-mono text-xs text-dust">{formatDateUtc(e.lastSeenAt)}</td>
              <td className="py-2.5 pr-4 font-mono text-xs text-dust">
                {e.position ? formatLatLon(e.position[1], e.position[0]) : "—"}
              </td>
              <td className="py-2.5 font-mono text-xs text-dust">
                {e.magnitude ? `${formatNumber(e.magnitude.value, 1)} ${e.magnitude.unit}` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CategoryCounts({ events }: { events: NaturalEvent[] }) {
  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-3">
      {countByCategory(events).map((c) => (
        <li key={c.id} className="flex items-baseline gap-2">
          <span className="font-mono text-2xl text-sand">{c.count}</span>
          <span className="label">{c.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Portada: resumen por tipo y los eventos más recientes. */
export async function EventsPreview() {
  const result = await getOpenEvents(EVENT_DAYS);
  if (result.status !== "ok") return <Unavailable source="EONET (NASA Earth Observatory)" />;
  return (
    <div className="space-y-10">
      <CategoryCounts events={result.data} />
      <EventsTable events={result.data.slice(0, 8)} />
      <Link href="/events" className="label inline-block text-sand underline underline-offset-4 hover:text-rust">
        Ver los {result.data.length} eventos →
      </Link>
    </div>
  );
}

export async function EventsIndexRow() {
  const result = await getOpenEvents(EVENT_DAYS);
  if (result.status !== "ok") return <IndexRow href="/events" term="Eventos" value="no disponible" />;
  return (
    <IndexRow
      href="/events"
      term="Eventos"
      value={`${result.data.length} en curso`}
      note={`EONET · ${EVENT_DAYS} días`}
    />
  );
}

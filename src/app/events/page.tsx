import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryCounts, EVENT_DAYS, EventsTable } from "@/components/sky/EventsPanels";
import { Loading, Unavailable } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";
import { getOpenEvents } from "@/lib/nasa";

export const metadata: Metadata = {
  title: "Eventos naturales en curso",
  description: "Incendios, tormentas, volcanes y otros eventos naturales activos, según NASA EONET.",
};

async function OpenEvents() {
  const result = await getOpenEvents(EVENT_DAYS);
  if (result.status !== "ok") return <Unavailable source="EONET (NASA Earth Observatory)" />;
  if (result.data.length === 0) {
    return <p className="text-dust">No hay eventos abiertos con actividad en los últimos {EVENT_DAYS} días.</p>;
  }
  return (
    <div className="space-y-12">
      <CategoryCounts events={result.data} />
      <EventsTable events={result.data} />
    </div>
  );
}

export default function EventsPage() {
  return (
    <Section
      index="04"
      eyebrow="Eventos naturales · EONET v3"
      title="Lo que está pasando en la Tierra"
      aside={`Eventos abiertos con actividad en los últimos ${EVENT_DAYS} días. Cada uno enlaza a su fuente original.`}
    >
      <Suspense fallback={<Loading label="EONET" />}>
        <OpenEvents />
      </Suspense>
    </Section>
  );
}

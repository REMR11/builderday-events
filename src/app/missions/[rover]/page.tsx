import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PhotoPlate, PhotoSheet } from "@/components/photos/PhotoSheet";
import { DataList } from "@/components/ui/DataList";
import { Loading, Unavailable } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";
import { MISSIONS, findMission, type Mission } from "@/lib/mars/missions";
import { ROVERS } from "@/lib/mars/rovers";
import { getArchivePhotos } from "@/lib/nasa";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ rover: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/missions/[rover]">): Promise<Metadata> {
  const mission = findMission((await params).rover);
  return mission ? { title: mission.name, description: mission.summary } : {};
}

async function Archive({ mission }: { mission: Mission }) {
  const result = await getArchivePhotos(mission.slug);
  if (result.status !== "ok") return <Unavailable source="NASA Image and Video Library" />;
  // Primero fotos reales: ilustraciones, mapas y diagramas van al final.
  const isArt = (t: string) => /illustration|artist|concept|animation|graphic|diagram|map|chart|render/i.test(t);
  const photos = [...result.data.photos].sort((a, b) => Number(isArt(a.title)) - Number(isArt(b.title)));
  const [lead, ...rest] = photos;
  if (!lead) return <p className="text-dust">La Image Library no devolvió fotos para esta misión.</p>;
  return (
    <>
      <PhotoPlate
        src={lead.sources.large}
        alt={lead.title}
        caption={lead.title}
        credit={lead.credit}
        href={lead.link ?? undefined}
        tall={false}
      />
      {rest.length > 0 && (
        <div className="mx-auto mt-16 max-w-page px-6 sm:px-10">
          <p className="label mb-4">Archivo · {rest.length} fotos más</p>
          <PhotoSheet photos={rest.slice(0, 24)} />
        </div>
      )}
    </>
  );
}

export default function MissionPage({ params }: PageProps<"/missions/[rover]">) {
  return (
    <Suspense fallback={<Loading label="la misión" className="mx-6 my-16 sm:mx-10" />}>
      <MissionContent params={params} />
    </Suspense>
  );
}

async function MissionContent({ params }: { params: PageProps<"/missions/[rover]">["params"] }) {
  const mission = findMission((await params).rover);
  if (!mission) notFound();
  const rover = mission.rover ? ROVERS[mission.rover] : null;
  const index = MISSIONS.indexOf(mission);
  const next = MISSIONS[(index + 1) % MISSIONS.length];

  return (
    <>
      <Section index={String(index + 1).padStart(2, "0")} eyebrow={`Misiones · ${mission.years}`}>
        <div className="grid gap-12 lg:grid-cols-[1fr_24rem]">
          <div>
            <h1 className="text-display">{mission.name}</h1>
            <p className="mt-8 max-w-xl text-lg text-dust sm:text-xl">{mission.summary}</p>
          </div>
          <DataList
            className="self-end"
            items={[
              { term: "Sitio", value: mission.site },
              ...mission.facts,
              ...(rover ? [{ term: "Longitud", value: `${rover.longitudeEast}° E` }] : []),
            ]}
          />
        </div>
      </Section>
      <Suspense fallback={<Loading label="el archivo de NASA" className="mx-6 sm:mx-10" />}>
        <Archive mission={mission} />
      </Suspense>
      <Section>
        <Link href={`/missions/${next.slug}`} className="group flex items-baseline justify-between border-t border-line pt-4">
          <span className="label">Siguiente misión</span>
          <span className="font-serif text-4xl group-hover:italic group-hover:text-rust">{next.name} →</span>
        </Link>
      </Section>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Loading, Unavailable } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";
import { formatDateTimeUtc } from "@/lib/format";
import { getRecentPhotos } from "@/lib/nasa";

// Página temporal para elegir la foto de la portada. Las imágenes se piden a NASA al cargar.
export const metadata: Metadata = { title: "Candidatas para la portada", robots: { index: false } };

const ASSETS = "https://images-assets.nasa.gov/image";

const candidates = [
  { id: "PIA26574", file: "large", title: "Un remolino de polvo se cuela en la selfie de Perseverance", year: 2025 },
  { id: "PIA24542", file: "large", title: "Perseverance con el helicóptero Ingenuity", year: 2021 },
  { id: "PIA26344", file: "large", title: "Perseverance junto a la roca «Cheyava Falls»", year: 2024 },
  { id: "PIA22207", file: "large", title: "El monte Sharp detrás de Curiosity", year: 2018 },
  { id: "PIA19400", file: "orig", title: "Atardecer azul en el cráter Gale (Curiosity)", year: 2015 },
  { id: "PIA23727", file: "medium", title: "Primera panorámica en alta resolución de Mastcam-Z", year: 2021 },
  { id: "PIA25407", file: "medium", title: "Panorámica 360° de Curiosity en «Avanavero»", year: 2022 },
];

function Candidate({ n, src, title, meta, href }: { n: string; src: string; title: string; meta: string; href: string }) {
  return (
    <li>
      <figure>
        <div className="relative aspect-[16/9] bg-ink-raised">
          <Image src={src} alt={title} fill sizes="(min-width: 768px) 40rem, 100vw" className="object-cover" />
        </div>
        <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sand">
            <span className="label mr-3 text-rust">{n}</span>
            {title}
          </span>
          <a href={href} className="label underline underline-offset-4 hover:text-sand">
            {meta}
          </a>
        </figcaption>
      </figure>
    </li>
  );
}

async function LiveCandidate() {
  const result = await getRecentPhotos("perseverance", { limit: 50 });
  if (result.status !== "ok" || result.data.photos.length === 0) {
    return <Unavailable source="feed de Perseverance" />;
  }
  const photos = result.data.photos;
  const photo = photos.find((p) => p.camera?.startsWith("MCZ")) ?? photos[0];
  return (
    <ul>
      <Candidate
        n="A"
        src={photo.sources.large}
        title={`En vivo: la foto más reciente de Perseverance (sol ${photo.sol}, ${photo.camera}). Cambia cada día.`}
        meta={formatDateTimeUtc(photo.takenAt)}
        href={photo.link ?? photo.sources.large}
      />
    </ul>
  );
}

export default function PortadaPage() {
  return (
    <Section
      index="—"
      eyebrow="Elegir foto de portada"
      title="Candidatas"
      aside="Dime la letra o el número. Todas se cargan desde los servidores de NASA; no se guarda ninguna."
    >
      <Suspense fallback={<Loading label="el feed de Perseverance" />}>
        <LiveCandidate />
      </Suspense>
      <ul className="mt-12 grid gap-x-8 gap-y-12 md:grid-cols-2">
        {candidates.map((c, i) => (
          <Candidate
            key={c.id}
            n={String(i + 1)}
            src={`${ASSETS}/${c.id}/${c.id}~${c.file}.jpg`}
            title={c.title}
            meta={`${c.id} · ${c.year}`}
            href={`https://images.nasa.gov/details/${c.id}`}
          />
        ))}
      </ul>
    </Section>
  );
}

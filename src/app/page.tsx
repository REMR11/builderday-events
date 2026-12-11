import Image from "next/image";
import { Suspense } from "react";
import { EarthIndexRow, EarthPreview } from "@/components/sky/EarthPanels";
import { EventsIndexRow, EventsPreview } from "@/components/sky/EventsPanels";
import { MoonIndexRow, MoonPanel } from "@/components/sky/MoonPanel";
import { IndexRow, RoverSols } from "@/components/sky/TodayIndex";
import { ButtonLink } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";

// Foto fija de la portada (Image Library). En la Fase 3 se suma "Última foto desde Marte" en vivo.
const heroPhoto = {
  src: "https://images-assets.nasa.gov/image/PIA24921/PIA24921~large.jpg",
  width: 1920,
  height: 538,
  alt: "Panorámica del antiguo delta del cráter Jezero, con rocas en primer plano, tomada por la cámara Mastcam-Z de Perseverance",
  credit: "NASA/JPL-Caltech/ASU/MSSS",
  caption: "Delta del cráter Jezero · Perseverance · Mastcam-Z",
};

function PendingRow({ term }: { term: string }) {
  return <IndexRow href="#" term={term} value="consultando…" />;
}

export default function Home() {
  return (
    <>
      <section className="mx-auto grid w-full max-w-page gap-12 px-6 pb-12 pt-16 sm:px-10 lg:grid-cols-[1fr_28rem] lg:gap-16 lg:pt-24">
        <div>
          <p className="label mb-8">Registro diario · fotos y datos de NASA en vivo</p>
          <h1 className="text-display font-semibold">
            Marte,
            <br />
            hoy<span className="text-rust">.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg text-dust sm:text-xl">
            Las fotos que los rovers envían cada día, sin filtros. Y alrededor, la Tierra vista desde el
            espacio, la Luna de esta noche y los eventos naturales en curso.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/gallery">Ver la galería</ButtonLink>
            <ButtonLink href="/my-sol" variant="ghost">
              Tu día en Marte
            </ButtonLink>
          </div>
        </div>

        <aside aria-label="Hoy" className="self-end">
          <p className="label mb-3 text-sand">Hoy</p>
          <ul className="border-t border-line-strong">
            <Suspense fallback={<PendingRow term="Rovers" />}>
              <RoverSols />
            </Suspense>
            <Suspense fallback={<PendingRow term="Luna" />}>
              <MoonIndexRow />
            </Suspense>
            <Suspense fallback={<PendingRow term="Tierra" />}>
              <EarthIndexRow />
            </Suspense>
            <Suspense fallback={<PendingRow term="Eventos" />}>
              <EventsIndexRow />
            </Suspense>
          </ul>
        </aside>
      </section>

      <section className="mx-auto w-full max-w-page px-6 sm:px-10">
        <figure>
          <Image
            src={heroPhoto.src}
            width={heroPhoto.width}
            height={heroPhoto.height}
            alt={heroPhoto.alt}
            sizes="(min-width: 80rem) 80rem, 100vw"
            preload
            className="h-auto w-full"
          />
          <figcaption className="mt-3 flex flex-col gap-1 sm:flex-row sm:justify-between">
            <span className="label text-sand">Fig. 01 · {heroPhoto.caption}</span>
            <span className="label">Crédito: {heroPhoto.credit}</span>
          </figcaption>
        </figure>
      </section>

      <Section index="02" eyebrow="Tierra · EPIC" title="Nuestro planeta, desde un millón y medio de km">
        <Suspense fallback={<Loading label="EPIC" />}>
          <EarthPreview />
        </Suspense>
      </Section>

      <Section id="luna" index="03" eyebrow="Luna · Dial-a-Moon" title="La Luna, ahora">
        <Suspense fallback={<Loading label="Dial-a-Moon" />}>
          <MoonPanel />
        </Suspense>
      </Section>

      <Section
        index="04"
        eyebrow="Eventos naturales · EONET"
        title="Lo que está pasando en la Tierra"
        aside="Incendios, tormentas, volcanes y más, con actividad en los últimos 30 días."
      >
        <Suspense fallback={<Loading label="EONET" />}>
          <EventsPreview />
        </Suspense>
      </Section>
    </>
  );
}

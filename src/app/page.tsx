import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlowBackground } from "@/components/ui/GlowBackground";
import { Section } from "@/components/ui/Section";

// Hero estático (Fase 1). En la Fase 3 se reemplaza por "Última foto desde Marte".
const heroPhoto = {
  src: "https://images-assets.nasa.gov/image/PIA24921/PIA24921~large.jpg",
  width: 1920,
  height: 538,
  alt: "Panorámica del antiguo delta del cráter Jezero, con rocas en primer plano, tomada por la cámara Mastcam-Z de Perseverance",
  credit: "NASA/JPL-Caltech/ASU/MSSS",
  caption: "Delta del cráter Jezero · Perseverance · Mastcam-Z",
};

export default function Home() {
  return (
    <>
      <section className="relative isolate flex min-h-[92svh] flex-col justify-end overflow-hidden">
        <GlowBackground />
        <div className="relative mx-auto w-full max-w-page px-6 pb-16 pt-40 sm:px-10">
          <div className="mb-8 flex flex-wrap gap-2">
            <Chip>Perseverance · sol 2064</Chip>
            <Chip>Curiosity · sol 5099</Chip>
          </div>
          <h1 className="max-w-[12ch] text-display font-semibold">
            Marte, <span className="text-rust">hoy.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg text-dust sm:text-xl">
            Las fotos que los rovers de NASA envían cada día, sin filtros. Y el sol marciano en el
            que cayó cualquier fecha de tu vida.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/gallery">Ver la galería</ButtonLink>
            <ButtonLink href="/my-sol" variant="ghost">
              Tu día en Marte
            </ButtonLink>
          </div>
        </div>
      </section>

      <Section eyebrow="Jezero · 18,4° N 77,5° E" className="pt-0">
        <figure>
          <div className="overflow-hidden rounded-2xl border border-ink-line bg-ink-raised">
            <Image
              src={heroPhoto.src}
              width={heroPhoto.width}
              height={heroPhoto.height}
              alt={heroPhoto.alt}
              sizes="(min-width: 76rem) 76rem, 100vw"
              className="h-auto w-full"
            />
          </div>
          <figcaption className="mt-4 flex flex-col gap-1 font-mono text-xs text-dust sm:flex-row sm:justify-between">
            <span>{heroPhoto.caption}</span>
            <span>Crédito: {heroPhoto.credit}</span>
          </figcaption>
        </figure>
      </Section>
    </>
  );
}

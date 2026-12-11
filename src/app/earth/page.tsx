import type { Metadata } from "next";
import { Suspense } from "react";
import { EarthFigure, spinFrames } from "@/components/sky/EarthPanels";
import { EarthSpin } from "@/components/sky/EarthSpin";
import { Loading, Unavailable } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";
import { formatDateUtc } from "@/lib/format";
import { getEarthImages } from "@/lib/nasa";

export const metadata: Metadata = {
  title: "La Tierra hoy",
  description: "Las fotos más recientes de la Tierra completa tomadas por la cámara EPIC de NASA.",
};

async function EarthDay() {
  const result = await getEarthImages();
  if (result.status !== "ok" || result.data.length === 0) {
    return <Unavailable source="EPIC (NASA/NOAA DSCOVR)" />;
  }
  const images = result.data;
  return (
    <>
      <div className="mx-auto mb-20 max-w-2xl">
        <EarthSpin frames={spinFrames(images)} sizes="(min-width: 672px) 42rem, 100vw" />
      </div>
      <p className="label mb-8">
        {images.length} fotos · {formatDateUtc(images[0].takenAt)} · de este a oeste, según gira el planeta
      </p>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image, i) => (
          <li key={image.id}>
            <EarthFigure
              image={image}
                            sizes="(min-width: 1024px) 26rem, (min-width: 640px) 50vw, 100vw"
            />
          </li>
        ))}
      </ul>
      <p className="mt-12 text-sm text-dust">
        Crédito: {images[0].credit}. Fotos servidas directamente por{" "}
        <a className="underline underline-offset-4 hover:text-sand" href="https://epic.gsfc.nasa.gov/">
          epic.gsfc.nasa.gov
        </a>
        ; toca una para abrir el original en alta resolución.
      </p>
    </>
  );
}

export default function EarthPage() {
  return (
    <Section
      index="02"
      eyebrow="Tierra · EPIC · DSCOVR"
      title="La Tierra, el último día publicado"
      aside="DSCOVR orbita el punto L1, a 1,5 millones de km. Desde ahí siempre ve el lado de día."
    >
      <Suspense fallback={<Loading label="EPIC" />}>
        <EarthDay />
      </Suspense>
    </Section>
  );
}

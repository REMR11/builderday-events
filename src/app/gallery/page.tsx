import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PhotoSheet } from "@/components/photos/PhotoSheet";
import { Loading, Unavailable } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";
import { LIVE_ROVERS, ROVERS, isLiveRoverId, type LiveRoverId } from "@/lib/mars/rovers";
import { InvalidQueryError, getLatestInfo, getRecentPhotos, getSolPhotos, type MarsPhoto } from "@/lib/nasa";

export const metadata: Metadata = {
  title: "Galería",
  description: "Las fotos crudas más recientes de Perseverance y Curiosity, tal como llegan de Marte.",
};

type Search = Promise<{ [key: string]: string | string[] | undefined }>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

async function GalleryContent({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const roverParam = first(sp.rover);
  const rover: LiveRoverId = isLiveRoverId(roverParam) ? roverParam : "perseverance";
  const solParam = first(sp.sol);
  const sol = solParam && /^\d+$/.test(solParam) ? Number(solParam) : null;
  // Filtro por instrumento (lo usa el agente de voz): "NAVCAM" encuentra NAVCAM_LEFT y NAVCAM_RIGHT.
  const cameraParam = first(sp.camera)?.toUpperCase();
  const camera = cameraParam && /^[A-Z0-9_]{2,40}$/.test(cameraParam) ? cameraParam : null;

  const latest = await getLatestInfo(rover);
  let photos: MarsPhoto[] | null = null;
  let heading = "Lo más reciente";
  let error: string | null = null;
  try {
    if (sol !== null) {
      const r = await getSolPhotos(rover, sol, { limit: 48 });
      if (r.status === "ok") photos = r.data.photos;
      heading = `Sol ${sol}`;
    } else {
      const r = await getRecentPhotos(rover, { limit: 48 });
      if (r.status === "ok") photos = r.data.photos;
    }
  } catch (e) {
    if (e instanceof InvalidQueryError) error = e.message;
    else throw e;
  }
  if (photos && camera) {
    photos = photos.filter((p) => p.camera?.toUpperCase().startsWith(camera));
    heading += ` · ${camera}`;
  }

  return (
    <>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
        <nav aria-label="Rover" className="flex gap-6">
          {LIVE_ROVERS.map((id) => (
            <Link
              key={id}
              href={`/gallery?rover=${id}`}
              aria-current={id === rover ? "page" : undefined}
              className={`font-serif text-3xl sm:text-4xl ${id === rover ? "text-sand italic" : "text-dust hover:text-sand"}`}
            >
              {ROVERS[id].name}
            </Link>
          ))}
        </nav>
        <form action="/gallery" className="flex items-end gap-3">
          <input type="hidden" name="rover" value={rover} />
          <label className="flex flex-col gap-1">
            <span className="label">Ir a un sol</span>
            <input
              name="sol"
              type="number"
              min={0}
              max={latest.status === "ok" ? latest.data.latestSol : undefined}
              defaultValue={sol ?? undefined}
              placeholder={latest.status === "ok" ? String(latest.data.latestSol) : "sol"}
              className="h-11 w-32 border border-line-strong bg-ink px-3 font-mono text-sm text-sand"
            />
          </label>
          <button type="submit" className="h-11 border border-line-strong px-4 font-mono text-xs uppercase tracking-[0.14em] hover:border-sand">
            Ver
          </button>
        </form>
      </div>

      <p className="label mb-4">
        {heading} · {ROVERS[rover].name} · {ROVERS[rover].landingSite}
        {latest.status === "ok" && ` · último sol ${latest.data.latestSol}`}
      </p>

      {error ? (
        <p className="text-dust">{error}</p>
      ) : photos === null ? (
        <Unavailable source={`feed de ${ROVERS[rover].name}`} />
      ) : photos.length === 0 ? (
        <p className="text-dust">No hay fotos completas para este sol. Prueba con otro.</p>
      ) : (
        <PhotoSheet photos={photos} />
      )}
    </>
  );
}

export default function GalleryPage({ searchParams }: PageProps<"/gallery">) {
  return (
    <Section
      index="01"
      eyebrow="Galería · imágenes crudas"
      title={
        <>
          Lo que vieron <em>hoy</em>
        </>
      }
      aside="Fotos sin procesar tal como llegan de Marte. Pasa el cursor para verlas en color; toca una para abrirla en NASA."
    >
      <Suspense fallback={<Loading label="el feed de los rovers" />}>
        <GalleryContent searchParams={searchParams} />
      </Suspense>
    </Section>
  );
}

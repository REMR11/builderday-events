import Image from "next/image";
import { FavoriteButton } from "@/components/community/FavoriteButton";
import { VoicePhotos } from "@/components/voice/VoicePhotos";
import type { MarsPhoto } from "@/lib/nasa";

/**
 * Hoja de contactos: miniaturas cuadradas, sin márgenes entre sí, con número de cuadro.
 * Cada foto se sirve desde NASA y enlaza a su página original.
 */
export function PhotoSheet({ photos, columns = "wide" }: { photos: MarsPhoto[]; columns?: "wide" | "narrow" }) {
  const grid =
    columns === "wide"
      ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
      : "grid-cols-2 sm:grid-cols-3";
  return (
    <>
    <VoicePhotos
      photos={photos.map((p) => ({
        id: p.id,
        rover: p.rover,
        camera: p.camera,
        sol: p.sol,
        date: p.takenAt,
        title: p.title,
        src: p.sources.large ?? p.sources.medium,
        alt: p.caption ? p.caption.slice(0, 180) : p.title,
        credit: p.credit,
        link: p.link,
      }))}
    />
    <ol className={`grid gap-px bg-line ${grid}`}>
      {photos.map((photo, i) => (
        <li key={photo.id} className="group relative bg-ink">
          <FavoriteButton
            favorite={{
              source: photo.origin,
              nasa_id: photo.id,
              rover: photo.rover,
              sol: photo.sol,
              image_url: photo.sources.medium,
              link: photo.link,
            }}
          />
          <a href={photo.link ?? photo.sources.full ?? photo.sources.large} title={photo.title}>
            <div className="relative aspect-square overflow-hidden">
              <Image
                src={photo.sources.medium}
                alt={photo.caption ? photo.caption.slice(0, 180) : photo.title}
                fill
                sizes={columns === "wide" ? "(min-width: 1280px) 16vw, (min-width: 640px) 33vw, 50vw" : "(min-width: 640px) 33vw, 50vw"}
                className="object-cover transition-[filter] duration-300 group-hover:grayscale-0 sm:grayscale"
              />
            </div>
            <div className="flex items-baseline justify-between gap-2 px-2 py-1.5">
              <span className="label text-sand">{String(i + 1).padStart(2, "0")}</span>
              <span className="label truncate">{photo.camera ?? photo.credit}</span>
            </div>
          </a>
        </li>
      ))}
    </ol>
    </>
  );
}

/** Foto a sangre: ocupa todo el ancho, con pie de foto tipo libro. */
export function PhotoPlate({
  src,
  alt,
  caption,
  credit,
  href,
  preload = false,
  tall = true,
}: {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  href?: string;
  preload?: boolean;
  tall?: boolean;
}) {
  return (
    <figure className="w-full">
      <div className={`relative w-full bg-ink-raised ${tall ? "h-[78svh] min-h-[28rem]" : "aspect-[21/9]"}`}>
        <Image src={src} alt={alt} fill preload={preload} sizes="100vw" className="object-cover" />
      </div>
      <figcaption className="mx-auto flex max-w-page flex-col gap-1 px-6 pt-3 sm:flex-row sm:justify-between sm:px-10">
        <span className="label text-sand">
          {href ? (
            <a href={href} className="underline decoration-line-strong underline-offset-4 hover:text-rust">
              {caption}
            </a>
          ) : (
            caption
          )}
        </span>
        <span className="label">{credit}</span>
      </figcaption>
    </figure>
  );
}

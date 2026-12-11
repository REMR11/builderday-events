import Image from "next/image";
import Link from "next/link";
import { EarthSpin, type SpinFrame } from "@/components/sky/EarthSpin";
import { IndexRow } from "@/components/sky/TodayIndex";
import { Unavailable } from "@/components/ui/Unavailable";
import { formatDateTimeUtc, formatDateUtc, formatLatLon } from "@/lib/format";
import { getEarthImages, type EarthImage } from "@/lib/nasa";
import { closestToLongitude } from "@/lib/nasa/normalize-earth";

/** Longitud de referencia para la portada: centro de América (el público principal). */
const AMERICAS_LON = -90;

export function EarthFigure({
  image,
  sizes,
  preload = false,
}: {
  image: EarthImage;
  sizes: string;
  preload?: boolean;
}) {
  return (
    <figure>
      <a href={image.sources.full} title="Abrir la imagen original en NASA">
        <Image
          src={image.sources.medium}
          width={1080}
          height={1080}
          alt={`La Tierra completa vista desde el satélite DSCOVR, centrada en ${formatLatLon(image.centroid.lat, image.centroid.lon)}`}
          sizes={sizes}
          preload={preload}
          className="h-auto w-full bg-black"
        />
      </a>
      <figcaption className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1">
        <span className="label text-sand">{formatDateTimeUtc(image.takenAt)}</span>
        <span className="label">{formatLatLon(image.centroid.lat, image.centroid.lon)}</span>
      </figcaption>
    </figure>
  );
}

const timeUtc = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });

/** Cuadros para la animación (URLs de NASA; nada se guarda). */
export function spinFrames(images: EarthImage[]): SpinFrame[] {
  return images.map((img) => ({
    id: img.id,
    src: img.sources.medium,
    label: `${timeUtc.format(new Date(img.takenAt))} UTC`,
  }));
}

/** Portada: la Tierra girando con las tomas del último día de EPIC. */
export async function EarthPreview() {
  const result = await getEarthImages();
  if (result.status !== "ok" || result.data.length === 0) {
    return <Unavailable source="EPIC (NASA/NOAA DSCOVR)" />;
  }
  const image = closestToLongitude(result.data, AMERICAS_LON) ?? result.data[0];
  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,30rem)_1fr] md:items-center">
      <EarthSpin frames={spinFrames(result.data)} sizes="(min-width: 768px) 30rem, 100vw" />
      <div className="max-w-prose space-y-4 text-dust">
        <p className="text-lg text-sand">
          {result.data.length} fotos de la Tierra completa, tomadas el {formatDateUtc(image.takenAt)} a
          1,5 millones de km, desde el punto L1 entre la Tierra y el Sol.
        </p>
        <p>
          La cámara EPIC del satélite DSCOVR fotografía el lado iluminado del planeta varias veces al
          día. NASA las publica con uno o dos días de retraso.
        </p>
        <Link href="/earth" className="label inline-block text-sand underline underline-offset-4 hover:text-rust">
          Ver el día completo →
        </Link>
      </div>
    </div>
  );
}

export async function EarthIndexRow() {
  const result = await getEarthImages();
  if (result.status !== "ok" || result.data.length === 0) {
    return <IndexRow href="/earth" term="Tierra" value="no disponible" />;
  }
  const last = result.data.at(-1)!;
  return (
    <IndexRow
      href="/earth"
      term="Tierra"
      value={`${result.data.length} fotos · ${formatDateUtc(last.takenAt)}`}
      note="EPIC · DSCOVR"
    />
  );
}

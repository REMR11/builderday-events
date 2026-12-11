import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { PhotoSheet } from "@/components/photos/PhotoSheet";
import { EarthFigure } from "@/components/sky/EarthPanels";
import { Loading, Unavailable } from "@/components/ui/Unavailable";
import { Section } from "@/components/ui/Section";
import { formatDateUtc } from "@/lib/format";
import { ROVERS, isLiveRoverId } from "@/lib/mars/rovers";
import { solForCalendarDate } from "@/lib/mars/sol";
import {
  InvalidQueryError,
  getEarthImages,
  getMoon,
  getSolPhotos,
} from "@/lib/nasa";
import { EPIC_FIRST_DAY } from "@/lib/nasa/epic";
import { closestToLongitude } from "@/lib/nasa/normalize-earth";
import type { RoverId } from "@/lib/nasa/types";
import { DayRoulette } from "./DayRoulette";
import { ShareSol } from "./ShareSol";
import { TzField } from "./TzField";

export const metadata: Metadata = {
  title: "Tu día en Marte",
  description:
    "Elige una fecha de tu vida y descubre qué sol era en Marte, qué fotografiaron los rovers, cómo se veía la Tierra y la Luna.",
};

const ORDER: RoverId[] = ["perseverance", "curiosity", "opportunity", "spirit"];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

type Search = Promise<{ [key: string]: string | string[] | undefined }>;
const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

async function RoverDay({
  rover,
  date,
  tz,
}: {
  rover: RoverId;
  date: string;
  tz: number;
}) {
  const r = ROVERS[rover];
  const result = solForCalendarDate(rover, date, tz);
  let body: React.ReactNode;
  let solText = "—";

  if (result.status === "before-landing") {
    body = (
      <p className="text-dust">
        Aún no llegaba: aterrizó el {formatDateUtc(r.landedAt)}.
      </p>
    );
  } else if (result.status === "after-mission") {
    solText = `sol ${result.sol}`;
    body = (
      <p className="text-dust">
        Su misión terminó el {formatDateUtc(result.endedAt)}.
      </p>
    );
  } else if (result.status === "ok") {
    solText = `sol ${result.sol}`;
    if (!isLiveRoverId(rover)) {
      body = (
        <p className="text-dust">
          Sus fotos no están en el feed diario de NASA.
        </p>
      );
    } else {
      try {
        const photos = await getSolPhotos(rover, result.sol, { limit: 12 });
        body =
          photos.status !== "ok" ? (
            <Unavailable source={`feed de ${r.name}`} />
          ) : photos.data.photos.length === 0 ? (
            <p className="text-dust">
              Ese sol no envió fotos completas. Los rovers también descansan.
            </p>
          ) : (
            <>
              <p className="label mb-3">
                {photos.data.total} fotos ese sol · primeras 12
              </p>
              <PhotoSheet photos={photos.data.photos} columns="narrow" />
            </>
          );
      } catch (e) {
        if (!(e instanceof InvalidQueryError)) throw e;
        body = (
          <p className="text-dust">
            Ese sol todavía no tiene fotos publicadas.
          </p>
        );
      }
    }
  } else {
    return null;
  }

  return (
    <article className="border-t border-line pt-4">
      <header className="mb-6 flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-4xl">{r.name}</h3>
        <span className="font-mono text-2xl text-rust">{solText}</span>
      </header>
      {body}
    </article>
  );
}

async function EarthAndMoon({ date }: { date: string }) {
  const [earth, moon] = await Promise.all([
    date >= EPIC_FIRST_DAY ? getEarthImages(date) : Promise.resolve(null),
    getMoon(`${date}T12:00`),
  ]);
  const earthImage =
    earth?.status === "ok" ? closestToLongitude(earth.data, -90) : null;
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div>
        <p className="label mb-3 text-sand">La Tierra ese día</p>
        {earthImage ? (
          <EarthFigure
            image={earthImage}
            sizes="(min-width: 768px) 40vw, 100vw"
          />
        ) : earth?.status === "unavailable" ? (
          <Unavailable source="EPIC" />
        ) : (
          <p className="text-dust">
            {date < EPIC_FIRST_DAY
              ? "EPIC empezó a fotografiar la Tierra en junio de 2015."
              : "EPIC aún no publica fotos de ese día."}
          </p>
        )}
      </div>
      <div>
        <p className="label mb-3 text-sand">La Luna ese día</p>
        {moon.status === "ok" ? (
          <figure>
            <Image
              src={moon.data.image.url}
              width={moon.data.image.width}
              height={moon.data.image.height}
              alt={moon.data.image.alt}
              sizes="(min-width: 768px) 40vw, 100vw"
              className="h-auto w-full"
            />
            <figcaption className="mt-3 flex justify-between">
              <span className="label text-sand capitalize">
                {moon.data.phaseName}
              </span>
              <span className="label">
                {Math.round(moon.data.illumination)} % iluminada
              </span>
            </figcaption>
          </figure>
        ) : (
          <Unavailable source="Dial-a-Moon" />
        )}
      </div>
    </div>
  );
}

async function MySolContent({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const dateParam = first(sp.date);
  const date = dateParam && ISO_DAY.test(dateParam) ? dateParam : null;
  const tzRaw = Number(first(sp.tz));
  const tz = Number.isInteger(tzRaw) && Math.abs(tzRaw) <= 14 * 60 ? tzRaw : 0;

  return (
    <>
      <div className="mb-16 grid gap-8 border-b border-line pb-10 lg:grid-cols-[auto_1fr] lg:items-start">
        <form action="/my-sol" className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="label">Una fecha de tu vida</span>
            <input
              type="date"
              name="date"
              required
              min="1976-07-20"
              defaultValue={date ?? undefined}
              className="h-12 border border-line-strong bg-ink px-3 font-mono text-sand [color-scheme:dark]"
            />
          </label>
          <TzField />
          <button
            type="submit"
            className="h-12 bg-sand px-6 font-mono text-xs uppercase tracking-[0.14em] text-ink hover:bg-rust"
          >
            Viajar
          </button>
        </form>
        <DayRoulette current={date} />
      </div>

      {!date ? (
        <p className="max-w-prose text-lg text-dust">
          Tu cumpleaños, el día que te graduaste, hoy. Elige una fecha y te
          mostramos el sol marciano que corría en cada rover, lo que
          fotografiaron, y cómo se veían la Tierra y la Luna.
        </p>
      ) : (
        <div className="space-y-20">
          <p className="font-serif text-title">
            El <em>{formatDateUtc(`${date}T12:00:00Z`)}</em>, en Marte…
          </p>
          <ShareSol date={date} tz={tz} />
          <div className="grid gap-16 lg:grid-cols-2">
            {ORDER.map((rover) => (
              <Suspense
                key={rover}
                fallback={<Loading label={ROVERS[rover].name} />}
              >
                <RoverDay rover={rover} date={date} tz={tz} />
              </Suspense>
            ))}
          </div>
          <Suspense fallback={<Loading label="la Tierra y la Luna" />}>
            <EarthAndMoon date={date} />
          </Suspense>
        </div>
      )}
    </>
  );
}

export default function MySolPage({ searchParams }: PageProps<"/my-sol">) {
  return (
    <Section
      index="05"
      eyebrow="Tu día en Marte"
      title={
        <>
          ¿Qué sol era en Marte <em>ese día</em>?
        </>
      }
      aside="Un día en la Tierra dura 24 h; un sol, 24 h 39 min. Contamos el sol que corría al mediodía de tu zona horaria."
    >
      <Suspense fallback={<Loading label="tu fecha" />}>
        <MySolContent searchParams={searchParams} />
      </Suspense>
    </Section>
  );
}

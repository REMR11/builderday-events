import Image from "next/image";
import { DataList } from "@/components/ui/DataList";
import { Unavailable } from "@/components/ui/Unavailable";
import { IndexRow } from "@/components/sky/TodayIndex";
import { formatDateTimeUtc, formatNumber } from "@/lib/format";
import { getMoon } from "@/lib/nasa";

/** La Luna ahora (NASA SVS Dial-a-Moon). */
export async function MoonPanel() {
  const moon = await getMoon();
  if (moon.status !== "ok") return <Unavailable source="Dial-a-Moon (NASA SVS)" />;
  const m = moon.data;
  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,26rem)_1fr] md:items-center">
      <figure>
        <Image
          src={m.image.url}
          width={m.image.width}
          height={m.image.height}
          alt={m.image.alt}
          sizes="(min-width: 768px) 26rem, 100vw"
          className="h-auto w-full"
        />
        <figcaption className="label mt-3">Fig. · Render de NASA SVS para {formatDateTimeUtc(m.at)}</figcaption>
      </figure>
      <div>
        <p className="text-title font-semibold capitalize">{m.phaseName}</p>
        <DataList
          className="mt-8"
          items={[
            { term: "Iluminada", value: `${formatNumber(m.illumination, 1)} %` },
            { term: "Edad", value: `${formatNumber(m.ageDays, 1)} días desde la luna nueva` },
            { term: "Distancia", value: `${formatNumber(m.distanceKm)} km` },
            { term: "Instante", value: formatDateTimeUtc(m.at) },
          ]}
        />
      </div>
    </div>
  );
}

export async function MoonIndexRow() {
  const moon = await getMoon();
  if (moon.status !== "ok") return <IndexRow href="#luna" term="Luna" value="no disponible" />;
  return (
    <IndexRow
      href="#luna"
      term="Luna"
      value={`${moon.data.phaseName} · ${Math.round(moon.data.illumination)} %`}
      note="Dial-a-Moon"
    />
  );
}

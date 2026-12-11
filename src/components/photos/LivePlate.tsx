import { PhotoPlate } from "@/components/photos/PhotoSheet";
import { Unavailable } from "@/components/ui/Unavailable";
import { formatDateTimeUtc } from "@/lib/format";
import { ROVERS, type LiveRoverId } from "@/lib/mars/rovers";
import { getRecentPhotos } from "@/lib/nasa";
import { pickScenicPhoto } from "@/lib/nasa/normalize";

/** La foto más reciente "de paisaje" de un rover, a sangre. Cambia sola cada día. */
export async function LivePlate({ rover = "perseverance" }: { rover?: LiveRoverId }) {
  const result = await getRecentPhotos(rover, { limit: 50 });
  const photo = result.status === "ok" ? pickScenicPhoto(result.data.photos) : null;
  if (!photo) return <Unavailable source={`feed de ${ROVERS[rover].name}`} className="mx-6 sm:mx-10" />;
  return (
    <PhotoPlate
      src={photo.sources.large}
      alt={photo.caption ? photo.caption.slice(0, 200) : `Foto de ${ROVERS[rover].name} en el sol ${photo.sol}`}
      caption={`Última foto · ${ROVERS[rover].name} · sol ${photo.sol} · ${photo.camera ?? ""} · ${formatDateTimeUtc(photo.takenAt)}`}
      credit={photo.credit}
      href={photo.link ?? undefined}
      preload
    />
  );
}

"use client";
import Image from "next/image";
import { useEffect } from "react";
import { closePhoto, useOpenPhoto } from "./voice-screen";

/** Visor a pantalla completa de la foto que abrió el agente (Esc o clic fuera para cerrar). */
export function VoicePhotoViewer() {
  const photo = useOpenPhoto();

  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePhoto();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photo]);

  if (!photo) return null;
  const meta = [photo.rover, photo.camera, photo.sol !== null ? `sol ${photo.sol}` : null, photo.date?.slice(0, 10)]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.title ?? "Foto"}
      onClick={closePhoto}
      className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-ink/95 p-4 sm:p-10"
    >
      <div className="relative h-full max-h-[80svh] w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
        <Image src={photo.src} alt={photo.alt} fill sizes="100vw" className="object-contain" />
      </div>
      <div className="flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-2" onClick={(e) => e.stopPropagation()}>
        <span className="label text-sand">{meta}</span>
        <span className="flex gap-4">
          <span className="label">{photo.credit}</span>
          {photo.link && (
            <a href={photo.link} className="label underline underline-offset-4 hover:text-rust">
              Ver en NASA
            </a>
          )}
          <button type="button" onClick={closePhoto} className="label text-sand hover:text-rust">
            Cerrar
          </button>
        </span>
      </div>
    </div>
  );
}

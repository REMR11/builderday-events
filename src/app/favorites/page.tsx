import type { Metadata } from "next";
import { Section } from "@/components/ui/Section";
import { FavoritesList } from "./FavoritesList";

export const metadata: Metadata = { title: "Tus favoritos", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <Section
      index="★"
      eyebrow="Tus favoritos"
      title={
        <>
          Lo que <em>guardaste</em>
        </>
      }
      aside="Guardamos solo la referencia a cada foto; la imagen se sigue pidiendo a NASA. Tu sesión es anónima y vive en este navegador."
    >
      <FavoritesList />
    </Section>
  );
}

"use client";
/**
 * Registro de lo que hay en pantalla para el agente de voz.
 *
 * Las páginas que muestran fotos (galería, Tu día en Marte) llaman a `useVoiceScreen` para
 * publicar sus fotos visibles y cómo abrir/cerrar una. Las client tools leen de aquí, así nunca
 * dependen del DOM ni del diseño.
 *
 * @example
 *   useVoiceScreen({ photos, openPhotoId, openPhoto: setOpenId, closePhoto: () => setOpenId(null) });
 */
import { useEffect, useRef } from "react";
import type { ScreenPhoto } from "@/lib/voice/tools";

export type VoiceScreen = {
  photos: ScreenPhoto[];
  openPhotoId: string | null;
  openPhoto: (id: string) => void;
  closePhoto: () => void;
};

let current: VoiceScreen | null = null;

export function getVoiceScreen(): VoiceScreen | null {
  return current;
}

export function useVoiceScreen(screen: VoiceScreen): void {
  const ref = useRef(screen);
  ref.current = screen;

  useEffect(() => {
    const proxy: VoiceScreen = {
      get photos() {
        return ref.current.photos;
      },
      get openPhotoId() {
        return ref.current.openPhotoId;
      },
      openPhoto: (id) => ref.current.openPhoto(id),
      closePhoto: () => ref.current.closePhoto(),
    };
    current = proxy;
    return () => {
      if (current === proxy) current = null;
    };
  }, []);
}

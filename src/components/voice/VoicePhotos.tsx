"use client";
import { useEffect } from "react";
import { registerSheet, type VoicePhoto } from "./voice-screen";

/** Publica las fotos de una hoja para que el agente de voz pueda verlas y abrirlas. No pinta nada. */
export function VoicePhotos({ photos }: { photos: VoicePhoto[] }) {
  useEffect(() => registerSheet(photos), [photos]);
  return null;
}

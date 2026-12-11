"use client";
/**
 * Registro de lo que hay en pantalla para el agente de voz.
 *
 * Cada hoja de fotos (`PhotoSheet`) publica sus fotos con `<VoicePhotos />`; una página puede
 * tener varias (Tu día en Marte muestra una por rover) y se concatenan en orden de montaje.
 * La foto abierta por el agente se muestra en `<VoicePhotoViewer />`, montado junto al botón.
 * Así las client tools nunca dependen del DOM ni del diseño.
 */
import { useSyncExternalStore } from "react";
import type { ScreenPhoto } from "@/lib/voice/tools";

/** Lo mínimo que necesita el visor, además de lo que se describe al agente. */
export type VoicePhoto = ScreenPhoto & { src: string; alt: string; credit: string; link: string | null };

const sheets = new Map<symbol, VoicePhoto[]>();
let openPhotoId: string | null = null;
let version = 0;
const listeners = new Set<() => void>();

function emit() {
  version++;
  listeners.forEach((l) => l());
}

export function registerSheet(photos: VoicePhoto[]): () => void {
  const key = Symbol("sheet");
  sheets.set(key, photos);
  emit();
  return () => {
    sheets.delete(key);
    if (openPhotoId && !getScreenPhotos().some((p) => p.id === openPhotoId)) openPhotoId = null;
    emit();
  };
}

export function getScreenPhotos(): VoicePhoto[] {
  return [...sheets.values()].flat();
}

export function getOpenPhotoId(): string | null {
  return openPhotoId;
}

export function openPhoto(id: string): void {
  openPhotoId = id;
  emit();
}

export function closePhoto(): void {
  openPhotoId = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Foto abierta (o null), reactiva. */
export function useOpenPhoto(): VoicePhoto | null {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return openPhotoId ? (getScreenPhotos().find((p) => p.id === openPhotoId) ?? null) : null;
}

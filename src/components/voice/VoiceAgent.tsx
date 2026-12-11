"use client";
/**
 * Agente de voz (ElevenLabs Agents): botón flotante + client tools que manipulan el sitio.
 *
 * Los nombres de las tools deben coincidir con los configurados en el agente
 * (ver agent/voice-agent.json y docs/VOICE_AGENT.md).
 */
import {
  ConversationProvider,
  useConversationClientTool,
  useConversationControls,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  describeScreen,
  filterGallery,
  navigate,
  openMission,
  pickMySolDate,
  resolvePhoto,
  type ToolOutcome,
} from "@/lib/voice/tools";
import { markTourOffered, sessionOptions, shouldOfferTour, type VoiceMode } from "@/lib/voice/tour";
import { VoicePhotoViewer } from "./VoicePhotoViewer";
import { closePhoto, getOpenPhotoId, getScreenPhotos, openPhoto } from "./voice-screen";

type Params = Record<string, unknown>;

export function VoiceAgent() {
  return (
    <ConversationProvider>
      <SiteTools />
      <VoicePhotoViewer />
      <VoiceButton />
    </ConversationProvider>
  );
}

/** Registra las client tools globales del sitio. */
function SiteTools() {
  const router = useRouter();
  const pathname = usePathname();
  const { sendContextualUpdate } = useConversationControls();
  const { status } = useConversationStatus();

  const run = (outcome: ToolOutcome) => {
    if (outcome.href) router.push(outcome.href, { scroll: true });
    return outcome.reply;
  };

  useConversationClientTool("navegar", (p: Params) => run(navigate(p)));
  useConversationClientTool("ver_mision", (p: Params) => run(openMission(p)));
  useConversationClientTool("filtrar_galeria", (p: Params) => run(filterGallery(p)));
  useConversationClientTool("elegir_fecha_mi_sol", (p: Params) =>
    run(pickMySolDate(p, -new Date().getTimezoneOffset())),
  );
  // Al navegar, la foto abierta deja de tener sentido.
  useEffect(() => closePhoto(), [pathname]);

  useConversationClientTool("leer_pantalla", () =>
    describeScreen({
      pathname: window.location.pathname,
      search: window.location.search,
      photos: getScreenPhotos(),
      openPhotoId: getOpenPhotoId(),
    }),
  );

  useConversationClientTool("abrir_foto", (p: Params) => {
    const target = resolvePhoto(getScreenPhotos(), p);
    if ("error" in target) return target.error;
    openPhoto(target.id);
    return `Abrí la foto ${target.id}.`;
  });

  useConversationClientTool("cerrar_foto", () => {
    if (!getOpenPhotoId()) return "No hay ninguna foto abierta.";
    closePhoto();
    return "Cerré la foto.";
  });

  // Si el visitante navega por su cuenta, el agente se entera sin interrumpir.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (status !== "connected" || lastPath.current === pathname) return;
    lastPath.current = pathname;
    sendContextualUpdate(`El visitante está ahora en ${pathname}.`);
  }, [pathname, status, sendContextualUpdate]);

  return null;
}

const noopSubscribe = () => () => {};

function VoiceButton() {
  const { startSession, endSession } = useConversationControls();
  const { status, message } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tourDismissed, setTourDismissed] = useState(false);
  // Primera visita: invitar al tour. El navegador exige un clic para el micrófono y el audio,
  // por eso el tour arranca desde la invitación y no solo. En el servidor nunca se ofrece.
  const firstVisit = useSyncExternalStore(
    noopSubscribe,
    () => shouldOfferTour(window.localStorage),
    () => false,
  );
  const offerTour = firstVisit && !tourDismissed;

  const connected = status === "connected";
  const connecting = busy || status === "connecting";

  function dismissTour() {
    markTourOffered(window.localStorage);
    setTourDismissed(true);
  }

  async function start(mode: VoiceMode = "libre") {
    if (offerTour) dismissTour();
    setError(null);
    setBusy(true);
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Necesito permiso para usar el micrófono.");
      setBusy(false);
      return;
    }
    try {
      const res = await fetch("/api/voice/session", { cache: "no-store" });
      const body = (await res.json()) as { conversationToken?: string; error?: string };
      if (!res.ok || !body.conversationToken) throw new Error(body.error ?? "No se pudo conectar.");
      startSession({
        conversationToken: body.conversationToken,
        ...sessionOptions(mode, window.location.pathname),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo conectar.");
    } finally {
      setBusy(false);
    }
  }

  const label = connected ? "Terminar conversación" : connecting ? "Conectando…" : "Hablar con la guía";
  const shownError = error ?? (status === "error" ? (message ?? "Error en la conversación.") : null);

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:right-6 sm:bottom-6">
      {shownError && (
        <p role="alert" className="max-w-64 rounded-xl border border-ink-line bg-ink-raised px-3 py-2 text-xs text-sand">
          {shownError}
        </p>
      )}
      {offerTour && !connected && !connecting && (
        <div
          role="dialog"
          aria-label="Tour guiado por voz"
          className="max-w-72 rounded-2xl border border-ink-line bg-ink-raised p-4 text-sm text-sand shadow-lg"
        >
          <p className="font-serif text-lg leading-snug">¿Un recorrido guiado por voz?</p>
          <p className="mt-1 text-xs text-dust">
            Tu guía te lleva por el sitio y te muestra las fotos de los rovers. Usa el micrófono.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => start("tour")}
              className="rounded-full bg-rust px-4 py-1.5 text-xs font-medium text-ink hover:bg-terracotta"
            >
              Empezar el tour
            </button>
            <button
              type="button"
              onClick={dismissTour}
              className="rounded-full border border-ink-line px-4 py-1.5 text-xs text-dust hover:border-dust"
            >
              Ahora no
            </button>
          </div>
        </div>
      )}
      {connected && (
        <p aria-live="polite" className="rounded-full bg-ink-raised px-3 py-1 text-xs text-dust">
          {isSpeaking ? "Hablando…" : "Escuchando…"}
        </p>
      )}
      <button
        type="button"
        onClick={connected ? endSession : () => start()}
        disabled={connecting}
        aria-label={label}
        title={label}
        className={`flex h-14 w-14 items-center justify-center rounded-full border transition-colors disabled:opacity-60 ${
          connected
            ? "border-rust bg-rust text-ink hover:bg-terracotta"
            : "border-ink-line bg-ink-raised text-sand hover:border-dust"
        }`}
      >
        {connected ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
          </svg>
        )}
      </button>
    </div>
  );
}

/**
 * Tour guiado por voz en la primera visita.
 *
 * Los navegadores no dejan abrir el micrófono ni reproducir audio sin un gesto del usuario, así que
 * el tour no puede arrancar solo: en la primera visita se muestra una invitación y el tour empieza
 * con un clic. El agente sabe que es un tour por la variable dinámica `modo` y por el primer mensaje.
 */

export type VoiceMode = "tour" | "libre";

/** Clave en localStorage: si existe, la invitación ya se mostró (aceptada o descartada). */
export const TOUR_STORAGE_KEY = "marte:tour-ofrecido";

export const TOUR_FIRST_MESSAGE =
  "¡Bienvenida, bienvenido a Marte! Te doy un recorrido corto por el sitio: fotos reales de los rovers, tu día en Marte y las misiones. Puedes interrumpirme cuando quieras. ¿Empezamos?";

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** ¿Hay que ofrecer el tour? Solo la primera vez; si no hay storage (modo privado estricto), no. */
export function shouldOfferTour(storage: StorageLike | null | undefined): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(TOUR_STORAGE_KEY) === null;
  } catch {
    return false;
  }
}

export function markTourOffered(storage: StorageLike | null | undefined): void {
  try {
    storage?.setItem(TOUR_STORAGE_KEY, "1");
  } catch {
    // Sin storage la invitación vuelve a salir en la próxima visita; no es grave.
  }
}

/** Opciones para startSession según el modo. */
export function sessionOptions(mode: VoiceMode, pathname: string) {
  return {
    dynamicVariables: { pagina_inicial: pathname, modo: mode },
    ...(mode === "tour" ? { overrides: { agent: { firstMessage: TOUR_FIRST_MESSAGE } } } : {}),
  };
}

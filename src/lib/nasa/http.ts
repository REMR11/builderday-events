/** fetch de JSON con timeout y reintentos (ARCHITECTURE.md §8). Solo para uso en servidor. */

export class FetchJsonError extends Error {
  constructor(
    message: string,
    readonly url: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "FetchJsonError";
  }
}

export type FetchJsonOptions = {
  timeoutMs?: number;
  /** Reintentos tras el primer intento fallido (solo errores de red, timeouts y 5xx). */
  retries?: number;
  fetchImpl?: typeof fetch;
};

const RETRY_DELAY_MS = 400;

export async function fetchJson<T = unknown>(
  url: string,
  { timeoutMs = 8_000, retries = 1, fetchImpl = fetch }: FetchJsonOptions = {},
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * attempt));
    try {
      const res = await fetchImpl(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: "application/json" },
      });
      if (!res.ok) {
        const error = new FetchJsonError(`HTTP ${res.status}`, url, res.status);
        // 4xx no mejora reintentando.
        if (res.status < 500) throw Object.assign(error, { retryable: false });
        lastError = error;
        continue;
      }
      const text = await res.text();
      try {
        return JSON.parse(text) as T;
      } catch {
        // El feed devuelve HTML ante parámetros inválidos.
        throw Object.assign(new FetchJsonError("Respuesta no es JSON", url, res.status), {
          retryable: false,
        });
      }
    } catch (error) {
      if ((error as { retryable?: boolean }).retryable === false) throw error;
      lastError = error;
    }
  }
  if (lastError instanceof FetchJsonError) throw lastError;
  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new FetchJsonError(message, url);
}

export function describeError(error: unknown): string {
  if (error instanceof FetchJsonError) return `${error.message} (${error.url})`;
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}

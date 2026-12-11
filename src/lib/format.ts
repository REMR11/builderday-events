/** Formatos de fecha y coordenadas para la UI, siempre en UTC (no dependen del reloj del servidor). */

const dateUtc = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeUtc = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

export function formatDateUtc(iso: string | null): string {
  return iso ? dateUtc.format(new Date(iso)) : "—";
}

export function formatDateTimeUtc(iso: string | null): string {
  return iso ? `${dateTimeUtc.format(new Date(iso))} UTC` : "—";
}

/** 13.69, -89.19 → "13,7° N 89,2° O" */
export function formatLatLon(lat: number, lon: number): string {
  const f = (v: number) => Math.abs(v).toFixed(1).replace(".", ",");
  return `${f(lat)}° ${lat >= 0 ? "N" : "S"} ${f(lon)}° ${lon >= 0 ? "E" : "O"}`;
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString("es", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

import type { ComponentPropsWithoutRef } from "react";

type ChipProps = ComponentPropsWithoutRef<"span"> & {
  /** Resalta el chip (p. ej. filtro activo). */
  active?: boolean;
};

/** Etiqueta pequeña para datos: rover, cámara, sol. */
export function Chip({ active = false, className = "", ...rest }: ChipProps) {
  const tone = active
    ? "border-rust bg-rust/15 text-amber"
    : "border-ink-line bg-ink-raised text-dust";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs ${tone} ${className}`}
      {...rest}
    />
  );
}

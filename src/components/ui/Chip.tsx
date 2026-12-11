import type { ComponentPropsWithoutRef } from "react";

type ChipProps = ComponentPropsWithoutRef<"span"> & {
  /** Resalta el chip (p. ej. filtro activo). */
  active?: boolean;
};

/** Etiqueta pequeña para datos: rover, cámara, sol, categoría. */
export function Chip({ active = false, className = "", ...rest }: ChipProps) {
  const tone = active ? "border-rust text-rust" : "border-line text-dust";
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-mono text-xs ${tone} ${className}`}
      {...rest}
    />
  );
}

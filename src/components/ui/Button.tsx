import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

type Variant = "primary" | "ghost";

const base =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium transition-colors";

const variants: Record<Variant, string> = {
  primary: "bg-sand text-ink hover:bg-amber",
  ghost: "border border-ink-line text-sand hover:border-dust hover:bg-ink-raised",
};

type ButtonLinkProps = ComponentPropsWithoutRef<typeof Link> & { variant?: Variant };

/** Enlace con aspecto de botón (navegación interna o externa). */
export function ButtonLink({ variant = "primary", className = "", ...rest }: ButtonLinkProps) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

type ButtonProps = ComponentPropsWithoutRef<"button"> & { variant?: Variant };

/** Botón para acciones (no navega). */
export function Button({ variant = "primary", className = "", type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

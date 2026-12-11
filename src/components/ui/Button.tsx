import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

type Variant = "primary" | "ghost";

const base =
  "inline-flex h-11 items-center justify-center gap-3 px-5 font-mono text-xs uppercase tracking-[0.14em] transition-colors";

const variants: Record<Variant, string> = {
  primary: "bg-sand text-ink hover:bg-rust hover:text-ink",
  ghost: "border border-line-strong text-sand hover:border-sand",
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

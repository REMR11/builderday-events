import type { ComponentPropsWithoutRef, ReactNode } from "react";

type SectionProps = ComponentPropsWithoutRef<"section"> & {
  /** Rótulo pequeño en mono sobre el título (p. ej. "01 — Galería"). */
  eyebrow?: string;
  title?: ReactNode;
};

export function Section({ eyebrow, title, children, className = "", ...rest }: SectionProps) {
  return (
    <section className={`mx-auto w-full max-w-page px-6 py-section sm:px-10 ${className}`} {...rest}>
      {eyebrow && (
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-dust">{eyebrow}</p>
      )}
      {title && <h2 className="mb-10 text-title font-semibold text-sand">{title}</h2>}
      {children}
    </section>
  );
}

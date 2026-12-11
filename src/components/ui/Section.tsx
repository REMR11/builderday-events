import type { ComponentPropsWithoutRef, ReactNode } from "react";

type SectionProps = Omit<ComponentPropsWithoutRef<"section">, "title"> & {
  /** Número de ficha, p. ej. "02". */
  index?: string;
  /** Rótulo en mono junto al número (p. ej. "Tierra · EPIC"). */
  eyebrow?: string;
  title?: ReactNode;
  /** Texto o enlace a la derecha del título (fuente, total…). */
  aside?: ReactNode;
};

/** Sección tipo ficha de catálogo: línea superior, rótulo en mono y título grande. */
export function Section({ index, eyebrow, title, aside, children, className = "", ...rest }: SectionProps) {
  return (
    <section className={`mx-auto w-full max-w-page px-6 py-section sm:px-10 ${className}`} {...rest}>
      {(index || eyebrow) && (
        <div className="mb-8 flex items-baseline gap-4 border-t border-line pt-3">
          {index && <span className="label text-sand">{index}</span>}
          {eyebrow && <span className="label">{eyebrow}</span>}
        </div>
      )}
      {(title || aside) && (
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          {title && <h2 className="max-w-[18ch] text-title text-sand">{title}</h2>}
          {aside && <div className="text-sm text-dust sm:max-w-sm sm:text-right">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

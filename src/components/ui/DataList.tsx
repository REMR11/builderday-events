import type { ReactNode } from "react";

export type DataItem = { term: string; value: ReactNode };

/** Ficha de datos: rótulo en mono a la izquierda, valor a la derecha, separados por líneas. */
export function DataList({ items, className = "" }: { items: DataItem[]; className?: string }) {
  return (
    <dl className={`border-t border-line ${className}`}>
      {items.map((item) => (
        <div key={item.term} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-line py-2.5">
          <dt className="label self-center">{item.term}</dt>
          <dd className="font-mono text-sm text-sand">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

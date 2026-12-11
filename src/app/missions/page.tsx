import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/ui/Section";
import { MISSIONS } from "@/lib/mars/missions";

export const metadata: Metadata = {
  title: "Misiones",
  description: "Cincuenta años de exploración de la superficie de Marte, de Viking a Perseverance.",
};

export default function MissionsPage() {
  return (
    <Section
      index="06"
      eyebrow="Misiones · 1976 – hoy"
      title={
        <>
          Cincuenta años <em>en el suelo</em> de Marte
        </>
      }
    >
      <ol className="border-t border-line-strong">
        {MISSIONS.map((m, i) => (
          <li key={m.slug}>
            <Link
              href={`/missions/${m.slug}`}
              className="group grid gap-4 border-b border-line py-8 transition-colors hover:bg-ink-raised sm:grid-cols-[4rem_1fr_14rem] sm:items-baseline"
            >
              <span className="label text-sand">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block font-serif text-5xl group-hover:italic group-hover:text-rust sm:text-6xl">{m.name}</span>
                <span className="mt-3 block max-w-prose text-dust">{m.summary}</span>
              </span>
              <span className="flex flex-col gap-1 sm:text-right">
                <span className="font-mono text-sm text-sand">{m.years}</span>
                <span className="label">{m.site}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Section>
  );
}

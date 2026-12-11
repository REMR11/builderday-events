import Link from "next/link";

const nav = [
  { href: "/gallery", label: "Galería" },
  { href: "/my-sol", label: "Tu día en Marte" },
  { href: "/earth", label: "Tierra" },
  { href: "/events", label: "Eventos" },
  { href: "/missions", label: "Misiones" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ink">
      <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-6 px-6 sm:px-10">
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.2em] text-sand">
          Explorador <span className="text-rust">/</span> Marte
        </Link>
        <nav aria-label="Principal" className="overflow-x-auto">
          <ul className="flex gap-5 whitespace-nowrap font-mono text-xs uppercase tracking-[0.12em] text-dust">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-sand">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

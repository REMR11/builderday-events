import Link from "next/link";

const nav = [
  { href: "/gallery", label: "Galería" },
  { href: "/my-sol", label: "Tu día en Marte" },
  { href: "/missions", label: "Misiones" },
];

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-page items-center justify-between px-6 py-6 sm:px-10">
        <Link href="/" className="font-mono text-sm uppercase tracking-[0.2em] text-sand">
          Explorador<span className="text-rust">·</span>Marte
        </Link>
        <nav aria-label="Principal">
          <ul className="flex gap-6 text-sm text-dust">
            {nav.map((item) => (
              <li key={item.href} className="hidden sm:block">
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

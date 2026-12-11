import Link from "next/link";
import { PresenceCount } from "@/components/community/PresenceCount";

const sources = [
  { href: "https://mars.nasa.gov/", label: "mars.nasa.gov (imágenes crudas de los rovers)" },
  { href: "https://images.nasa.gov/", label: "NASA Image and Video Library" },
  { href: "https://epic.gsfc.nasa.gov/", label: "EPIC · NASA/NOAA DSCOVR" },
  { href: "https://eonet.gsfc.nasa.gov/", label: "EONET · NASA Earth Observatory" },
  { href: "https://svs.gsfc.nasa.gov/", label: "Dial-a-Moon · NASA Scientific Visualization Studio" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto grid max-w-page gap-8 px-6 py-10 text-sm text-dust sm:grid-cols-[1fr_auto] sm:px-10">
        <div>
          <p className="label mb-3">Fuentes, consultadas en vivo</p>
          <ul className="space-y-1">
            {sources.map((s) => (
              <li key={s.href}>
                <a className="underline decoration-line-strong underline-offset-4 hover:text-sand" href={s.href}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-prose">
            Imágenes y datos de NASA, de dominio público, con el crédito de cada equipo junto a cada
            foto. Este sitio no guarda copias: todo se pide a las APIs al visitar la página.
          </p>
        </div>
        <div className="flex flex-col gap-3 self-end sm:items-end">
          <PresenceCount />
          <Link href="/favorites" className="label hover:text-sand">
            Tus favoritos ★
          </Link>
          <p className="label">Sitio no oficial · sin afiliación con NASA</p>
        </div>
      </div>
    </footer>
  );
}

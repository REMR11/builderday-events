export function SiteFooter() {
  return (
    <footer className="border-t border-ink-line">
      <div className="mx-auto flex max-w-page flex-col gap-3 px-6 py-10 text-sm text-dust sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <p>
          Imágenes: NASA/JPL-Caltech y equipos de cada instrumento. Dominio público, vía{" "}
          <a className="underline underline-offset-4 hover:text-sand" href="https://mars.nasa.gov/">
            mars.nasa.gov
          </a>{" "}
          y la{" "}
          <a className="underline underline-offset-4 hover:text-sand" href="https://images.nasa.gov/">
            NASA Image and Video Library
          </a>
          .
        </p>
        <p className="font-mono text-xs">Sitio no oficial. No está afiliado a NASA.</p>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Suspense } from "react";
import { VoiceAgent } from "@/components/voice/VoiceAgent";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Serif editorial para titulares (estilo "libro de fotografía").
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Explorador de Marte",
    template: "%s · Explorador de Marte",
  },
  description:
    "Marte, la Tierra y la Luna hoy, con fotos y datos que NASA publica cada día, consultados en vivo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-ink text-sand">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
        {/* usePathname es dato de la URL: en rutas dinámicas debe ir dentro de Suspense. */}
        <Suspense fallback={null}>
          <VoiceAgent />
        </Suspense>
      </body>
    </html>
  );
}

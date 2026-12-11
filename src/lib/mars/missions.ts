import type { RoverId } from "@/lib/nasa/types";
import type { ArchiveQueryKey } from "@/lib/nasa/archive-queries";

/** Textos de la línea de tiempo de /missions (datos públicos de NASA/JPL). */
export type Mission = {
  slug: ArchiveQueryKey;
  name: string;
  years: string;
  rover: RoverId | null;
  site: string;
  summary: string;
  facts: { term: string; value: string }[];
};

export const MISSIONS: Mission[] = [
  {
    slug: "viking",
    name: "Viking 1 y 2",
    years: "1976 – 1982",
    rover: null,
    site: "Chryse Planitia y Utopia Planitia",
    summary:
      "Los primeros aterrizadores que enviaron fotos desde la superficie de Marte. Buscaron vida en el suelo y midieron el clima durante años.",
    facts: [
      { term: "Tipo", value: "2 orbitadores + 2 aterrizadores fijos" },
      { term: "Primera foto", value: "20 de julio de 1976" },
    ],
  },
  {
    slug: "spirit",
    name: "Spirit",
    years: "2004 – 2010",
    rover: "spirit",
    site: "Cráter Gusev",
    summary:
      "Diseñado para 90 soles, trabajó más de seis años. Encontró rastros de antiguas fuentes termales antes de quedar atascado en arena blanda.",
    facts: [
      { term: "Aterrizaje", value: "4 de enero de 2004" },
      { term: "Recorrido", value: "7,7 km" },
    ],
  },
  {
    slug: "opportunity",
    name: "Opportunity",
    years: "2004 – 2018",
    rover: "opportunity",
    site: "Meridiani Planum",
    summary:
      "Recorrió una maratón entera sobre Marte y confirmó que allí hubo agua líquida. Una tormenta de polvo global lo apagó en 2018.",
    facts: [
      { term: "Aterrizaje", value: "25 de enero de 2004" },
      { term: "Recorrido", value: "45,2 km" },
    ],
  },
  {
    slug: "curiosity",
    name: "Curiosity",
    years: "2012 – hoy",
    rover: "curiosity",
    site: "Cráter Gale y monte Sharp",
    summary:
      "Un laboratorio del tamaño de un auto que sube el monte Sharp capa por capa, leyendo la historia del clima marciano en las rocas.",
    facts: [
      { term: "Aterrizaje", value: "6 de agosto de 2012" },
      { term: "Energía", value: "Nuclear (MMRTG)" },
    ],
  },
  {
    slug: "perseverance",
    name: "Perseverance",
    years: "2021 – hoy",
    rover: "perseverance",
    site: "Cráter Jezero",
    summary:
      "Explora el delta de un antiguo lago y guarda muestras de roca en tubos sellados. Llegó con Ingenuity, el primer helicóptero en otro planeta.",
    facts: [
      { term: "Aterrizaje", value: "18 de febrero de 2021" },
      { term: "Compañero", value: "Helicóptero Ingenuity (72 vuelos)" },
    ],
  },
];

export function findMission(slug: string): Mission | undefined {
  return MISSIONS.find((m) => m.slug === slug);
}

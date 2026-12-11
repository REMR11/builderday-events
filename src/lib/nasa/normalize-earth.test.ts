import { describe, expect, it } from "vitest";
import dialamoon from "@/lib/nasa/__fixtures__/dialamoon.json";
import eonetOpen from "@/lib/nasa/__fixtures__/eonet-open.json";
import epicNatural from "@/lib/nasa/__fixtures__/epic-natural.json";
import {
  closestToLongitude,
  countByCategory,
  dialAMoonTime,
  geometryPosition,
  moonPhaseName,
  normalizeDialAMoon,
  normalizeEonetEvents,
  normalizeEpicDay,
  toHttps,
  type RawDialAMoon,
  type RawEonetEvents,
  type RawEpicImage,
} from "@/lib/nasa/normalize-earth";

describe("EPIC", () => {
  const images = normalizeEpicDay(epicNatural as RawEpicImage[]);

  it("descarta fotos sin coordenadas y ordena por hora", () => {
    expect(images.map((i) => i.id)).toEqual(["20261208003633", "20261208015236", "20261208180612"]);
  });

  it("arma las URL del archivo de EPIC sin guardar nada", () => {
    expect(images[0].takenAt).toBe("2026-12-08T00:31:45.000Z");
    expect(images[0].sources).toEqual({
      thumb: "https://epic.gsfc.nasa.gov/archive/natural/2026/12/08/thumbs/epic_1b_20261208003633.jpg",
      medium: "https://epic.gsfc.nasa.gov/archive/natural/2026/12/08/jpg/epic_1b_20261208003633.jpg",
      full: "https://epic.gsfc.nasa.gov/archive/natural/2026/12/08/png/epic_1b_20261208003633.png",
    });
    expect(images[0].credit).toMatch(/EPIC/);
  });

  it("elige la foto centrada más cerca de una longitud (con vuelta en ±180°)", () => {
    expect(closestToLongitude(images, -90)?.id).toBe("20261208180612");
    expect(closestToLongitude(images, -175)?.id).toBe("20261208003633");
    expect(closestToLongitude([], 0)).toBeNull();
  });

  it("rechaza respuestas que no son lista", () => {
    expect(() => normalizeEpicDay({} as unknown as RawEpicImage[])).toThrow();
  });
});

describe("EONET", () => {
  const events = normalizeEonetEvents(eonetOpen as RawEonetEvents);

  it("ordena por última señal, de más reciente a más antigua", () => {
    expect(events.map((e) => e.id)).toEqual(["EONET_200", "EONET_100", "EONET_300", "EONET_400"]);
  });

  it("toma la última geometría como posición y magnitud", () => {
    const fire = events.find((e) => e.id === "EONET_100")!;
    expect(fire.title).toBe("Wildfire near Example, Chile");
    expect(fire.category).toEqual({ id: "wildfires", label: "Incendio" });
    expect(fire.firstSeenAt).toBe("2026-12-07T10:00:00.000Z");
    expect(fire.lastSeenAt).toBe("2026-12-09T14:00:00.000Z");
    expect(fire.position).toEqual([-71.5, -35.2]);
    expect(fire.magnitude).toEqual({ value: 1200, unit: "acres" });
  });

  it("usa el centroide de un polígono y tolera eventos sin geometría", () => {
    const ice = events.find((e) => e.id === "EONET_300")!;
    expect(ice.position).toEqual([1, 1]);
    expect(ice.magnitude).toBeNull();
    const bare = events.find((e) => e.id === "EONET_400")!;
    expect(bare.position).toBeNull();
    expect(bare.link).toBe("https://eonet.gsfc.nasa.gov/api/v3/events/EONET_400");
  });

  it("cuenta por categoría", () => {
    expect(countByCategory(events)).toEqual([
      { id: "wildfires", label: "Incendio", count: 2 },
      { id: "seaLakeIce", label: "Hielo marino", count: 1 },
      { id: "severeStorms", label: "Tormenta", count: 1 },
    ]);
  });

  it("ignora geometrías desconocidas y falla sin events[]", () => {
    expect(geometryPosition({ type: "LineString", coordinates: [] })).toBeNull();
    expect(() => normalizeEonetEvents({} as RawEonetEvents)).toThrow();
  });
});

describe("Dial-a-Moon", () => {
  it("normaliza la respuesta y pasa la imagen a https", () => {
    const moon = normalizeDialAMoon(dialamoon as RawDialAMoon);
    expect(moon).toMatchObject({
      at: "2026-12-10T12:00:00.000Z",
      illumination: 2,
      ageDays: 1.5,
      phaseName: "creciente",
      distanceKm: 406206,
    });
    expect(moon.image.url.startsWith("https://svs.gsfc.nasa.gov/")).toBe(true);
    expect(moon.image.alt).toMatch(/creciente/);
  });

  it("nombra las fases por iluminación y edad lunar", () => {
    expect(moonPhaseName(0.2, 0.1)).toBe("nueva");
    expect(moonPhaseName(3, 12)).toBe("creciente");
    expect(moonPhaseName(7.4, 50)).toBe("cuarto creciente");
    expect(moonPhaseName(11, 85)).toBe("gibosa creciente");
    expect(moonPhaseName(14.8, 99.8)).toBe("llena");
    expect(moonPhaseName(18, 85)).toBe("gibosa menguante");
    expect(moonPhaseName(22.1, 50)).toBe("cuarto menguante");
    expect(moonPhaseName(27, 8)).toBe("menguante");
  });

  it("falla con respuestas incompletas", () => {
    expect(() => normalizeDialAMoon({ time: "x" } as RawDialAMoon)).toThrow();
  });

  it("formatea la hora como la pide la API", () => {
    expect(dialAMoonTime(new Date("2026-12-10T12:34:56Z"))).toBe("2026-12-10T12:34");
    expect(toHttps("http://a.b/c")).toBe("https://a.b/c");
  });
});

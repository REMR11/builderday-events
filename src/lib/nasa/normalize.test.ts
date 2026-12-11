import { describe, expect, it } from "vitest";
import feedLatestMsl from "@/lib/nasa/__fixtures__/feed-latest-msl.json";
import feedListMars2020 from "@/lib/nasa/__fixtures__/feed-list-mars2020.json";
import feedSolMsl from "@/lib/nasa/__fixtures__/feed-sol-msl.json";
import librarySearch from "@/lib/nasa/__fixtures__/library-search.json";
import {
  camerasIn,
  cleanText,
  filterByCamera,
  normalizeFeedImage,
  normalizeFeedImages,
  normalizeLatest,
  normalizeLibraryItem,
  normalizeLibrarySearch,
  toUtcIso,
  type RawLibrarySearch,
} from "@/lib/nasa/normalize";

describe("toUtcIso", () => {
  it("interpreta fechas sin zona del feed como UTC", () => {
    expect(toUtcIso("2026-12-10T19:26:31.035")).toBe("2026-12-10T19:26:31.035Z");
    expect(toUtcIso("2026-08-30T12:29:37.38683")).toBe("2026-08-30T12:29:37.386Z");
  });
  it("respeta la zona si viene", () => {
    expect(toUtcIso("2026-12-10T21:58:56Z")).toBe("2026-12-10T21:58:56.000Z");
    expect(toUtcIso("2026-12-10T12:00:00-06:00")).toBe("2026-12-10T18:00:00.000Z");
  });
  it("devuelve null ante valores vacíos o inválidos", () => {
    expect(toUtcIso(undefined)).toBeNull();
    expect(toUtcIso("UNK")).toBeNull();
  });
});

describe("cleanText", () => {
  it("une espacios dobles y conserva los párrafos", () => {
    expect(cleanText("its SHERLOC  WATSON camera. \n\nThis image")).toBe("its SHERLOC WATSON camera.\n\nThis image");
    expect(cleanText("Mars Perseverance Sol 2064: WATSON Camera ")).toBe("Mars Perseverance Sol 2064: WATSON Camera");
  });
});

describe("feed raw_images", () => {
  it("normaliza una foto de Perseverance (listado general)", () => {
    const photo = normalizeFeedImage(feedListMars2020.images[0], "perseverance");
    expect(photo).toEqual({
      id: "SI3_2064_0850201241_457ECM_N0930254SRLC08061_0000LMJ",
      rover: "perseverance",
      sol: 2064,
      camera: "SHERLOC_WATSON",
      takenAt: "2026-12-10T19:26:31.035Z",
      title: "Mars Perseverance Sol 2064: WATSON Camera",
      caption: expect.stringContaining("SHERLOC WATSON camera"),
      credit: "NASA/JPL-Caltech",
      sources: {
        small: expect.stringMatching(/_320\.jpg$/),
        medium: expect.stringMatching(/_800\.jpg$/),
        large: expect.stringMatching(/_1200\.jpg$/),
        full: expect.stringMatching(/\.png$/),
      },
      link: "https://mars.nasa.gov/mars2020/multimedia/raw-images/SI3_2064_0850201241_457ECM_N0930254SRLC08061_0000LMJ",
      origin: "raw-feed",
    });
  });

  it("respuesta por sol de Curiosity: descarta subframes y conserva el crédito del instrumento", () => {
    const photos = normalizeFeedImages(feedSolMsl.images, "curiosity");
    expect(photos).toHaveLength(1);
    expect(photos[0]).toMatchObject({
      id: "CR0_841360657EDR_F1241978CCAM03999M_",
      sol: 5000,
      camera: "CHEMCAM_RMI",
      credit: "NASA/JPL-Caltech/LANL",
      takenAt: "2026-08-30T12:29:37.386Z",
    });
    expect(photos[0].sources.small).toMatch(/-thm\.jpg$/);
    expect(photos[0].sources.large).toMatch(/-br2\.jpg$/);
  });

  it("elimina duplicados por imageid", () => {
    const twice = [...feedListMars2020.images, feedListMars2020.images[0]];
    expect(normalizeFeedImages(twice, "perseverance")).toHaveLength(3);
  });

  it("descarta fotos sin archivos de imagen", () => {
    const broken = { ...feedListMars2020.images[0], image_files: {} };
    expect(normalizeFeedImages([broken], "perseverance")).toEqual([]);
  });

  it("normaliza el endpoint latest", () => {
    expect(normalizeLatest(feedLatestMsl)).toEqual({
      latestSol: 5099,
      recentSols: [5099, 5098, 5096],
      updatedAt: "2026-12-10T22:00:58.000Z",
    });
  });

  it("latest sin latest_sol es un error", () => {
    expect(() => normalizeLatest({} as never)).toThrow(/latest_sol/);
  });
});

describe("filtro y conteo de cámaras (en servidor)", () => {
  const photos = normalizeFeedImages(feedListMars2020.images, "perseverance");
  it("filtra sin distinguir mayúsculas", () => {
    expect(filterByCamera(photos, "navcam_left").map((p) => p.camera)).toEqual(["NAVCAM_LEFT"]);
    expect(filterByCamera(photos, null)).toHaveLength(3);
  });
  it("cuenta cámaras de mayor a menor", () => {
    expect(camerasIn(photos)).toEqual([
      { camera: "SHERLOC_WATSON", count: 2 },
      { camera: "NAVCAM_LEFT", count: 1 },
    ]);
  });
});

describe("Image Library", () => {
  const raw = librarySearch as RawLibrarySearch;

  it("normaliza un ítem con dimensiones y crédito de JPL", () => {
    const photo = normalizeLibraryItem(raw.collection.items[1], "perseverance");
    expect(photo).toMatchObject({
      id: "PIA24921",
      rover: "perseverance",
      sol: null,
      credit: "NASA/JPL-Caltech",
      width: 1920,
      height: 538,
      link: "https://images.nasa.gov/details/PIA24921",
      origin: "image-library",
    });
    expect(photo?.sources).toEqual({
      small: expect.stringMatching(/~small\.jpg$/),
      medium: expect.stringMatching(/~medium\.jpg$/),
      large: expect.stringMatching(/~large\.jpg$/),
    });
  });

  it("usa al fotógrafo como crédito cuando existe", () => {
    expect(normalizeLibraryItem(raw.collection.items[0])?.credit).toBe("NASA/Sandra Gibbs");
  });

  it("ignora videos", () => {
    expect(normalizeLibraryItem(raw.collection.items[3])).toBeNull();
  });

  it("consulta curada: exige la palabra y excluye 'Perseverance Valley'", () => {
    const photos = normalizeLibrarySearch(raw, {
      mustMatch: ["perseverance"],
      exclude: ["perseverance valley"],
    });
    expect(photos.map((p) => p.id)).toEqual(["PIA24921"]);
  });
});

describe("pickScenicPhoto", () => {
  const base = { rover: "perseverance", sol: 1, takenAt: null, title: "", caption: "", credit: "", sources: { small: "", medium: "", large: "" }, link: null, origin: "raw-feed" } as const;
  it("prefiere Mastcam-Z, luego Navcam, luego la primera", async () => {
    const { pickScenicPhoto } = await import("@/lib/nasa/normalize");
    const p = (id: string, camera: string | null) => ({ ...base, id, camera });
    expect(pickScenicPhoto([p("a", "SHERLOC_WATSON"), p("b", "NAVCAM_LEFT"), p("c", "MCZ_RIGHT")])?.id).toBe("c");
    expect(pickScenicPhoto([p("a", "SHERLOC_WATSON"), p("b", "NAVCAM_LEFT")])?.id).toBe("b");
    expect(pickScenicPhoto([p("a", null)])?.id).toBe("a");
    expect(pickScenicPhoto([])).toBeNull();
  });
});

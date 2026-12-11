import { describe, expect, it } from "vitest";
import {
  describeScreen,
  filterGallery,
  navigate,
  openMission,
  parseCamera,
  parsePage,
  parseRover,
  pickMySolDate,
  resolvePhoto,
  type ScreenPhoto,
} from "./tools";

describe("parsers", () => {
  it("acepta alias de páginas sin tildes ni mayúsculas", () => {
    expect(parsePage("Galería")).toBe("galeria");
    expect(parsePage("Tu día en Marte")).toBe("mi-sol");
    expect(parsePage("/admin")).toBeNull();
    expect(parsePage(42)).toBeNull();
  });
  it("reconoce rovers por id o nombre", () => {
    expect(parseRover("Perseverance")).toBe("perseverance");
    expect(parseRover(" CURIOSITY ")).toBe("curiosity");
    expect(parseRover("sojourner")).toBeNull();
  });
  it("normaliza cámaras y rechaza basura", () => {
    expect(parseCamera("navcam left")).toBe("NAVCAM_LEFT");
    expect(parseCamera("<script>")).toBeNull();
  });
});

describe("navegar", () => {
  it("solo navega a rutas permitidas", () => {
    expect(navigate({ pagina: "misiones" }).href).toBe("/missions");
    const bad = navigate({ pagina: "https://evil.example" });
    expect(bad.href).toBeUndefined();
    expect(bad.reply).toMatch(/No conozco/);
  });
});

describe("ver_mision", () => {
  it("abre el detalle del rover", () => {
    const r = openMission({ rover: "Curiosity" });
    expect(r.href).toBe("/missions/curiosity");
    expect(r.reply).toMatch(/2012-08-06/);
  });
  it("rechaza rovers desconocidos", () => {
    expect(openMission({ rover: "zhurong" }).href).toBeUndefined();
  });
});

describe("filtrar_galeria", () => {
  it("construye la query con los filtros válidos", () => {
    const r = filterGallery({ rover: "perseverance", camara: "navcam_left", sol: "1000" });
    expect(r.href).toBe("/gallery?rover=perseverance&camera=NAVCAM_LEFT&sol=1000");
  });
  it("sin filtros limpia la galería", () => {
    expect(filterGallery({}).href).toBe("/gallery");
  });
  it("rechaza rovers sin feed y soles inválidos", () => {
    expect(filterGallery({ rover: "spirit" }).href).toBeUndefined();
    expect(filterGallery({ sol: -3 }).href).toBeUndefined();
    expect(filterGallery({ sol: 1.5 }).href).toBeUndefined();
  });
});

describe("elegir_fecha_mi_sol", () => {
  it("devuelve el sol de cada rover (valores validados en sol.test.ts)", () => {
    const r = pickMySolDate({ fecha: "2026-12-10" });
    expect(r.href).toBe("/my-sol?date=2026-12-10");
    expect(r.reply).toContain("Perseverance: sol 2064");
    expect(r.reply).toContain("Curiosity: sol 5099");
  });
  it("antes del aterrizaje lo dice en vez de inventar un sol", () => {
    const r = pickMySolDate({ fecha: "2015-01-01" });
    expect(r.reply).toMatch(/Perseverance: aún no había aterrizado/);
    expect(r.reply).toMatch(/Curiosity: sol \d+/);
  });
  it("rechaza fechas inválidas", () => {
    expect(pickMySolDate({ fecha: "2026-02-30" }).href).toBeUndefined();
    expect(pickMySolDate({ fecha: "ayer" }).href).toBeUndefined();
  });
});

const photos: ScreenPhoto[] = [
  { id: "a1", rover: "perseverance", camera: "NAVCAM_LEFT", sol: 1000, date: "2023-12-06" },
  { id: "b2", rover: "curiosity", camera: "MAST", sol: 4000, date: null },
];

describe("abrir_foto", () => {
  it("por posición o id", () => {
    expect(resolvePhoto(photos, { posicion: 2 })).toEqual({ id: "b2" });
    expect(resolvePhoto(photos, { id: "a1" })).toEqual({ id: "a1" });
  });
  it("errores claros", () => {
    expect(resolvePhoto([], { posicion: 1 })).toHaveProperty("error");
    expect(resolvePhoto(photos, { posicion: 3 })).toHaveProperty("error");
    expect(resolvePhoto(photos, { id: "zz" })).toHaveProperty("error");
    expect(resolvePhoto(photos, {})).toHaveProperty("error");
  });
});

describe("leer_pantalla", () => {
  it("describe página, filtros y fotos", () => {
    const text = describeScreen({
      pathname: "/gallery",
      search: "?rover=curiosity",
      photos,
      openPhotoId: "b2",
    });
    expect(text).toContain("Página: galeria");
    expect(text).toContain("rover=curiosity");
    expect(text).toContain("Foto abierta: b2");
    expect(text).toContain("1. id=a1 (perseverance, NAVCAM_LEFT, sol 1000, 2023-12-06)");
  });
  it("inicio no se confunde con otras rutas", () => {
    expect(describeScreen({ pathname: "/", search: "", photos: [], openPhotoId: null })).toContain("Página: inicio");
  });
});

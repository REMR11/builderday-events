import { describe, expect, it } from "vitest";
import { isSlug, isValidFavorite, makeSlug, type FavoriteRef } from "@/lib/supabase/config";

const fav: FavoriteRef = {
  source: "raw-feed",
  nasa_id: "NLF_1234",
  rover: "perseverance",
  sol: 58,
  image_url: "https://mars.nasa.gov/mars2020-raw-images/x.jpg",
  link: "https://mars.nasa.gov/mars2020/multimedia/raw-images/NLF_1234",
};

describe("favoritos: solo referencias a NASA", () => {
  it("acepta una referencia válida", () => {
    expect(isValidFavorite(fav)).toBe(true);
    expect(isValidFavorite({ ...fav, source: "image-library", image_url: "https://images-assets.nasa.gov/image/A/A~medium.jpg", link: null })).toBe(true);
  });
  it("rechaza URLs fuera de nasa.gov, http, ids vacíos y soles negativos", () => {
    expect(isValidFavorite({ ...fav, image_url: "https://evil.example/x.jpg" })).toBe(false);
    expect(isValidFavorite({ ...fav, image_url: "http://mars.nasa.gov/x.jpg" })).toBe(false);
    expect(isValidFavorite({ ...fav, image_url: "https://nasa.gov.evil.example/x.jpg" })).toBe(false);
    expect(isValidFavorite({ ...fav, nasa_id: "" })).toBe(false);
    expect(isValidFavorite({ ...fav, sol: -1 })).toBe(false);
  });
});

describe("slugs para compartir", () => {
  it("genera 8 caracteres válidos", () => {
    const slug = makeSlug();
    expect(slug).toHaveLength(8);
    expect(isSlug(slug)).toBe(true);
    expect(makeSlug(() => new Uint8Array(8))).toBe("aaaaaaaa");
  });
  it("valida el formato", () => {
    expect(isSlug("abc")).toBe(false);
    expect(isSlug("ABCDEFGH")).toBe(false);
    expect(isSlug("abcd/efg")).toBe(false);
  });
});

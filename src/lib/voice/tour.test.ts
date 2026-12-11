import { describe, expect, it } from "vitest";
import { TOUR_FIRST_MESSAGE, TOUR_STORAGE_KEY, markTourOffered, sessionOptions, shouldOfferTour } from "./tour";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("invitación al tour", () => {
  it("se ofrece solo en la primera visita", () => {
    const s = memoryStorage();
    expect(shouldOfferTour(s)).toBe(true);
    markTourOffered(s);
    expect(s.getItem(TOUR_STORAGE_KEY)).toBe("1");
    expect(shouldOfferTour(s)).toBe(false);
  });

  it("no se ofrece sin storage o si el storage falla", () => {
    expect(shouldOfferTour(null)).toBe(false);
    const broken = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    };
    expect(shouldOfferTour(broken)).toBe(false);
    expect(() => markTourOffered(broken)).not.toThrow();
  });
});

describe("sessionOptions", () => {
  it("en modo tour pasa modo=tour y el primer mensaje del tour", () => {
    expect(sessionOptions("tour", "/")).toEqual({
      dynamicVariables: { pagina_inicial: "/", modo: "tour" },
      overrides: { agent: { firstMessage: TOUR_FIRST_MESSAGE } },
    });
  });

  it("en modo libre no sobrescribe el primer mensaje", () => {
    expect(sessionOptions("libre", "/gallery")).toEqual({
      dynamicVariables: { pagina_inicial: "/gallery", modo: "libre" },
    });
  });
});

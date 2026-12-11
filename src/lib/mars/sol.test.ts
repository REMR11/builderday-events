import { describe, expect, it } from "vitest";
import { localMeanSolarHours, solAt, solForCalendarDate } from "@/lib/mars/sol";

const at = (iso: string) => new Date(iso);

describe("solAt — validado contra el feed de NASA", () => {
  it("Perseverance: foto del sol 2000 a las 13:16 LMST", () => {
    // Feed: date_taken_utc 2026-10-05T17:37:51.642, date_taken_mars Sol-02000M13:16:53.383
    const t = at("2026-10-05T17:37:51.642Z");
    expect(solAt("perseverance", t)).toBe(2000);
    expect(localMeanSolarHours("perseverance", t)).toBeCloseTo(13 + 16.9 / 60, 1);
  });

  it("Perseverance: foto del sol 1000 a las 12:52 LMST", () => {
    const t = at("2023-12-13T05:25:33Z");
    expect(solAt("perseverance", t)).toBe(1000);
    expect(localMeanSolarHours("perseverance", t)).toBeCloseTo(12 + 52.6 / 60, 1);
  });

  it("Perseverance: hoy (sol 2064, foto a las 20:39 LMST)", () => {
    const t = at("2026-12-10T19:26:31.035Z");
    expect(solAt("perseverance", t)).toBe(2064);
    expect(localMeanSolarHours("perseverance", t)).toBeCloseTo(20 + 39.8 / 60, 1);
  });

  it("Curiosity: fotos de los soles 4000, 5000 y 5099", () => {
    expect(solAt("curiosity", at("2023-11-07T01:25:44Z"))).toBe(4000);
    expect(solAt("curiosity", at("2023-11-07T07:24:30Z"))).toBe(4000);
    expect(solAt("curiosity", at("2026-08-30T12:29:37.38683Z"))).toBe(5000);
    expect(localMeanSolarHours("curiosity", at("2026-08-30T12:29:37.38683Z"))).toBeCloseTo(11 + 23.8 / 60, 1);
    expect(solAt("curiosity", at("2026-12-10T09:43:46.71418Z"))).toBe(5099);
  });

  it("el aterrizaje cae en el sol 0", () => {
    expect(solAt("perseverance", at("2021-02-18T20:55:00Z"))).toBe(0);
    expect(solAt("curiosity", at("2012-08-06T05:17:57Z"))).toBe(0);
  });

  it("la fórmula vieja (desde la hora de aterrizaje) fallaba aquí: 12:00 UTC del 2026-12-10", () => {
    expect(solAt("perseverance", at("2026-12-10T12:00:00Z"))).toBe(2064);
  });
});

describe("solForCalendarDate — regla del mediodía local", () => {
  it("2026-12-10 en El Salvador (UTC−6) → 2064 y 5099", () => {
    expect(solForCalendarDate("perseverance", "2026-12-10", -360)).toMatchObject({ status: "ok", sol: 2064 });
    expect(solForCalendarDate("curiosity", "2026-12-10", -360)).toMatchObject({ status: "ok", sol: 5099 });
  });

  it("usa el mediodía de la zona del usuario: el instante cambia con el desfase", () => {
    const utc = solForCalendarDate("perseverance", "2026-12-10", 0);
    const tokyo = solForCalendarDate("perseverance", "2026-12-10", 540);
    expect(utc).toMatchObject({ status: "ok", instant: "2026-12-10T12:00:00.000Z" });
    expect(tokyo).toMatchObject({ status: "ok", instant: "2026-12-10T03:00:00.000Z" });
  });

  it("dentro de un mismo día UTC hay cambio de sol", () => {
    // El sol 2065 de Perseverance empieza ~22:52 UTC del 10-dic.
    expect(solAt("perseverance", at("2026-12-10T22:00:00Z"))).toBe(2064);
    expect(solAt("perseverance", at("2026-12-10T23:59:00Z"))).toBe(2065);
  });

  it("fecha anterior al aterrizaje", () => {
    expect(solForCalendarDate("perseverance", "2000-05-01")).toEqual({
      status: "before-landing",
      landedAt: "2021-02-18T20:55:00Z",
    });
  });

  it("día del aterrizaje antes de la hora de aterrizaje cuenta como antes", () => {
    // Mediodía UTC del 18-feb-2021 es antes de las 20:55 UTC.
    expect(solForCalendarDate("perseverance", "2021-02-18").status).toBe("before-landing");
  });

  it("rover con misión terminada", () => {
    expect(solForCalendarDate("opportunity", "2026-12-10")).toMatchObject({ status: "after-mission" });
  });

  it("fechas inválidas", () => {
    expect(solForCalendarDate("curiosity", "2026-02-30").status).toBe("invalid-date");
    expect(solForCalendarDate("curiosity", "10/12/2026").status).toBe("invalid-date");
    expect(solForCalendarDate("curiosity", "").status).toBe("invalid-date");
  });
});

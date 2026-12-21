import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RUHE_MS, RuhigeUebersetzung, type Stand } from "./fehler_ruhe";

/** Ein Übersetzer, dessen Ergebnisse der Test selbst eintrifft. */
function aufbau() {
  const wartende = new Map<string, (fehler: string) => void>();
  const gestartet: string[] = [];
  const stande: Stand<string>[] = [];
  const lauf = new RuhigeUebersetzung<string>(
    (text) => {
      gestartet.push(text);
      return new Promise<string>((fertig) => wartende.set(text, fertig));
    },
    (stand) => stande.push(stand),
  );
  const antwort = async (text: string, fehler: string) => {
    wartende.get(text)?.(fehler);
    await Promise.resolve();
    await Promise.resolve();
  };
  return { lauf, gestartet, stande, antwort };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("ruhiges Übersetzen", () => {
  it("übersetzt erst nach Ruhe und nur den neuesten Text", () => {
    const { lauf, gestartet } = aufbau();
    lauf.plane("N");
    vi.advanceTimersByTime(RUHE_MS - 1);
    lauf.plane("Na");
    vi.advanceTimersByTime(RUHE_MS - 1);
    expect(gestartet).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(gestartet).toEqual(["Na"]);
  });

  it("verwirft ein Ergebnis zu Text A, das nach Text B eintrifft, und meldet B", async () => {
    const { lauf, gestartet, stande, antwort } = aufbau();
    lauf.plane("A");
    vi.advanceTimersByTime(RUHE_MS);
    expect(gestartet).toEqual(["A"]);

    // Der Text ändert sich, während A noch übersetzt wird.
    lauf.plane("B");
    await antwort("A", "Fehler von A");
    expect(stande.some((s) => s.art === "gilt")).toBe(false);
    expect(stande.at(-1)).toEqual({ art: "wartet" });

    // Nach 500 ms Ruhe gilt genau der Fehler von B.
    vi.advanceTimersByTime(RUHE_MS);
    expect(gestartet).toEqual(["A", "B"]);
    await antwort("B", "Fehler von B");
    expect(stande.at(-1)).toEqual({
      art: "gilt",
      text: "B",
      ergebnis: "Fehler von B",
    });
    expect(stande.filter((s) => s.art === "gilt")).toHaveLength(1);
  });

  it("verwirft auch ein spätes Ergebnis, wenn schon B wartet und noch nichts läuft", async () => {
    const { lauf, stande, antwort } = aufbau();
    lauf.plane("A");
    vi.advanceTimersByTime(RUHE_MS);
    lauf.plane("B");
    vi.advanceTimersByTime(RUHE_MS - 10);
    await antwort("A", "Fehler von A");
    expect(stande.some((s) => s.art === "gilt")).toBe(false);
  });

  it("spült auf Wunsch sofort", async () => {
    const { lauf, gestartet, stande, antwort } = aufbau();
    lauf.plane("A");
    lauf.spuele();
    expect(gestartet).toEqual(["A"]);
    await antwort("A", "ok");
    expect(stande.at(-1)).toEqual({ art: "gilt", text: "A", ergebnis: "ok" });
    // Nichts wartet mehr.
    lauf.spuele();
    expect(gestartet).toEqual(["A"]);
  });

  it("übersetzt ohne Ruhe sofort", () => {
    const { lauf, gestartet } = aufbau();
    lauf.plane("A", 0);
    expect(gestartet).toEqual(["A"]);
  });

  it("verwirft, was wartet", () => {
    const { lauf, gestartet } = aufbau();
    lauf.plane("A");
    lauf.verwirf();
    vi.advanceTimersByTime(RUHE_MS * 2);
    expect(gestartet).toEqual([]);
  });
});

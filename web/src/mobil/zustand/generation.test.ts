import type { Automat } from "./automat";
import { istAktuell, neueGeneration } from "./generation";

type Lauf =
  | { art: "bereit" }
  | { art: "laeuft"; generation: number }
  | { art: "fertig"; generation: number; ergebnis: string }
  | { art: "abgebrochen"; generation: number };

type Ereignis =
  | { art: "start"; generation: number }
  | { art: "abbrechen" }
  | { art: "ergebnis"; generation: number; ergebnis: string };

const lauf: Automat<Lauf, Ereignis> = (zustand, ereignis) => {
  switch (ereignis.art) {
    case "start":
      return { art: "laeuft", generation: ereignis.generation };
    case "abbrechen":
      return zustand.art === "laeuft"
        ? { art: "abgebrochen", generation: zustand.generation }
        : zustand;
    case "ergebnis":
      return zustand.art === "laeuft" && istAktuell(zustand, ereignis)
        ? { ...ereignis, art: "fertig" }
        : zustand;
  }
};

const start = (generation: number): Ereignis => ({ art: "start", generation });
const ergebnis = (generation: number, ergebnis: string): Ereignis => ({
  art: "ergebnis",
  generation,
  ergebnis,
});

const ablauf = (...ereignisse: Ereignis[]) =>
  ereignisse.reduce(lauf, { art: "bereit" } as Lauf);

describe("Generationszähler", () => {
  it("vergibt jede Nummer nur einmal, aufsteigend", () => {
    const erste = neueGeneration();

    expect(neueGeneration()).toBeGreaterThan(erste);
  });

  it("verwirft das Ergebnis eines überholten Laufs", () => {
    const alt = neueGeneration();
    const neu = neueGeneration();

    expect(ablauf(start(alt), start(neu), ergebnis(alt, "alt"))).toEqual({
      art: "laeuft",
      generation: neu,
    });
    expect(
      ablauf(
        start(alt),
        start(neu),
        ergebnis(neu, "neu"),
        ergebnis(alt, "alt"),
      ),
    ).toEqual({ art: "fertig", generation: neu, ergebnis: "neu" });
  });

  it("verwirft das Ergebnis eines abgebrochenen Laufs", () => {
    const g = neueGeneration();

    expect(
      ablauf(start(g), { art: "abbrechen" }, ergebnis(g, "spät")).art,
    ).toBe("abgebrochen");
  });

  it("nimmt kein Ergebnis an, solange nichts läuft", () => {
    expect(ablauf(ergebnis(neueGeneration(), "verirrt")).art).toBe("bereit");
  });
});

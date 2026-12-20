import {
  BEREIT,
  bewerte,
  type Ergebnis,
  staffelAbstand,
  type Testlauf,
  type TestlaufEreignis,
  testlaufReducer,
} from "./testlauf";

const cmp = `| a | b |out|
| 0 | 0 | 0 |
| 0 | 1 | 1 |`;

const ergebnis = (out: string): Ergebnis => {
  const wert = bewerte(cmp, out);
  if (!wert) throw new Error("Ausgabe nicht lesbar");
  return wert;
};

const rot = ergebnis(`| a | b |out|
| 0 | 0 | 1 |
| 0 | 1 | 1 |`);
const gruen = ergebnis(cmp);

const nach = (...ereignisse: TestlaufEreignis[]): Testlauf =>
  ereignisse.reduce(testlaufReducer, BEREIT);

describe("Testlauf", () => {
  it("zeigt Zeile für Zeile und ist mit der letzten fertig", () => {
    const start: TestlaufEreignis[] = [
      { art: "start", generation: 1 },
      { art: "gerechnet", generation: 1, ergebnis: gruen },
    ];
    expect(nach(...start)).toMatchObject({ art: "laeuft", zeile: 0 });
    const zeile: TestlaufEreignis = { art: "zeile", generation: 1 };
    expect(nach(...start, zeile)).toMatchObject({ art: "laeuft", zeile: 1 });
    expect(nach(...start, zeile, zeile)).toMatchObject({
      art: "fertig",
      ergebnis: { bestanden: true },
    });
  });

  it("„Schritt“ zeigt die erste Zeile gleich und dann je Druck eine", () => {
    const lauf = nach(
      { art: "start", generation: 1, schritt: true },
      { art: "gerechnet", generation: 1, ergebnis: rot },
    );
    expect(lauf).toMatchObject({ art: "laeuft", zeile: 1, schritt: true });
    expect(testlaufReducer(lauf, { art: "zeile", generation: 1 }).art).toBe(
      "fertig",
    );
  });

  it("Abbruch: ein abgebrochener Lauf zeigt kein Ergebnis mehr", () => {
    const abgebrochen = nach(
      { art: "start", generation: 1 },
      { art: "abbrechen" },
    );
    expect(abgebrochen).toEqual({ art: "abgebrochen", generation: 1 });
    expect(
      testlaufReducer(abgebrochen, {
        art: "gerechnet",
        generation: 1,
        ergebnis: gruen,
      }),
    ).toBe(abgebrochen);
    expect(testlaufReducer(abgebrochen, { art: "zeile", generation: 1 })).toBe(
      abgebrochen,
    );
  });

  it("Neustart: das Ergebnis des alten Laufs erscheint nie", () => {
    const neu = nach(
      { art: "start", generation: 1 },
      { art: "start", generation: 2 },
    );
    for (const alt of [
      { art: "gerechnet", generation: 1, ergebnis: rot },
      { art: "zeile", generation: 1 },
      { art: "gescheitert", generation: 1, meldung: { text: "alt" } },
    ] satisfies TestlaufEreignis[]) {
      expect(testlaufReducer(neu, alt)).toBe(neu);
    }
    expect(
      testlaufReducer(neu, {
        art: "gerechnet",
        generation: 2,
        ergebnis: gruen,
      }),
    ).toMatchObject({ art: "laeuft", generation: 2, ergebnis: gruen });
  });

  it("verwirft ein Ergebnis, sobald sich der Text ändert", () => {
    expect(nach({ art: "start", generation: 1 }, { art: "verwerfen" })).toEqual(
      BEREIT,
    );
  });
});

describe("bewerte", () => {
  it("findet die abweichenden Zeilen", () => {
    expect(rot.spalten).toEqual(["a", "b", "out"]);
    expect(rot.abweichend).toEqual([0]);
    expect(rot.bestanden).toBe(false);
    expect(rot.ist[0]).toEqual(["0", "0", "1"]);
  });

  it("lässt `*` jeden Wert gelten", () => {
    expect(bewerte("|out|\n| * |", "|out|\n| 1 |")?.bestanden).toBe(true);
  });

  it("zählt eine fehlende Zeile als nicht bestanden", () => {
    expect(ergebnis("| a | b |out|\n| 0 | 0 | 0 |").bestanden).toBe(false);
  });
});

describe("Staffelung", () => {
  it("bleibt auch bei vielen Zeilen unter der Obergrenze", () => {
    expect(staffelAbstand(4)).toBe(120);
    expect(staffelAbstand(32)).toBe(30);
    expect(staffelAbstand(100) * 100).toBeLessThanOrEqual(1500);
  });
});

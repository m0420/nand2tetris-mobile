import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import {
  type ChipStoreDispatch,
  makeChipStore,
  type TestStep,
} from "@nand2tetris/components/stores/chip.store.js";
import * as bit from "@nand2tetris/projects/project_03/01_bit.js";
import { Clock } from "@nand2tetris/simulator/chip/clock.js";
import { produce } from "immer";
import {
  BEREIT,
  bewerte,
  breiteVon,
  type Ergebnis,
  gezeigt,
  istLang,
  schritte,
  staffelAbstand,
  type Testlauf,
  type TestlaufEreignis,
  testlaufReducer,
  zellwert,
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

const schritt = (
  rows: number,
  count: number,
  mehr: Partial<TestStep> = {},
): TestStep => ({ line: count, rows, echo: "", count, ...mehr });

// Die erste Anweisung legt nur die Kopfzeile an.
const spur = [schritt(0, 1), schritt(1, 2), schritt(2, 3)];

const gerechnet = (
  generation: number,
  wert: Ergebnis,
  eintraege: TestStep[] = spur,
  fertig = true,
): TestlaufEreignis => ({
  art: "gerechnet",
  generation,
  ergebnis: wert,
  spur: eintraege,
  fertig,
});

const start: TestlaufEreignis = { art: "start", generation: 1 };
const weiter: TestlaufEreignis = { art: "weiter", generation: 1 };

describe("Testlauf", () => {
  it("zeigt Zeile für Zeile und ist mit der letzten fertig", () => {
    const lauf = [start, gerechnet(1, gruen)];
    expect(gezeigt(nach(...lauf))).toBe(0);
    // Der erste Takt der Uhr führt gleich bis zur ersten Zeile.
    expect(gezeigt(nach(...lauf, weiter))).toBe(1);
    expect(schritte(nach(...lauf, weiter))).toBe(2);
    expect(nach(...lauf, weiter, weiter)).toMatchObject({
      art: "fertig",
      ergebnis: { bestanden: true },
    });
  });

  it("„Schritt“ zeigt die erste Zeile gleich und dann je Druck eine", () => {
    const lauf = nach(
      { art: "start", generation: 1, schritt: true },
      gerechnet(1, rot),
    );
    expect(lauf).toMatchObject({ art: "laeuft", pause: true });
    expect(gezeigt(lauf)).toBe(1);
    // Angehalten rührt die Uhr nichts.
    expect(testlaufReducer(lauf, weiter)).toBe(lauf);
    expect(testlaufReducer(lauf, { art: "schritt", generation: 1 }).art).toBe(
      "fertig",
    );
  });

  it("hält am Haltepunkt an und läuft auf Druck weiter", () => {
    const halt = { variable: "time", value: 1 };
    const amEnde = [schritt(1, 1), schritt(2, 2, { halt })];
    const lauf = nach(start, gerechnet(1, gruen, amEnde), weiter, weiter);
    expect(lauf).toMatchObject({ art: "laeuft", pause: true });
    expect(testlaufReducer(lauf, { art: "fortsetzen" }).art).toBe("fertig");
  });

  it("wartet, solange das Skript noch rechnet", () => {
    const bisher = nach(
      start,
      gerechnet(1, gruen, spur.slice(0, 2), false),
      weiter,
    );
    expect(bisher).toMatchObject({ art: "laeuft", rechnet: true, stand: 2 });
    expect(testlaufReducer(bisher, weiter)).toBe(bisher);
    expect(testlaufReducer(bisher, gerechnet(1, gruen)).art).toBe("laeuft");
  });

  it("Abbruch: ein abgebrochener Lauf zeigt kein Ergebnis mehr", () => {
    const abgebrochen = nach(start, { art: "abbrechen" });
    expect(abgebrochen).toEqual({ art: "abgebrochen", generation: 1 });
    expect(testlaufReducer(abgebrochen, gerechnet(1, gruen))).toBe(abgebrochen);
    expect(testlaufReducer(abgebrochen, weiter)).toBe(abgebrochen);
  });

  it("Neustart: das Ergebnis des alten Laufs erscheint nie", () => {
    const neu = nach(start, { art: "start", generation: 2 });
    for (const alt of [
      gerechnet(1, rot),
      weiter,
      { art: "gescheitert", generation: 1, meldung: { text: "alt" } },
    ] satisfies TestlaufEreignis[]) {
      expect(testlaufReducer(neu, alt)).toBe(neu);
    }
    expect(testlaufReducer(neu, gerechnet(2, gruen))).toMatchObject({
      art: "laeuft",
      generation: 2,
      ergebnis: gruen,
    });
  });

  it("verwirft ein Ergebnis, sobald sich der Text ändert", () => {
    expect(nach(start, { art: "verwerfen" })).toEqual(BEREIT);
  });

  it("lässt festgestellte Eingänge und den Takt, wie sie waren", async () => {
    const fs = new FileSystem(
      new ObjectFileSystemAdapter({
        "projects/03/Bit.hdl": bit.hdl,
        "projects/03/Bit.tst": bit.tst,
        "projects/03/Bit.cmp": bit.cmp,
      }),
    );
    const dispatch: { current: ChipStoreDispatch } = {
      current: () => undefined,
    };
    const { initialState, actions, reducers } = makeChipStore(
      fs,
      () => undefined,
      {},
      dispatch,
      false,
    );
    let state = initialState;
    dispatch.current = ({ action, payload }) => {
      state = produce(state, (entwurf: typeof initialState) => {
        // biome-ignore lint/suspicious/noExplicitAny: jede Aktion trägt ihr eigenes
        reducers[action](entwurf, payload as any);
      });
    };
    await actions.initialize();
    await actions.loadChip("/projects/03/Bit.hdl");
    await actions.toggleBuiltin();
    const eingaenge: [string, number][] = [
      ["in", 1],
      ["load", 1],
    ];
    actions.setInputs(eingaenge);
    // Drei halbe Takte: Die Uhr steht nach dem zweiten tick auf „1+“.
    actions.clock();
    actions.clock();
    actions.clock();
    const chip = state.sim.chip[0];
    const wert = (name: string) => chip?.get(name)?.voltage();
    expect(String(Clock.get())).toBe("1+");
    expect(wert("out")).toBe(1);

    const lauf = await actions.runTest(
      await fs.readFile("/projects/03/Bit.tst"),
    );

    expect(bewerte(lauf.cmp, lauf.out)?.bestanden).toBe(true);
    expect(String(Clock.get())).toBe("1+");
    expect([wert("in"), wert("load"), wert("out")]).toEqual([1, 1, 1]);
    // Der Chip folgt der Uhr wieder.
    actions.setInputs([["in", 0]]);
    actions.clock();
    expect(String(Clock.get())).toBe("2");
    expect(wert("out")).toBe(1);
    actions.clock();
    actions.clock();
    expect(wert("out")).toBe(0);
  });
});

it("findet die Breite auch zu einem gekürzten Spaltennamen", () => {
  const breiten = { inM: 16, addressM: 15 };
  expect(breiteVon("addre", breiten)).toBe(15);
  expect(breiteVon("inM", breiten)).toBe(16);
  expect(breiteVon("time", breiten)).toBeUndefined();
});

it("die Spalten der Geräte sind ein Wort breit und lesen wie die Pins", () => {
  for (const spalte of [
    "DRegiste",
    "ARegister",
    "PC[]",
    "RAM16K[2]",
    "Screen[0]",
  ]) {
    expect(breiteVon(spalte, {}), spalte).toBe(16);
  }
  expect(zellwert("-1", breiteVon("PC[]", {}), "hex")).toBe("0xFFFF");
  expect(zellwert("5", breiteVon("RAM16K[0]", {}), "bin")).toBe(
    "0000000000000101",
  );
  expect(zellwert("12345", breiteVon("DRegister[]", {}), "dez")).toBe("12345");
  // Die Spalte `time` und Pins, die so ähnlich heißen, bleiben, wie sie sind.
  expect(breiteVon("pc", {})).toBeUndefined();
});

it("schreibt Buswerte der Tabelle im Zahlenformat des Chips", () => {
  expect(zellwert("1111111111111111", 16, "dez")).toBe("-1");
  expect(zellwert("-1", 16, "hex")).toBe("0xFFFF");
  expect(zellwert("5", 16, "bin")).toBe("0000000000000101");
  expect(zellwert("011", 3, "dez")).toBe("3");
  expect(zellwert("1", 1, "hex")).toBe("1");
  expect(zellwert("3+", undefined, "hex")).toBe("3+");
  expect(zellwert("*******", 16, "dez")).toBe("*******");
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

describe("Tempo", () => {
  it("lässt sich nur bei Läufen über eine Sekunde wählen", () => {
    expect(istLang(60)).toBe(false);
    expect(istLang(61)).toBe(true);
  });
});

describe("Staffelung", () => {
  it("bleibt auch bei vielen Zeilen unter der Obergrenze", () => {
    expect(staffelAbstand(4)).toBe(120);
    expect(staffelAbstand(32)).toBe(30);
    expect(staffelAbstand(100) * 100).toBeLessThanOrEqual(1500);
  });
});

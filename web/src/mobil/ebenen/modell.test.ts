import { describe, expect, it } from "vitest";
import {
  type EbenenAktion,
  type EbenenZustand,
  type Eintrag,
  ebenenReducer,
  hatModal,
  LEER,
} from "./modell";
import { ebenen } from "./speicher";

const eintrag = (id: string, teile: Partial<Eintrag> = {}): Eintrag => ({
  id,
  art: "modal",
  ausloeser: null,
  erlaubtDarueber: false,
  dauerhaft: false,
  ...teile,
});

const nach = (...aktionen: EbenenAktion[]) =>
  aktionen.reduce(ebenenReducer, LEER);

const oeffne = (id: string, teile: Partial<Eintrag> = {}): EbenenAktion => ({
  art: "oeffnen",
  eintrag: eintrag(id, teile),
});
const schliesse = (id: string): EbenenAktion => ({
  art: "schliessen",
  id,
  grund: "knopf",
});
const ids = (z: EbenenZustand) => z.stapel.map((e) => e.id);
const dauerhaft = { art: "blatt", dauerhaft: true, stufe: "klein" } as const;

describe("Ebenen-Reducer", () => {
  it("öffnet dieselbe id nur einmal", () => {
    const einmal = nach(oeffne("a", { erlaubtDarueber: true }));
    expect(ebenenReducer(einmal, oeffne("a"))).toBe(einmal);
  });

  it("ersetzt ein Modal ohne erlaubtDarueber und behält dessen Auslöser", () => {
    const knopf = {} as HTMLElement;
    const z = nach(
      oeffne("a", { ausloeser: knopf }),
      oeffne("b", { ausloeser: {} as HTMLElement }),
    );
    expect(ids(z)).toEqual(["b"]);
    expect(z.stapel[0].ausloeser).toBe(knopf);
  });

  it("legt ein Modal über einen Eintrag mit erlaubtDarueber", () => {
    const z = nach(
      oeffne("a", { art: "blatt", erlaubtDarueber: true }),
      oeffne("b"),
    );
    expect(ids(z)).toEqual(["a", "b"]);
  });

  it("schließt mit einem tieferen Eintrag alle darüber", () => {
    const z = nach(
      oeffne("a", { erlaubtDarueber: true }),
      oeffne("b", { erlaubtDarueber: true }),
      oeffne("c"),
      schliesse("b"),
    );
    expect(ids(z)).toEqual(["a"]);
  });

  it("zählt das dauerhafte Blatt nicht als Modal und schließt es nie", () => {
    const nur = nach(oeffne("werkbank", dauerhaft));
    expect(hatModal(nur)).toBe(false);
    expect(ebenenReducer(nur, { art: "zurueck" })).toBe(nur);
    expect(ebenenReducer(nur, { art: "alleSchliessen" })).toBe(nur);
    expect(ebenenReducer(nur, schliesse("werkbank"))).toBe(nur);
    // Ein Modal darüber ersetzt es nicht.
    expect(ids(ebenenReducer(nur, oeffne("a")))).toEqual(["werkbank", "a"]);
  });

  it("nimmt das dauerhafte Blatt nur mit seinem Besitzer weg, ohne Modale", () => {
    const z = nach(oeffne("werkbank", dauerhaft), oeffne("a"), {
      art: "schliessen",
      id: "werkbank",
      grund: "entfernt",
    });
    expect(ids(z)).toEqual(["a"]);
  });

  it("legt ein spät geöffnetes dauerhaftes Blatt unter die Modale", () => {
    expect(ids(nach(oeffne("a"), oeffne("werkbank", dauerhaft)))).toEqual([
      "werkbank",
      "a",
    ]);
  });

  it("stellt die Stufe", () => {
    const z = nach(oeffne("werkbank", dauerhaft), {
      art: "stufe",
      id: "werkbank",
      stufe: "gross",
    });
    expect(z.stapel[0].stufe).toBe("gross");
  });

  it("schließt mit zurueck genau die oberste Ebene", () => {
    const z = nach(oeffne("a", { erlaubtDarueber: true }), oeffne("b"), {
      art: "zurueck",
    });
    expect(ids(z)).toEqual(["a"]);
  });

  it("hält nie mehr als einen Toast, ohne den Stapel zu berühren", () => {
    const toast = (id: string): EbenenAktion => ({
      art: "oeffnen",
      eintrag: { id, art: "toast" },
    });
    const z = nach(oeffne("a"), toast("eins"), toast("zwei"));
    expect(z.toast?.id).toBe("zwei");
    expect(ids(z)).toEqual(["a"]);
    expect(nach(toast("eins")).stapel).toEqual([]);
    expect(ebenenReducer(z, schliesse("zwei")).toast).toBeNull();
  });
});

describe("Speicher", () => {
  it("sagt dem Besitzer, warum der Stapel seine Ebene schloss", () => {
    const gruende: string[] = [];
    const weg = ["a", "b"].map((id) =>
      ebenen.besitze(id, (grund) => gruende.push(`${id}:${grund}`)),
    );
    ebenen.sende(oeffne("a"));
    ebenen.sende(oeffne("b"));
    ebenen.sende({ art: "zurueck" });
    expect(gruende).toEqual(["a:ersetzt", "b:zurueck"]);
    for (const loslassen of weg) loslassen();
  });
});

// Kleiner Zufallsgenerator mit festem Startwert (mulberry32).
function zufall(saat: number) {
  let a = saat;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("Zufall", () => {
  it("Zufall: 1000 Folgen lassen höchstens ein Modal oben und keine doppelte id", () => {
    const rnd = zufall(20261220);
    const aus = <T>(liste: readonly T[]) =>
      liste[Math.floor(rnd() * liste.length)];
    const namen = ["a", "b", "c", "d", "werkbank", "toast"];

    const aktion = (): EbenenAktion => {
      const id = aus(namen);
      switch (
        aus([
          "oeffnen",
          "oeffnen",
          "oeffnen",
          "schliessen",
          "stufe",
          "zurueck",
          "alleSchliessen",
        ] as const)
      ) {
        case "oeffnen":
          if (id === "toast") {
            return { art: "oeffnen", eintrag: { id, art: "toast" } };
          }
          return oeffne(
            id,
            id === "werkbank"
              ? dauerhaft
              : {
                  art: aus(["blatt", "modal"] as const),
                  erlaubtDarueber: rnd() < 0.4,
                },
          );
        case "schliessen":
          return {
            art: "schliessen",
            id,
            grund: aus(["knopf", "wischen", "entfernt"] as const),
          };
        case "stufe":
          return { art: "stufe", id, stufe: aus(["klein", "gross"] as const) };
        case "zurueck":
          return { art: "zurueck" };
        case "alleSchliessen":
          return { art: "alleSchliessen" };
      }
    };

    let tiefste = 0;
    for (let folge = 0; folge < 1000; folge++) {
      let z = LEER;
      for (let schritt = 0; schritt < 30; schritt++) {
        const a = aktion();
        const vorher = z;
        z = ebenenReducer(z, a);
        const wo = `Folge ${folge}, Schritt ${schritt}: ${JSON.stringify(a)}`;

        expect(new Set(ids(z)).size, wo).toBe(z.stapel.length);
        const modale = z.stapel.filter((e) => !e.dauerhaft);
        // Dauerhafte liegen unten.
        expect(z.stapel.slice(z.stapel.length - modale.length), wo).toEqual(
          modale,
        );
        // Unter dem obersten liegt nur, was ein weiteres erlaubt.
        expect(
          modale.slice(0, -1).every((e) => e.erlaubtDarueber),
          wo,
        ).toBe(true);
        if (a.art === "zurueck") {
          // Zurück nimmt von oben, der Rest bleibt in seiner Reihenfolge.
          expect(ids(z), wo).toEqual(
            ids(vorher).slice(
              0,
              vorher.stapel.length - (hatModal(vorher) ? 1 : 0),
            ),
          );
        }
        tiefste = Math.max(tiefste, modale.length);
      }
    }
    // Die Folgen erreichen wirklich gestapelte Ebenen.
    expect(tiefste).toBeGreaterThanOrEqual(3);
  });
});

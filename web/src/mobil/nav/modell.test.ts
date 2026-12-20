import {
  bildschirm,
  type NavEreignis,
  type NavZustand,
  navReducer,
  startZustand,
} from "./modell";

const platine = bildschirm("platine", "01");
const not = bildschirm("werkbank", "Not");
const and = bildschirm("werkbank", "And");

const oeffnen = (b = platine): NavEreignis => ({
  art: "oeffnen",
  bildschirm: b,
});
const zurueck: NavEreignis = { art: "zurueck", hatModal: false };

const ablauf = (...ereignisse: NavEreignis[]) =>
  ereignisse.reduce(navReducer, startZustand());

const stapel = (zustand: NavZustand, tab = zustand.tab) =>
  zustand.stapel[tab].map((b) => b.schluessel);

describe("navReducer", () => {
  it("beginnt in Bauen, jeder Tab mit seiner Wurzel", () => {
    const zustand = startZustand();

    expect(zustand.tab).toBe("bauen");
    expect(stapel(zustand, "bauen")).toEqual(["bauplan"]);
    expect(stapel(zustand, "lernen")).toEqual(["kurs"]);
    expect(stapel(zustand, "ich")).toEqual(["ich"]);
  });

  it("führt je Tab einen eigenen Stapel", () => {
    const zustand = ablauf(
      oeffnen(),
      { art: "tab", tab: "lernen" },
      oeffnen(bildschirm("einheit", "1.4")),
      { art: "tab", tab: "bauen" },
    );

    expect(stapel(zustand)).toEqual(["bauplan", "platine/01"]);
    expect(stapel(zustand, "lernen")).toEqual(["kurs", "einheit/1.4"]);
  });

  it("springt beim Tippen auf den aktiven Tab zur Wurzel", () => {
    const zustand = ablauf(oeffnen(), oeffnen(not), {
      art: "tab",
      tab: "bauen",
    });

    expect(stapel(zustand)).toEqual(["bauplan"]);
  });

  it("geht zurück bis zur Wurzel und nicht weiter", () => {
    expect(stapel(ablauf(oeffnen(), oeffnen(not), zurueck))).toEqual([
      "bauplan",
      "platine/01",
    ]);

    const wurzel = startZustand();
    expect(navReducer(wurzel, zurueck)).toBe(wurzel);
  });

  it("lässt Zurück der offenen Ebene, wenn hatModal", () => {
    const zustand = ablauf(oeffnen(), oeffnen(not));

    expect(navReducer(zustand, { art: "zurueck", hatModal: true })).toBe(
      zustand,
    );
  });

  it("öffnet bei Doppeltipp nur einmal", () => {
    const zustand = ablauf(oeffnen());

    expect(navReducer(zustand, oeffnen())).toBe(zustand);
  });

  it("geht zu einem schon offenen Bildschirm zurück statt ihn zu doppeln", () => {
    expect(stapel(ablauf(oeffnen(), oeffnen(not), oeffnen(platine)))).toEqual([
      "bauplan",
      "platine/01",
    ]);
  });

  it("zurueckBis endet beim obersten Bildschirm der Art", () => {
    const zustand = ablauf(oeffnen(), oeffnen(not), oeffnen(and));

    expect(
      stapel(navReducer(zustand, { art: "zurueckBis", ziel: "platine" })),
    ).toEqual(["bauplan", "platine/01"]);
    expect(
      stapel(navReducer(zustand, { art: "zurueckBis", ziel: "bauplan" })),
    ).toEqual(["bauplan"]);
    expect(navReducer(zustand, { art: "zurueckBis", ziel: "werkbank" })).toBe(
      zustand,
    );
    expect(navReducer(zustand, { art: "zurueckBis", ziel: "einheit" })).toBe(
      zustand,
    );
  });

  it("ersetzen tauscht den obersten Bildschirm", () => {
    expect(
      stapel(
        ablauf(oeffnen(), oeffnen(not), { art: "ersetzen", bildschirm: and }),
      ),
    ).toEqual(["bauplan", "platine/01", "werkbank/And"]);
  });

  it("ersetzen lässt die Wurzel liegen", () => {
    expect(stapel(ablauf({ art: "ersetzen", bildschirm: platine }))).toEqual([
      "bauplan",
      "platine/01",
    ]);
  });

  it("ersetzen durch einen tieferen Bildschirm doppelt ihn nicht", () => {
    expect(
      stapel(
        ablauf(oeffnen(), oeffnen(not), {
          art: "ersetzen",
          bildschirm: platine,
        }),
      ),
    ).toEqual(["bauplan", "platine/01"]);
  });
});

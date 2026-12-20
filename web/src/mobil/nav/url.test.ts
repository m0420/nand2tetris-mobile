import {
  bildschirm,
  type NavEreignis,
  navReducer,
  startZustand,
  TABS,
  UNTER_ARTEN,
} from "./modell";
import { spiegle, urlAus, zustandAus } from "./url";

const ablauf = (...ereignisse: NavEreignis[]) =>
  ereignisse.reduce(navReducer, startZustand());

const oeffnen = (
  art: (typeof UNTER_ARTEN)[number],
  parameter: string,
): NavEreignis => ({
  art: "oeffnen",
  bildschirm: bildschirm(art, parameter),
});

// Punkte, Trennzeichen der URL, Leerzeichen, Umlaute und die eigene Ersetzung.
const PARAMETER = [
  "01",
  "Not",
  "1.4",
  ".",
  "..",
  "~",
  "%2E",
  "a/b",
  "?x=1&y#z",
  "Über uns+",
];

describe("URL-Spiegel", () => {
  it("URL zeigt den Stapel des aktiven Tabs als Pfad", () => {
    const zustand = ablauf(
      oeffnen("platine", "01"),
      oeffnen("werkbank", "Not"),
    );

    expect(urlAus(zustand, "/")).toBe("/bauen/platine/01/werkbank/Not");
    expect(urlAus(zustand, "/web-ide/")).toBe(
      "/web-ide/bauen/platine/01/werkbank/Not",
    );
  });

  it("URL trägt die Stapel der anderen Tabs in der Query", () => {
    const zustand = ablauf(
      oeffnen("platine", "01"),
      { art: "tab", tab: "lernen" },
      oeffnen("einheit", "3"),
    );

    expect(urlAus(zustand, "/")).toBe("/lernen/einheit/3?bauen=platine%2F01");
    expect(zustandAus(urlAus(zustand, "/"), "/")).toEqual(zustand);
  });

  it("URL hat im Pfad keinen Punkt, damit die App neu laden kann", () => {
    const url = urlAus(
      ablauf(oeffnen("einheit", "1.4"), oeffnen("einheit", "..")),
      "/",
    );

    expect(url).not.toContain(".");
  });

  it.each(["/", "/web-ide/"])(
    "URL hin und zurück unter %s: jeder Zustand entsteht wieder",
    (basis) => {
      // Fester Startwert, damit ein Fund wiederholbar ist.
      let saat = 7;
      const zufall = (n: number) => {
        saat = (saat * 48271) % 2147483647;
        return saat % n;
      };
      const aus = <T>(liste: readonly T[]) => liste[zufall(liste.length)];
      const ereignis = (): NavEreignis =>
        aus<() => NavEreignis>([
          () => oeffnen(aus(UNTER_ARTEN), aus(PARAMETER)),
          () => oeffnen(aus(UNTER_ARTEN), aus(PARAMETER)),
          () => ({ art: "tab", tab: aus(TABS) }),
          () => ({ art: "zurueck", hatModal: false }),
          () => ({
            art: "ersetzen",
            bildschirm: bildschirm(aus(UNTER_ARTEN), aus(PARAMETER)),
          }),
        ])();

      let zustand = startZustand();
      for (let i = 0; i < 1000; i++) {
        zustand = navReducer(zustand, ereignis());
        expect(zustandAus(urlAus(zustand, basis), basis)).toEqual(zustand);
      }
    },
  );

  it("URL ohne Navigation ergibt null", () => {
    expect(zustandAus("/", "/")).toBeNull();
    expect(zustandAus("/chip", "/")).toBeNull();
    expect(zustandAus("/anderswo/bauen", "/web-ide/")).toBeNull();
    expect(zustandAus("/web-ide/", "/web-ide/")).toBeNull();
  });

  it("URL mit Unsinn behält den lesbaren Anfang", () => {
    const platine = ablauf(oeffnen("platine", "01"));

    for (const url of [
      "/bauen/platine/01/",
      "/bauen/platine/01/werkbank",
      "/bauen/platine/01/fremd/x",
      "/bauen/platine/01/werkbank/%E0%A4%A",
      "/bauen/platine/01?lernen=%&fremd=1",
    ]) {
      expect(zustandAus(url, "/"), url).toEqual(platine);
    }
  });

  it("URL wird nur ersetzt, der Verlauf wächst nicht", () => {
    const ersetzen = vi.spyOn(history, "replaceState");
    const laenge = history.length;
    const zustand = ablauf(oeffnen("platine", "01"));

    spiegle(zustand, "/");

    expect(ersetzen).toHaveBeenCalledOnce();
    expect(history.length).toBe(laenge);
    expect(location.pathname).toBe("/bauen/platine/01");
    expect(zustandAus(location.href, "/")).toEqual(zustand);
    ersetzen.mockRestore();
  });
});

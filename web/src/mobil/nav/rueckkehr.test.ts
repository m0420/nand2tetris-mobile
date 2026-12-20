import { beforeEach, describe, expect, it } from "vitest";
import {
  bildschirm,
  type NavZustand,
  navReducer,
  startZustand,
} from "./modell";
import { kapitelVon, liesOrt, merkeOrt, startOrt } from "./rueckkehr";
import { urlAus } from "./url";

const BASIS = "/web-ide/";
const VERLASSEN = Date.UTC(2026, 2, 2, 12);
const MINUTE = 60_000;

const oeffne = (zustand: NavZustand, art: "platine" | "werkbank", p: string) =>
  navReducer(zustand, { art: "oeffnen", bildschirm: bildschirm(art, p) });
const werkbank = oeffne(
  oeffne(startZustand(), "platine", "01"),
  "werkbank",
  "Xor",
);
const ort = { url: urlAus(werkbank, BASIS), zeit: VERLASSEN };
const start = (minuten: number, url = BASIS) =>
  urlAus(
    startOrt({
      url,
      ort,
      jetzt: VERLASSEN + minuten * MINUTE,
      kapitel: "01",
      basis: BASIS,
    }),
    BASIS,
  );

describe("rueckkehr", () => {
  beforeEach(() => localStorage.clear());

  it("29 Minuten nach dem Verlassen geht es in die Werkbank", () => {
    expect(start(29)).toBe("/web-ide/bauen/platine/01/werkbank/Xor");
  });

  it("31 Minuten nach dem Verlassen geht es auf die Platine", () => {
    expect(start(31)).toBe("/web-ide/bauen/platine/01");
  });

  it("die Frist gilt auch beim Neuladen mit der gespiegelten URL", () => {
    expect(start(31, ort.url)).toBe("/web-ide/bauen/platine/01");
    expect(start(29, ort.url)).toBe(ort.url);
  });

  it("ein Deep Link geht vor", () => {
    const link = "/web-ide/bauen/werkzeug/cpu";
    expect(start(1, link)).toBe(link);
  });

  it("der erste Start zeigt die Platine von Kapitel 1", () => {
    const erst = startOrt({
      url: BASIS,
      ort: liesOrt(),
      jetzt: VERLASSEN,
      kapitel: kapitelVon(undefined),
      basis: BASIS,
    });
    expect(urlAus(erst, BASIS)).toBe("/web-ide/bauen/platine/01");
  });

  it("nimmt das Kapitel der zuletzt geöffneten Datei", () => {
    expect(kapitelVon("02")).toBe("02");
    expect(kapitelVon("99")).toBe("01");
    expect(kapitelVon("")).toBe("01");
  });

  it("liest den gemerkten Ort und verwirft Unlesbares", () => {
    merkeOrt(ort);
    expect(liesOrt()).toEqual(ort);
    localStorage.setItem("/mobil/ort", "{");
    expect(liesOrt()).toBeNull();
  });
});

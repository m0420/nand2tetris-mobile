import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  anwenden,
  darstellungLesen,
  darstellungSchreiben,
  startTheme,
} from "./theme";

const DUNKEL = "(prefers-color-scheme: dark)";
const KONTRAST = "(prefers-contrast: more)";
const BEWEGUNG = "(prefers-reduced-motion: reduce)";
const MEDIEN = [DUNKEL, KONTRAST, BEWEGUNG];

const wurzel = document.documentElement;

// Eine Medienabfrage, deren Zustand der Test setzt und die Listener meldet.
let an: Set<string>;
let hoerer: Map<string, Set<() => void>>;

function stelleMedienEin(): void {
  an = new Set();
  hoerer = new Map(MEDIEN.map((abfrage) => [abfrage, new Set()]));
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (abfrage: string) => ({
      media: abfrage,
      get matches() {
        return an.has(abfrage);
      },
      addEventListener: (_: string, f: () => void) => {
        hoerer.get(abfrage)?.add(f);
      },
      removeEventListener: (_: string, f: () => void) => {
        hoerer.get(abfrage)?.delete(f);
      },
    }),
  });
}

// Ändert ein Medium und meldet die Änderung wie der Browser.
function setzeMedium(abfrage: string, wert: boolean): void {
  if (wert) an.add(abfrage);
  else an.delete(abfrage);
  for (const f of hoerer.get(abfrage) ?? []) f();
}

beforeEach(stelleMedienEin);

afterEach(() => {
  delete (window as Partial<Window>).matchMedia;
  localStorage.clear();
  delete wurzel.dataset.theme;
  delete wurzel.dataset.kontrast;
  delete wurzel.dataset.bewegung;
});

describe("theme: Darstellung", () => {
  it("theme: ohne gespeicherte Einstellung gilt Auto", () => {
    expect(darstellungLesen()).toBe("system");
  });

  it("theme: ein ungültiger gespeicherter Wert gilt als Auto", () => {
    localStorage.setItem("/theme", "blau");
    expect(darstellungLesen()).toBe("system");
  });

  it("theme: Auto folgt dem System, dunkel bei dunklem System", () => {
    setzeMedium(DUNKEL, true);
    anwenden();
    expect(wurzel.dataset.theme).toBe("dark");
  });

  it("theme: Auto ist hell, wenn das System hell ist", () => {
    anwenden();
    expect(wurzel.dataset.theme).toBe("light");
  });

  it("theme: Hell schlägt ein dunkles System", () => {
    setzeMedium(DUNKEL, true);
    darstellungSchreiben("light");
    expect(wurzel.dataset.theme).toBe("light");
  });

  it("theme: Dunkel schlägt ein helles System", () => {
    darstellungSchreiben("dark");
    expect(wurzel.dataset.theme).toBe("dark");
  });

  it("theme: darstellungSchreiben speichert im Speicher der App und wendet sofort an", () => {
    darstellungSchreiben("dark");
    expect(localStorage.getItem("/theme")).toBe("dark");
    expect(darstellungLesen()).toBe("dark");

    darstellungSchreiben("system");
    expect(localStorage.getItem("/theme")).toBe("system");
    expect(darstellungLesen()).toBe("system");
  });
});

describe("theme: Kontrast und Bewegung", () => {
  it("theme: data-kontrast=mehr bei prefers-contrast: more, sonst kein Attribut", () => {
    setzeMedium(KONTRAST, true);
    anwenden();
    expect(wurzel.dataset.kontrast).toBe("mehr");

    setzeMedium(KONTRAST, false);
    anwenden();
    expect(wurzel.dataset.kontrast).toBeUndefined();
  });

  it("theme: data-bewegung=aus bei reduzierter Bewegung des Systems", () => {
    setzeMedium(BEWEGUNG, true);
    anwenden();
    expect(wurzel.dataset.bewegung).toBe("aus");
  });

  it("theme: data-bewegung=aus, wenn Animationen in den Einstellungen aus sind", () => {
    localStorage.setItem("/settings/animations", "off");
    anwenden();
    expect(wurzel.dataset.bewegung).toBe("aus");
  });

  it("theme: ohne beides gibt es kein data-bewegung", () => {
    anwenden();
    expect(wurzel.dataset.bewegung).toBeUndefined();
  });
});

describe("theme: Listener", () => {
  it("theme: startTheme folgt Änderungen von Schema, Kontrast und Bewegung", () => {
    startTheme();
    expect(wurzel.dataset.theme).toBe("light");

    setzeMedium(DUNKEL, true);
    expect(wurzel.dataset.theme).toBe("dark");

    setzeMedium(KONTRAST, true);
    expect(wurzel.dataset.kontrast).toBe("mehr");

    setzeMedium(BEWEGUNG, true);
    expect(wurzel.dataset.bewegung).toBe("aus");
  });

  it("theme: die Aufräumfunktion meldet alle Listener ab", () => {
    const ende = startTheme();
    ende();

    for (const abfrage of MEDIEN) expect(hoerer.get(abfrage)?.size).toBe(0);
    setzeMedium(DUNKEL, true);
    expect(wurzel.dataset.theme).toBe("light");
  });
});

describe("theme: Tokens", () => {
  it("theme: data-theme=dark aktiviert die dunklen Tokens", () => {
    const stil = document.createElement("style");
    stil.textContent = readFileSync(
      resolve("src/mobil/theme/tokens.gen.css"),
      "utf8",
    );
    document.head.append(stil);
    const farbe = (theme: string) => {
      wurzel.dataset.theme = theme;
      return getComputedStyle(wurzel).getPropertyValue("--farbe-paper").trim();
    };
    try {
      expect(farbe("light")).toBe("#F8F4EA");
      expect(farbe("dark")).toBe("#14161C");
    } finally {
      stil.remove();
    }
  });
});

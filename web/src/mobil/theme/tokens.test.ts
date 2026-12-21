import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { dauer } from "./bewegung";
import { type Dauer, dauerMs } from "./tokens.gen";
import { touch } from "./touch";

// Pfade relativ zu web/, wie in locales.test.ts (Vitest läuft dort).
const QUELLE = resolve("../docs/design/tokens.json");
const CSS = resolve("src/mobil/theme/tokens.gen.css");
const TS = resolve("src/mobil/theme/tokens.gen.ts");
const GENERATOR = pathToFileURL(resolve("scripts/tokens.mjs")).href;

interface Tokens {
  color: { light: Record<string, string>; dark: Record<string, string> };
  "color-more": { light: Record<string, string>; dark: Record<string, string> };
  touch: Record<string, number | string>;
  spick: {
    color: { light: Record<string, string>; dark: Record<string, string> };
    layout: Record<string, number>;
    type: Record<string, unknown>;
  };
}

interface Erzeuger {
  erzeuge(quelle: unknown): { css: string; ts: string };
}

// Die Erzeugung läuft über dynamischen Import mit Variable, damit TypeScript die
// .mjs-Datei nicht auflöst (sie liegt außerhalb von src/).
const generator = (): Promise<Erzeuger> => import(/* @vite-ignore */ GENERATOR);

const quelle = (): Tokens => JSON.parse(readFileSync(QUELLE, "utf8"));
const dauern = Object.keys(dauerMs) as Dauer[];
// Sie bleiben auch bei reduzierter Bewegung (theme.md R6).
const BLEIBT: Dauer[] = ["tap", "fade"];

// Liefert den Inhalt eines Blocks wie `:root[data-theme="light"] { … }`.
function blockVon(css: string, selektor: string): string {
  const start = css.indexOf(`${selektor} {`);
  expect(start, `Block ${selektor} fehlt`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf("}", start));
}

function bewegungReduziert(an: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (abfrage: string) => ({
      matches: an && abfrage.includes("reduce"),
    }),
  });
}

afterEach(() => {
  delete (window as Partial<Window>).matchMedia;
  localStorage.clear();
});

describe("Farbe", () => {
  it("Farbe: jede Farbe steht in Hell und Dunkel mit dem Wert aus tokens.json", () => {
    const css = readFileSync(CSS, "utf8");
    const t = quelle();
    const hell = blockVon(css, ':root[data-theme="light"]');
    const dunkel = blockVon(css, ':root[data-theme="dark"]');
    for (const [name, wert] of Object.entries(t.color.light)) {
      expect(hell, name).toContain(`--farbe-${name}: ${wert};`);
    }
    for (const [name, wert] of Object.entries(t.color.dark)) {
      expect(dunkel, name).toContain(`--farbe-${name}: ${wert};`);
    }
  });

  it("Farbe: erhöhter Kontrast überschreibt in Hell und Dunkel die Werte aus color-more", () => {
    const css = readFileSync(CSS, "utf8");
    const t = quelle();
    const hell = blockVon(css, ':root[data-kontrast="mehr"]');
    const dunkel = blockVon(
      css,
      ':root[data-theme="dark"][data-kontrast="mehr"]',
    );
    for (const [name, wert] of Object.entries(t["color-more"].light)) {
      expect(hell, name).toContain(`--farbe-${name}: ${wert};`);
    }
    for (const [name, wert] of Object.entries(t["color-more"].dark)) {
      expect(dunkel, name).toContain(`--farbe-${name}: ${wert};`);
    }
  });
});

describe("Spickzettel", () => {
  it("Spick: Farben in Hell und Dunkel, Maße und Ziffernschrift stehen als --spick-*", () => {
    const css = readFileSync(CSS, "utf8");
    const { spick } = quelle();
    const hell = blockVon(css, ':root[data-theme="light"]');
    const dunkel = blockVon(css, ':root[data-theme="dark"]');
    expect(Object.keys(spick.color.light).sort()).toEqual(
      Object.keys(spick.color.dark).sort(),
    );
    for (const [name, wert] of Object.entries(spick.color.light)) {
      expect(hell, name).toContain(`--spick-${name}: ${wert};`);
    }
    for (const [name, wert] of Object.entries(spick.color.dark)) {
      expect(dunkel, name).toContain(`--spick-${name}: ${wert};`);
    }
    for (const [name, wert] of Object.entries(spick.layout)) {
      expect(css, name).toContain(`--spick-${name}: ${wert}px;`);
    }
    for (const stufe of Object.keys(spick.type)) {
      expect(css, stufe).toContain(`--schrift-spick-${stufe}-groesse:`);
    }
  });

  it("Spick: eine Zeile ist mindestens so hoch wie ein Ziel", () => {
    const { spick, touch: t } = quelle();
    expect(spick.layout["zeile-hoehe"]).toBeGreaterThanOrEqual(
      Number(t["target-min"]),
    );
  });
});

describe("Drift", () => {
  it("Drift: tokens.gen.css und tokens.gen.ts entsprechen tokens.json", async () => {
    const { erzeuge } = await generator();
    const { css, ts } = erzeuge(quelle());
    const hinweis =
      "Drift: tokens.json und die erzeugten Dateien laufen auseinander. Behebung: npm run tokens -w web";
    expect(readFileSync(CSS, "utf8"), hinweis).toBe(css);
    expect(readFileSync(TS, "utf8"), hinweis).toBe(ts);
  });
});

describe("Bewegung", () => {
  it("reduziert: dauer() liefert 0 außer für tap und fade, wenn Bewegung reduziert ist", () => {
    bewegungReduziert(true);
    for (const name of dauern) {
      expect(dauer(name), name).toBe(BLEIBT.includes(name) ? dauerMs[name] : 0);
    }
  });

  it("reduziert: dauer() liefert 0 außer für tap und fade, wenn Animationen in den Einstellungen aus sind", () => {
    bewegungReduziert(false);
    localStorage.setItem("/settings/animations", "off");
    for (const name of dauern) {
      expect(dauer(name), name).toBe(BLEIBT.includes(name) ? dauerMs[name] : 0);
    }
  });

  it("reduziert: ohne beide Bedingungen liefert dauer() die Werte aus tokens.json", () => {
    bewegungReduziert(false);
    for (const name of dauern) {
      expect(dauer(name), name).toBe(dauerMs[name]);
    }
  });

  it("reduziert: tokens.gen.css setzt alle Dauern außer tap und fade unter reduzierter Bewegung und data-bewegung=aus auf 0ms", () => {
    const css = readFileSync(CSS, "utf8");
    for (const name of dauern.filter((n) => !BLEIBT.includes(n))) {
      // Einmal im Media-Block, einmal im data-bewegung-Block.
      expect(css.split(`--dauer-${name}: 0ms;`).length - 1, name).toBe(2);
    }
    expect(css).not.toContain("--dauer-tap: 0ms;");
    expect(css).not.toContain("--dauer-fade: 0ms;");
  });
});

describe("touch", () => {
  const gruppe = (): Record<string, number> => {
    const { $comment: _, ...werte } = quelle().touch as Record<string, unknown>;
    return werte as Record<string, number>;
  };

  it("touch: touch.ts hat dieselben Schlüssel und Werte wie die Gruppe touch in tokens.json", () => {
    expect(touch).toEqual(gruppe());
  });

  it("touch: pin-hit und target-min sind mindestens 44 pt", () => {
    expect(touch["pin-hit"]).toBeGreaterThanOrEqual(44);
    expect(touch["target-min"]).toBeGreaterThanOrEqual(44);
  });
});

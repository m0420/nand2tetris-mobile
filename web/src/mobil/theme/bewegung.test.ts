import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// R3 und R4 (docs/design/theme.md): Nur transform und opacity bewegen sich,
// und jede Dauer bleibt unter der Grenze der Regel. Ausnahmen stehen unten
// mit Grund. Jede Ausnahme muss gebraucht werden, sonst fällt der Test.
const lies = (pfad: string) => readFileSync(resolve(pfad), "utf8");
const tokens = JSON.parse(lies("../docs/design/tokens.json")) as {
  motion: Record<string, number | string>;
  touch: Record<string, number>;
};
const dauern = tokens.motion as Record<string, number>;

const ERLAUBT = new Set([
  "transform",
  "opacity",
  "translate",
  "rotate",
  "scale",
  "none",
  "all",
]);
const GRENZE_MS = 500;

type Ausnahme = {
  datei: string;
  art: "Eigenschaft" | "Dauer";
  name: string;
  grund: string;
};
const AUSNAHMEN: Ausnahme[] = [
  {
    datei: "src/mobil/ui/schaltbild.module.css",
    art: "Eigenschaft",
    name: "stroke",
    grund: "Signalfluss: Farbe, mindestens 80 ms je Stufe (R3)",
  },
  {
    datei: "src/mobil/ui/schaltbild.module.css",
    art: "Eigenschaft",
    name: "stroke-width",
    grund: "Signalfluss: Farbe, mindestens 80 ms je Stufe (R3)",
  },
  {
    datei: "src/mobil/ui/schaltbild.module.css",
    art: "Eigenschaft",
    name: "fill",
    grund: "Signalfluss: Farbe, mindestens 80 ms je Stufe (R3)",
  },
  {
    datei: "src/mobil/ui/busleitung.module.css",
    art: "Dauer",
    name: "celebrate",
    grund: "Feier am Kapitelende, einmalig (R4)",
  },
  {
    datei: "src/mobil/ui/laden.module.css",
    art: "Dauer",
    name: "celebrate",
    grund: "Ladezeichen: Dauerbewegung ohne Helligkeitswechsel (R4)",
  },
  {
    datei: "src/shell/feedback.scss",
    art: "Eigenschaft",
    name: "background-color",
    grund: "diff-green: Vergleichstabelle der alten Werkzeuge (Legacy)",
  },
];

const dateien = (ordner: string, endung: string): string[] =>
  readdirSync(ordner).flatMap((name) => {
    const pfad = join(ordner, name);
    if (statSync(pfad).isDirectory()) return dateien(pfad, endung);
    return pfad.endsWith(endung) ? [pfad] : [];
  });

const ohneKommentare = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const teile = (text: string, trenner: string): string[] => {
  const teile: string[] = [];
  let tiefe = 0;
  let aktuell = "";
  for (const zeichen of text) {
    if (zeichen === "(") tiefe++;
    if (zeichen === ")") tiefe--;
    if (zeichen === trenner && tiefe === 0) {
      teile.push(aktuell.trim());
      aktuell = "";
    } else aktuell += zeichen;
  }
  if (aktuell.trim()) teile.push(aktuell.trim());
  return teile;
};

type Fund = { datei: string; art: "Eigenschaft" | "Dauer"; name: string };

/** Eigenschaften im Rumpf eines @keyframes. */
const keyframes = (text: string): Map<string, string[]> => {
  const karte = new Map<string, string[]>();
  for (const treffer of text.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let tiefe = 1;
    let i = (treffer.index ?? 0) + treffer[0].length;
    const start = i;
    while (i < text.length && tiefe > 0) {
      if (text[i] === "{") tiefe++;
      if (text[i] === "}") tiefe--;
      i++;
    }
    const rumpf = text.slice(start, i - 1);
    const eigenschaften = [...rumpf.matchAll(/([a-z-]+)\s*:/g)].map(
      (m) => m[1],
    );
    karte.set(treffer[1], eigenschaften);
  }
  return karte;
};

const dauerName = (wert: string): string | null =>
  wert.match(/var\(--dauer-([a-z-]+)\)/)?.[1] ?? null;

const pruefeText = (quelle: string, rel: string): Fund[] => {
  const text = ohneKommentare(quelle);
  const funde: Fund[] = [];
  const frames = keyframes(text);
  const melde = (art: Fund["art"], name: string) =>
    funde.push({ datei: rel, art, name });

  for (const m of text.matchAll(
    /(?:^|[;{\s])((?:transition|animation)(?:-[a-z]+)?)\s*:\s*([^;{}]+)/g,
  )) {
    const [, eigenschaft, wert] = m;
    if (eigenschaft === "transition-property") {
      for (const p of teile(wert, ","))
        if (!ERLAUBT.has(p)) melde("Eigenschaft", p);
    } else if (eigenschaft === "transition") {
      for (const eintrag of teile(wert, ",")) {
        const p = eintrag.split(/\s+/)[0];
        if (!ERLAUBT.has(p)) melde("Eigenschaft", p);
        const d = dauerName(eintrag);
        if (d && dauern[d] > GRENZE_MS) melde("Dauer", d);
      }
    } else if (eigenschaft === "animation") {
      for (const eintrag of teile(wert, ",")) {
        const d = dauerName(eintrag);
        if (d && dauern[d] > GRENZE_MS) melde("Dauer", d);
        for (const wort of eintrag.split(/\s+/)) {
          for (const p of frames.get(wort) ?? [])
            if (!ERLAUBT.has(p) && !["from", "to"].includes(p))
              melde("Eigenschaft", p);
        }
      }
    }
  }
  // transform-origin & Co. stehen nicht in Übergängen; ein Keyframe-Name
  // ohne Verwendung wird nicht geprüft.
  return funde;
};
const pruefe = (datei: string): Fund[] => pruefeText(lies(datei), datei);

// R7: Suspense-Ersatz aus rohem Text oder null.
const ROHER_ERSATZ =
  /fallback=(?:"|\{\s*null\s*\}|\{\s*<(?:div|p|span)>\s*[^<{\s])/;

const alle = [
  ...dateien("src/mobil", ".css"),
  ...dateien("src/shell", ".scss"),
];
const funde = alle.flatMap(pruefe);
const erlaubt = (f: Fund) =>
  AUSNAHMEN.some(
    (a) => a.datei === f.datei && a.art === f.art && a.name === f.name,
  );

describe("Bewegung (R3, R4)", () => {
  it("prüft Dateien", () => {
    expect(alle.length).toBeGreaterThan(20);
  });

  it("nur transform und opacity, Dauern bis zur Grenze, sonst Ausnahme", () => {
    const verboten = funde.filter((f) => !erlaubt(f));
    expect(verboten).toEqual([]);
  });

  it("jede Ausnahme wird gebraucht", () => {
    const ungebraucht = AUSNAHMEN.filter(
      (a) =>
        !funde.some(
          (f) => f.datei === a.datei && f.art === a.art && f.name === a.name,
        ),
    );
    expect(ungebraucht).toEqual([]);
  });

  it("die Token halten die Dauergrenzen von R4", () => {
    expect(dauern.tap).toBeLessThanOrEqual(250);
    expect(dauern.ui).toBeLessThanOrEqual(250);
    expect(dauern.fade).toBeLessThanOrEqual(150);
    expect(dauern.sheet).toBeLessThanOrEqual(350);
    expect(dauern.stamp).toBeLessThanOrEqual(GRENZE_MS);
    expect(dauern.celebrate).toBeLessThanOrEqual(900);
  });

  it("R7: kein Suspense-Ersatz aus rohem Text oder null", () => {
    const quellen = [
      ...dateien("src/mobil", ".tsx"),
      ...dateien("src/shell", ".tsx"),
      "src/App.tsx",
    ].filter((d) => !d.endsWith(".test.tsx"));
    const roh = quellen.filter((d) => ROHER_ERSATZ.test(lies(d)));
    expect(roh).toEqual([]);
  });

  it("Umkehrprobe: der Scanner meldet schlechte Eigenschaften, Dauern und Ersatz", () => {
    const schlecht = pruefeText(
      ".a { transition: height var(--dauer-tap); }\n.b { animation: lang var(--dauer-celebrate); }\n@keyframes lang { from { width: 0; } to { width: 1px; } }",
      "probe.css",
    );
    expect(schlecht).toContainEqual({
      datei: "probe.css",
      art: "Eigenschaft",
      name: "height",
    });
    expect(schlecht).toContainEqual({
      datei: "probe.css",
      art: "Dauer",
      name: "celebrate",
    });
    expect(schlecht).toContainEqual({
      datei: "probe.css",
      art: "Eigenschaft",
      name: "width",
    });
    expect(ROHER_ERSATZ.test("<Suspense fallback={null}>")).toBe(true);
    expect(ROHER_ERSATZ.test('<Suspense fallback="Lädt">')).toBe(true);
    expect(ROHER_ERSATZ.test("<Suspense fallback={<Papierschirm />}>")).toBe(
      false,
    );
  });

  it("theme.md nennt die Regeln R1 bis R7", () => {
    const md = lies("../docs/design/theme.md");
    for (let i = 1; i <= 7; i++)
      expect(md, `R${i}`).toMatch(new RegExp(`\\*\\*R${i}\\b`));
  });
});

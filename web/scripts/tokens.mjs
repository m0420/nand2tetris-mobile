// Erzeugt die Token-Dateien der mobilen Oberfläche aus docs/design/tokens.json.
// Aufruf: npm run tokens -w web. Beide Ausgaben sind eingecheckt. Der Drift-Test
// in src/mobil/theme/tokens.test.ts ruft erzeuge() auf und vergleicht.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const PFADE = {
  quelle: new URL("../../docs/design/tokens.json", import.meta.url),
  css: new URL("../src/mobil/theme/tokens.gen.css", import.meta.url),
  ts: new URL("../src/mobil/theme/tokens.gen.ts", import.meta.url),
};

// Schlüssel einer Typo-Stufe in tokens.json → Suffix von --schrift-<stufe>-<suffix>.
// Regel S3 erlaubt Schrift nur über var(--schrift-…), deshalb dieses Präfix.
const TYPO_SUFFIX = {
  font: "schrift",
  size: "groesse",
  line: "zeile",
  weight: "gewicht",
  "weight-strong": "gewicht-stark",
  tracking: "laufweite",
  case: "schreibung",
  numeric: "ziffern",
  min: "min",
  max: "max",
};
const TYPO_RAHMEN = ["size", "line", "min", "max"];

// Schlüssel der Gruppe motion, die keine Dauer sind: Kurven und Zähler.
const ZAEHLER = ["row-stagger-threshold"];
// Diese Dauern bleiben auch bei reduzierter Bewegung: die Rückmeldung auf einen
// Druck und die Überblendung, die dort jeden Wechsel ersetzt (theme.md R6).
const BLEIBT = ["tap", "fade"];
const istKurve = (k) => k.startsWith("ease-");
const istDauer = (k) => !istKurve(k) && !ZAEHLER.includes(k);

const ohneKommentar = (gruppe) =>
  Object.entries(gruppe).filter(([k]) => !k.startsWith("$"));
const schluessel = (gruppe) => ohneKommentar(gruppe).map(([k]) => k);

const fehler = (meldung) => {
  throw new Error(`tokens.json: ${meldung}`);
};

// Biome schreibt Schlüssel ohne Anführungszeichen, wo sie nicht nötig sind.
const eigenschaft = (k) => (/^[A-Za-z_]\w*$/.test(k) ? k : JSON.stringify(k));
const zahl = (n) => {
  if (typeof n !== "number") fehler(`Zahl erwartet, ${JSON.stringify(n)} gefunden`);
  return String(Number(n.toFixed(4)));
};
const pixel = (n) => `${zahl(n)}px`;
// Werte unter 1 sind Anteile der Bildschirmhöhe (sheet-medium).
const groesse = (n) => (n < 1 ? `${zahl(n * 100)}dvh` : pixel(n));

const deklaration = (name, wert) => `--${name}: ${wert};`;

const kastenAusZeilen = (selektor, zeilen, einzug = "  ") =>
  `${selektor} {\n${zeilen.map((z) => `${einzug}${z}`).join("\n")}\n}`;

const farben = (gruppe) =>
  ohneKommentar(gruppe).map(([k, v]) => deklaration(`farbe-${k}`, v));

const schatten = (gruppe) =>
  ohneKommentar(gruppe).map(([k, v]) => deklaration(`schatten-${k}`, v));

// Das Blatt des Grundsteins hat eigene Namen: --spick-<name>.
const spickFarben = (gruppe) =>
  ohneKommentar(gruppe).map(([k, v]) => deklaration(`spick-${k}`, v));

function typo(t) {
  const basis = t["dynamic-type"].base;
  const stufen = [
    ...ohneKommentar(t.type),
    ...ohneKommentar(t.spick.type).map(([k, spec]) => [`spick-${k}`, spec]),
  ];
  return stufen.flatMap(([stufe, spec]) =>
    ohneKommentar(spec).map(([k, v]) => {
      const suffix = TYPO_SUFFIX[k] ?? fehler(`type.${stufe}.${k} ist unbekannt`);
      let wert;
      if (k === "font") {
        if (!(v in t.font)) fehler(`type.${stufe}.font: Schrift ${v} fehlt`);
        wert = `var(--schrift-${v})`;
      } else if (TYPO_RAHMEN.includes(k)) {
        // Typo-Größen sind rem relativ zur Wurzelgröße (theme.md 9.1). Die
        // Zeilennummern wachsen nicht mit: Sie stehen neben der festen Codezeile.
        wert = stufe === "code-gutter" ? pixel(v) : `${zahl(v / basis)}rem`;
      } else if (k === "tracking") {
        wert = `${zahl(v)}em`;
      } else if (k === "case") {
        wert = v === "upper" ? "uppercase" : v;
      } else {
        wert = String(v);
      }
      return deklaration(`schrift-${stufe}-${suffix}`, wert);
    }),
  );
}

// Leisten wachsen höchstens auf das 1,35-Fache (theme.md, Große Schrift). Jede
// Leiste trägt data-leiste; Texte darin erben die gedeckelten Größen.
function leistenTypo(t) {
  const { base, "bar-max-scale": deckel } = t["dynamic-type"];
  return ohneKommentar(t.type)
    .filter(([stufe]) => !stufe.startsWith("code"))
    .flatMap(([stufe, spec]) =>
      [
        ["groesse", spec.size],
        ["zeile", spec.line],
      ].map(([suffix, v]) =>
        deklaration(
          `schrift-${stufe}-${suffix}`,
          `min(${zahl(v / base)}rem, ${pixel(v * deckel)})`,
        ),
      ),
    );
}

function css(t) {
  const kopf = [
    "/* Erzeugt aus docs/design/tokens.json durch npm run tokens -w web. Nicht von Hand ändern. */",
  ];
  const bloecke = [
    // data-theme hat den Wortschatz der App: "light" und "dark".
    kastenAusZeilen(':root,\n:root[data-theme="light"]', [
      ...farben(t.color.light),
      ...schatten(t.shadow.light),
      ...spickFarben(t.spick.color.light),
    ]),
    kastenAusZeilen(':root[data-theme="dark"]', [
      ...farben(t.color.dark),
      ...schatten(t.shadow.dark),
      ...spickFarben(t.spick.color.dark),
    ]),
    // Erhöhter Kontrast (prefers-contrast: more) überschreibt nur diese Farben.
    kastenAusZeilen(':root[data-kontrast="mehr"]', farben(t["color-more"].light)),
    kastenAusZeilen(
      ':root[data-theme="dark"][data-kontrast="mehr"]',
      farben(t["color-more"].dark),
    ),
    kastenAusZeilen(":root", [
      ...ohneKommentar(t.font).map(([k, v]) => deklaration(`schrift-${k}`, v)),
      ...typo(t),
      ...t.space.map((v, i) => deklaration(`abstand-${i + 1}`, pixel(v))),
      ...ohneKommentar(t.radius).map(([k, v]) => deklaration(`radius-${k}`, pixel(v))),
      ...ohneKommentar(t.stroke).map(([k, v]) => deklaration(`strich-${k}`, pixel(v))),
      ...ohneKommentar(t.spick.layout).map(([k, v]) => deklaration(`spick-${k}`, pixel(v))),
      ...ohneKommentar(t.size).map(([k, v]) => deklaration(`groesse-${k}`, groesse(v))),
      ...ohneKommentar(t.opacity).map(([k, v]) =>
        deklaration(`deckkraft-${k}`, zahl(v)),
      ),
      ...ohneKommentar(t.layer).map(([k, v]) => deklaration(`ebene-${k}`, zahl(v))),
      ...ohneKommentar(t.motion)
        .filter(([k]) => istKurve(k))
        .map(([k, v]) => deklaration(`kurve-${k}`, v)),
      ...ohneKommentar(t.motion)
        .filter(([k]) => istDauer(k))
        .map(([k, v]) => deklaration(`dauer-${k}`, `${zahl(v)}ms`)),
    ]),
    kastenAusZeilen("[data-leiste]", leistenTypo(t)),
  ];
  // Reduzierte Bewegung und ausgeschaltete Animationen: alle Dauern außer tap und fade.
  const nullDauern = ohneKommentar(t.motion)
    .filter(([k]) => istDauer(k) && !BLEIBT.includes(k))
    .map(([k]) => deklaration(`dauer-${k}`, "0ms"));
  bloecke.push(
    [
      "@media (prefers-reduced-motion: reduce) {",
      "  :root {",
      ...nullDauern.map((z) => `    ${z}`),
      "  }",
      "}",
    ].join("\n"),
    kastenAusZeilen(':root[data-bewegung="aus"]', nullDauern),
  );
  return `${[...kopf, ...bloecke].join("\n\n")}\n`;
}

// Union-Typ, so umbrochen, wie Biome ihn formatiert: einzeilig bis 80 Zeichen.
function union(name, glieder) {
  const q = glieder.map((g) => JSON.stringify(g));
  const einzeilig = `export type ${name} = ${q.join(" | ")};`;
  if (einzeilig.length <= 80) return einzeilig;
  return [
    `export type ${name} =`,
    ...q.map((g, i) => `  | ${g}${i === q.length - 1 ? ";" : ""}`),
  ].join("\n");
}

function objekt(name, typ, eintraege) {
  const kopf = `export const ${name}${typ ? `: ${typ}` : ""} = {`;
  return [kopf, ...eintraege.map(([k, v]) => `  ${eigenschaft(k)}: ${v},`), "};"].join("\n");
}

function ts(t) {
  const motion = ohneKommentar(t.motion);
  const dauern = motion.filter(([k]) => istDauer(k));
  const typen = [
    union("Farbe", schluessel(t.color.light)),
    union("Abstand", t.space.map((_, i) => String(i + 1))),
    union("Radius", schluessel(t.radius)),
    union("Schriftart", schluessel(t.font)),
    union("Typo", schluessel(t.type)),
    union("Strich", schluessel(t.stroke)),
    union("Schatten", schluessel(t.shadow.light)),
    union("Groesse", schluessel(t.size)),
    union("Deckkraft", schluessel(t.opacity)),
    union("Ebene", schluessel(t.layer)),
    union("Kurve", motion.filter(([k]) => istKurve(k)).map(([k]) => k)),
    union("Dauer", dauern.map(([k]) => k)),
    union("Beruehrung", schluessel(t.touch)),
  ];
  const werte = [
    objekt(
      "dauerMs",
      "Record<Dauer, number>",
      dauern.map(([k, v]) => [k, zahl(v)]),
    ),
    objekt(
      "anzahl",
      "",
      motion.filter(([k]) => ZAEHLER.includes(k)).map(([k, v]) => [k, zahl(v)]),
    ),
    objekt("beruehrung", "", ohneKommentar(t.touch).map(([k, v]) => [k, zahl(v)])),
    objekt(
      "dynamik",
      "",
      ohneKommentar(t["dynamic-type"]).map(([k, v]) => [k, zahl(v)]),
    ),
  ];
  const kopf =
    "// Erzeugt aus docs/design/tokens.json durch npm run tokens -w web. Nicht von Hand ändern.";
  return `${[kopf, typen.join("\n"), werte.join("\n\n")].join("\n\n")}\n`;
}

// Erzeugt die Ausgabe im Speicher. Gleiche Eingabe, gleiche Ausgabe.
export function erzeuge(quelle) {
  const t = quelle;
  const farbKeys = schluessel(t.color.light);
  const sortiert = (a) => [...a].sort().join(",");
  if (sortiert(farbKeys) !== sortiert(schluessel(t.color.dark))) {
    fehler("color.light und color.dark haben verschiedene Farben");
  }
  if (
    sortiert(schluessel(t.spick.color.light)) !==
    sortiert(schluessel(t.spick.color.dark))
  ) {
    fehler("spick.color.light und spick.color.dark haben verschiedene Farben");
  }
  for (const k of schluessel(t["color-more"].light)) {
    if (!farbKeys.includes(k)) fehler(`color-more: ${k} ist keine Farbe`);
  }
  return { css: css(t), ts: ts(t) };
}

// Aufruf per Kommandozeile: liest tokens.json und schreibt beide Dateien.
const istAufruf =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (istAufruf) {
  const { css: cssText, ts: tsText } = erzeuge(
    JSON.parse(readFileSync(PFADE.quelle, "utf8")),
  );
  writeFileSync(PFADE.css, cssText);
  writeFileSync(PFADE.ts, tsText);
}

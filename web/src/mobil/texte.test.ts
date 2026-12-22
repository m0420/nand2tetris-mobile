// Appweite Regel für Texte (DEVELOPMENT.md, „Code names and course terms“):
// In jedem Satz stehen Code-Namen in Backticks und Fachbegriffe in Sternen.
// Geprüft wird der Katalog, den Vitest beim Start aus allen Quellen zieht.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BADGES } from "@nand2tetris/components/stores/progress.badges.js";
import { describe, expect, it } from "vitest";
import { HdlLanguage } from "../languages/hdl";
import { ABZEICHEN_TEXTE } from "./ich/abzeichen_texte";
import { KAPITEL_MANIFESTE } from "./kapitel";
import { zerlege } from "./ui/markiert";

/** Die englischen Meldungen der App, ohne Katalog und Tests. */
function meldungen(): string[] {
  const po = readFileSync(resolve("src/locales/en/messages.po"), "utf8");
  return po.split("\n\n").flatMap((block) => {
    const orte = [...block.matchAll(/^#: (.+)$/gm)].flatMap((m) =>
      m[1].split(" "),
    );
    const app = orte.some(
      (ort) =>
        /^src\/(mobil|shell\/hdl_editor)/.test(ort) &&
        !/\/katalog\/|\.(test|zustaende)\./.test(ort),
    );
    const msgid = /^msgid ((?:".*"\n)+)/m.exec(`${block}\n`);
    if (!app || !msgid) return [];
    const zeilen = msgid[1].trimEnd().split("\n");
    return [zeilen.map((zeile) => JSON.parse(zeile) as string).join("")];
  });
}

/** Ein Satz; Knöpfe, Titel und Reiter enden ohne Satzzeichen. */
const istSatz = (text: string) => /[.!?](\s|$)/.test(text);

const unmarkiert = (text: string) =>
  zerlege(text)
    .filter(({ art }) => art === undefined)
    .map((stueck) => stueck.text)
    .join(" ");

// Chipnamen, die kein englisches Wort sind. „Not“, „And“ oder „Register“
// kann kein Test vom Wort unterscheiden.
const CHIPS = [
  ...new Set([
    ...HdlLanguage.chips,
    ...KAPITEL_MANIFESTE.flatMap((k) => k.gruppen.flatMap((g) => g.chips)),
  ]),
].filter((chip) => /\d|^[A-Z]{2}|^(Nand|Xor|Mux)$/.test(chip));

const CODE = new RegExp(
  `\\b(${[...CHIPS, "out(?! of\\b)", "sel", "outM", "writeM", "addressM", "zx", "nx", "zy", "ny", "zr", "ng"].join("|")})\\b`,
);
const BEGRIFF =
  /\b(chips?|pins?|bus(es)?|gates?|HDL|test scripts?|compare files?)\b/i;

describe("Texte der App", () => {
  const alle = meldungen();
  const saetze = alle.filter(istSatz);

  it("sieht die Meldungen", () => {
    expect(saetze.length).toBeGreaterThan(50);
  });

  it("setzt Code-Namen in Sätzen in Backticks", () => {
    expect(saetze.filter((t) => CODE.test(unmarkiert(t)))).toEqual([]);
  });

  it("setzt Fachbegriffe in Sätzen in Sterne", () => {
    expect(saetze.filter((t) => BEGRIFF.test(unmarkiert(t)))).toEqual([]);
  });

  it("lässt kein einzelnes Zeichen einer Marke stehen", () => {
    const rest = /`|\*\p{L}|\p{L}\*/u;
    expect(alle.filter((t) => rest.test(unmarkiert(t)))).toEqual([]);
  });
});

/** Der Quelltext ohne Kommentare. */
const ohneKommentare = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\/|(?<![:\\])\/\/.*$/gm, "");

/**
 * Was nach sichtbarem Text aussieht: ein Text mit Leerzeichen oder Zeichen
 * außerhalb von ASCII, oder ein Feld für einen Namen. Kennungen und Dateinamen
 * sind erlaubt.
 */
const festerText = (code: string) =>
  [
    ...ohneKommentare(code).matchAll(
      /\b(title|label|name|text|description)\s*:|(["'`])((?:(?!\2).)*)\2/g,
    ),
  ]
    .filter(([, feld, , text]) => feld || /[^!-~]/.test(text))
    .map(([fund]) => fund);

const ohneName = (ids: readonly string[], texte: object) =>
  ids.filter((id) => !(id in texte));

describe("Abzeichen", () => {
  const quelle = readFileSync(
    resolve("../components/src/stores/progress.badges.ts"),
    "utf8",
  );
  const ids = BADGES.map(({ id }) => id);

  it("haben in components/ keinen sichtbaren Text", () => {
    expect(festerText(quelle)).toEqual([]);
    for (const badge of BADGES) {
      expect(Object.keys(badge).sort()).toEqual(["earned", "id"]);
    }
  });

  it("haben in web/ je id genau einen Text", () => {
    expect(ohneName(ids, ABZEICHEN_TEXTE)).toEqual([]);
    expect(Object.keys(ABZEICHEN_TEXTE).sort()).toEqual([...ids].sort());
  });

  it("Umkehrprobe: ein Titel und eine id ohne Text fallen auf", () => {
    expect(
      festerText(`{ id: "x", title: "CPU" }, // "a b"\n"Erstes Grün"`),
    ).toEqual(["title:", '"Erstes Grün"']);
    expect(ohneName(["cpu", "neu"], ABZEICHEN_TEXTE)).toEqual(["neu"]);
  });
});

/**
 * Technische und geometrische Zeichen, Dingbats: als Symbol gebraucht, fehlen
 * sie leicht in der Schrift und stehen als „[?]“ da. Symbole kommen aus
 * `ui/symbol`. Pfeile in Signaturen und auf Tastenkappen sind Schrift.
 */
const ZEICHEN = /[\u2300-\u23FF\u25A0-\u27BF\u2B00-\u2BFF]/u;
// Die Löschtaste trägt ihr Zeichen wie eine echte Tastatur.
const KAPPEN = /"⌫"/g;

const zeichenIn = (code: string) =>
  ohneKommentare(code).replace(KAPPEN, "").match(new RegExp(ZEICHEN, "gu"));

describe("Schriftzeichen als Symbol", () => {
  const dateien = [
    ...readdirSync(resolve("src/mobil"), { recursive: true })
      .map((datei) => `src/mobil/${datei}`)
      .filter(
        (datei) =>
          /\.(tsx?|css)$/.test(datei) &&
          !/\/katalog\/|\.(test|typtest|zustaende)\./.test(datei),
      ),
    "src/shell/hdl_editor.ts",
    "src/shell/editor.scss",
  ];

  it("kommen in der App nicht vor", () => {
    expect(dateien.length).toBeGreaterThan(100);
    expect(
      dateien.filter((datei) => zeichenIn(readFileSync(datei, "utf8"))),
    ).toEqual([]);
  });

  it("Umkehrprobe: ein Pfeil oder Haken im Text fällt auf", () => {
    expect(zeichenIn('open ? "▾" : "▸" // ✓')).toEqual(["▾", "▸"]);
    expect(zeichenIn('t`✓ Test passed` + "⌫"')).toEqual(["✓"]);
  });
});

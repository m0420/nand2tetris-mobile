// Appweite Regel für Texte (DEVELOPMENT.md, „Code names and course terms“):
// In jedem Satz stehen Code-Namen in Backticks und Fachbegriffe in Sternen.
// Geprüft wird der Katalog, den Vitest beim Start aus allen Quellen zieht.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { HdlLanguage } from "../languages/hdl";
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

// werkbank.tsx ist gerade in Arbeit (H-Welle B); die beiden Zeilen entfallen,
// sobald ihre Meldungen Sterne tragen.
const SPAETER = ["There is no file for this chip.", "This chip has no test."];

describe("Texte der App", () => {
  const alle = meldungen();
  const saetze = alle.filter((t) => istSatz(t) && !SPAETER.includes(t));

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

import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SYMBOL_NAMEN } from "./ui/symbol";

// E8. Liest nur, ändert nichts. Pfade relativ zu web/, wie in locales.test.ts
// und theme/tokens.test.ts (Vitest läuft dort).
const APP_SYMBOL = resolve(
  "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
);
const LOGOS: [string, number][] = [
  [resolve("public/logo_192.png"), 192],
  [resolve("public/logo_512.png"), 512],
];
const SYMBOLE = resolve("src/mobil/assets/symbole");

// PNG-Kopf: Breite und Höhe in Bytes 16 bis 23, Farbtyp in Byte 25 (2 = RGB ohne Alpha).
function pngKopf(pfad: string) {
  const bytes = readFileSync(pfad);
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    breite: bytes.readUInt32BE(16),
    hoehe: bytes.readUInt32BE(20),
    farbtyp: bytes[25],
  };
}

function svgDateien(): string[] {
  return readdirSync(SYMBOLE).filter((f) => extname(f) === ".svg");
}

describe("App-Symbol und Logos", () => {
  it("App-Symbol ist 1024 × 1024 ohne Alphakanal", () => {
    const kopf = pngKopf(APP_SYMBOL);
    expect(kopf).toEqual({ breite: 1024, hoehe: 1024, farbtyp: 2 });
  });

  it.each(LOGOS)("%s hat Nenngröße", (pfad, groesse) => {
    const kopf = pngKopf(pfad);
    expect({ breite: kopf.breite, hoehe: kopf.hoehe }).toEqual({
      breite: groesse,
      hoehe: groesse,
    });
  });
});

describe("Symbole", () => {
  it("jede Datei in assets/symbole ist ein Name der Liste und umgekehrt", () => {
    const dateien = svgDateien()
      .map((f) => basename(f, ".svg"))
      .sort();
    expect(dateien).toEqual([...SYMBOL_NAMEN].sort());
  });

  it.each(svgDateien())(
    "%s hat viewBox und nur currentColor als Farbe",
    (datei) => {
      const svg = readFileSync(resolve(SYMBOLE, datei), "utf8");
      expect(svg).toMatch(/<svg[^>]*\sviewBox="[^"]+"/);
      // fill, stroke und Farbattribute: nur currentColor, dazu none (keine Farbe).
      const werte = [
        ...svg.matchAll(/(fill|stroke|color)\s*[:=]\s*"?([^";>]+)/g),
      ].map((m) => m[2].trim());
      for (const wert of werte) {
        expect(["none", "currentColor"]).toContain(wert);
      }
      // Keine Farbe in anderer Schreibweise (Hex, rgb, hsl, benannte Farben im style).
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    },
  );
});

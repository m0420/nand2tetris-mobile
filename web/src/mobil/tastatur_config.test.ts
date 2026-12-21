import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Wächter zur Tastatur (Welle D, N3): Die Seite behält ihre Größe, die Ebenen
// und die Tastaturzeile heben sich selbst um die gemeldete Höhe
// (ebenen/use_verdeckt.ts), und die iOS-Formularleiste (∧ ∨ ✓) kehrt nicht
// zurück. Der Teil, den nur das Gerät zeigt (Tastatur wirklich über der Zeile),
// ist im Simulator zu prüfen; dieser Test sichert Konfiguration und Aufrufe.
const web = resolve(".");
const lies = (pfad: string) => readFileSync(join(web, pfad), "utf8");

const resizeNone = (config: string) =>
  /Keyboard:\s*{\s*resize:\s*KeyboardResize\.None\s*}/.test(config);
/** Ruft Quelltext die Zubehörleiste je wieder ein? */
const blendetLeisteEin = (quelle: string) =>
  /setKeyboardAccessoryBarVisible\(\s*true\s*\)|setAccessoryBarVisible\(\s*{\s*isVisible:\s*true/.test(
    quelle,
  );

describe("Tastatur: Konfiguration", () => {
  it("Umkehrprobe: Body-Resize und eingeblendete Leiste fallen auf", () => {
    expect(resizeNone("Keyboard: { resize: KeyboardResize.Body }")).toBe(false);
    expect(blendetLeisteEin("void setKeyboardAccessoryBarVisible(true);")).toBe(
      true,
    );
    expect(
      blendetLeisteEin("void setKeyboardAccessoryBarVisible(false);"),
    ).toBe(false);
  });

  it("capacitor.config.ts verkleinert die Seite nicht", () => {
    expect(resizeNone(lies("capacitor.config.ts"))).toBe(true);
  });

  it("nichts blendet die Formularleiste wieder ein", () => {
    const quellen = readdirSync(join(web, "src"), {
      recursive: true,
      withFileTypes: true,
    })
      .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
      .filter((e) => !/\.test\.tsx?$/.test(e.name))
      .map((e) => join(e.parentPath, e.name));
    expect(
      quellen.filter((q) => blendetLeisteEin(readFileSync(q, "utf8"))),
    ).toEqual([]);
    expect(lies("src/platform.ts")).toMatch(/isVisible:\s*false/);
  });
});

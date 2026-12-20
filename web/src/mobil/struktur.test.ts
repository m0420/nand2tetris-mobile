// E2 (docs/architektur/qualitaet.md 4): der Aufbau der Schichten.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Pfade relativ zu web/, wo Vitest läuft.
const SRC = resolve("src");
const UI = resolve("src/mobil/ui");
const THEME = resolve("src/mobil/theme");

const dateien = (ordner: string) =>
  readdirSync(ordner, { recursive: true, encoding: "utf8" })
    .filter((name) => /\.(ts|tsx|css)$/.test(name))
    .map((name) => resolve(ordner, name));

const istTest = (pfad: string) => /\.(test|typtest)\.tsx?$/.test(pfad);

/** Jede Quelle eines `import`, `from`, `import()`, `@import` oder `composes`. */
function importe(pfad: string): string[] {
  const muster = /\b(?:from|import)\s*\(?\s*["']([^"']+)["']/g;
  return [...readFileSync(pfad, "utf8").matchAll(muster)].map((m) => m[1]);
}

/** Ziel eines relativen Imports, als Pfad ab src/. */
const ziel = (von: string, quelle: string) =>
  relative(SRC, resolve(dirname(von), quelle));

describe("struktur", () => {
  const bausteine = dateien(UI).filter(
    (pfad) =>
      pfad.endsWith(".tsx") &&
      !istTest(pfad) &&
      !pfad.endsWith(".zustaende.tsx"),
  );

  it("findet die Grundbausteine", () => {
    expect(bausteine.length).toBeGreaterThanOrEqual(15);
  });

  it.each(bausteine.map((pfad) => relative(UI, pfad)))(
    "%s hat .module.css und .zustaende.tsx",
    (name) => {
      const stamm = resolve(UI, name.replace(/\.tsx$/, ""));
      expect(existsSync(`${stamm}.module.css`), `${name}: .module.css`).toBe(
        true,
      );
      expect(
        existsSync(`${stamm}.zustaende.tsx`),
        `${name}: .zustaende.tsx`,
      ).toBe(true);
    },
  );

  // Abhängigkeiten zeigen nur nach unten (framework.md 3).
  it("ui/ importiert keine Seite und keinen Store", () => {
    const erlaubt =
      /^(mobil\/(ui|theme|zustand|ebenen|assets)\/|platform$|shell\/feedback$|languages\/hdl$)/;
    const verboten = /(^|\/)(stores|pages)(\/|$)|^react-router/;
    const funde = dateien(UI)
      .filter((pfad) => !istTest(pfad))
      .flatMap((pfad) =>
        importe(pfad)
          .filter((quelle) =>
            quelle.startsWith(".")
              ? !erlaubt.test(ziel(pfad, quelle))
              : verboten.test(quelle),
          )
          .map((quelle) => `${relative(UI, pfad)}: ${quelle}`),
      );
    expect(funde).toEqual([]);
  });

  it("theme/ importiert nichts aus mobil/", () => {
    const funde = dateien(THEME)
      .filter((pfad) => !istTest(pfad))
      .flatMap((pfad) =>
        importe(pfad)
          .filter((quelle) => quelle.startsWith("."))
          .filter((quelle) => {
            const pfadAbSrc = ziel(pfad, quelle);
            return (
              pfadAbSrc.startsWith("mobil/") &&
              !pfadAbSrc.startsWith("mobil/theme/")
            );
          })
          .map((quelle) => `${relative(THEME, pfad)}: ${quelle}`),
      );
    expect(funde).toEqual([]);
  });
});

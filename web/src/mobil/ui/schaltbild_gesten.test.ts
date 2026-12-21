import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Wächter zu N1 (Textauswahl und Gestenübergriff im Schaltplan): Halten und
// Ziehen auf der Fläche wählt unter iOS Text aus oder zeigt die Lupe. Dagegen
// helfen nur ein nativer, nicht passiver `touchstart` mit `preventDefault` und
// `user-select: none`; `touch-action: none` lässt die Fläche Schieben und Zoomen
// selbst entscheiden. Fällt eines davon weg, sieht es der Quelltext nicht.
const ordner = resolve("src/mobil/ui");
const lies = (name: string) => readFileSync(join(ordner, name), "utf8");

/** Nativer, nicht passiver touchstart mit preventDefault. */
const haeltGeste = (quelle: string) =>
  /addEventListener\(\s*"touchstart"\s*,\s*\w+\s*,\s*\{\s*passive:\s*false\s*\}\s*\)/.test(
    quelle,
  ) && /e\.preventDefault\(\)/.test(quelle);

/** Der Block einer Klasse enthält die Deklaration. */
const block = (css: string, klasse: string) => {
  const start = css.indexOf(`.${klasse} {`);
  return start < 0 ? "" : css.slice(start, css.indexOf("\n}", start));
};
const hat = (css: string, klasse: string, deklaration: RegExp) =>
  deklaration.test(block(css, klasse));

describe("Schaltbild: Gesten ohne Textauswahl", () => {
  it("Umkehrprobe: ein passiver oder fehlender Listener fällt auf", () => {
    expect(
      haeltGeste(
        'el.addEventListener("touchstart", halte, { passive: true }); e.preventDefault();',
      ),
    ).toBe(false);
    expect(haeltGeste('el.addEventListener("touchstart", halte);')).toBe(false);
    expect(hat(".flaeche { touch-action: auto; }", "flaeche", /none/)).toBe(
      false,
    );
  });

  it("die Fläche fängt `touchstart` nativ und nicht passiv ab", () => {
    expect(haeltGeste(lies("schaltbild.tsx"))).toBe(true);
  });

  it("Fläche und Schaltplan wählen keinen Text aus und zeigen keine Lupe", () => {
    const css = lies("schaltbild.module.css");
    for (const klasse of ["schaltplan", "flaeche"]) {
      expect(hat(css, klasse, /user-select:\s*none/), klasse).toBe(true);
      expect(hat(css, klasse, /-webkit-user-select:\s*none/), klasse).toBe(
        true,
      );
      expect(hat(css, klasse, /-webkit-touch-callout:\s*none/), klasse).toBe(
        true,
      );
    }
    expect(hat(css, "flaeche", /touch-action:\s*none/)).toBe(true);
  });
});

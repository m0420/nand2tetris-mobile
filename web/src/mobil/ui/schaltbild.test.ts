import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { dauer } from "../theme/bewegung";
import { type Dauer, dauerMs } from "../theme/tokens.gen";

// R3: Der Signalfluss färbt Drähte um. Jede Stufe blendet mindestens 80 ms
// über, auch bei reduzierter Bewegung; die Verzögerung je Stufe setzt die
// Komponente.
const css = readFileSync(resolve("src/mobil/ui/schaltbild.module.css"), "utf8");

describe("Schaltbild-Drähte", () => {
  it("blenden jeden Wechsel mindestens 80 ms über", () => {
    const regel = /\.draht,\s*\.abzweig,\s*\.ausgang\s*\{([^}]*)\}/.exec(css);
    expect(regel).not.toBeNull();
    const name = /transition-duration:\s*var\(--dauer-([a-z-]+)\)/.exec(
      regel?.[1] ?? "",
    )?.[1] as Dauer | undefined;
    expect(name).toBeDefined();
    expect(dauerMs[name as Dauer]).toBeGreaterThanOrEqual(80);
    // Reduzierte Bewegung setzt nur andere Dauern auf 0.
    expect(dauer(name as Dauer)).toBe(dauerMs[name as Dauer]);
  });
});

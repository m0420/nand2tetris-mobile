import { describe, expect, it } from "vitest";
import { PROJECT_UNITS } from "./units";

describe("PROJECT_UNITS", () => {
  it("führt die Projekte 1 bis 12 in Reihenfolge auf", () => {
    expect(PROJECT_UNITS.map((p) => p.project)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });

  it("ordnet Projekt n dem Kapitel n zu", () => {
    for (const { project, chapter } of PROJECT_UNITS) {
      expect(chapter).toBe(project);
    }
  });

  it("erfindet keine Titel und lässt die Einheiten leer", () => {
    for (const entry of PROJECT_UNITS) {
      expect(entry.title).toBeNull();
      expect(entry.units).toEqual([]);
    }
  });
});

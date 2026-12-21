import { describe, expect, it } from "vitest";
import { artVon, bausteinform } from "./bausteinform";

const FLAECHE = { breite: 72, hoehe: 104 };

describe("Bausteinform", () => {
  it("gibt jedem Gatter und jeder Weiche einen eigenen Umriss", () => {
    const namen = ["Not", "And", "Nand", "Or", "Xor", "Mux", "DMux", "DFF"];
    const formen = namen.map((n) => {
      const { umriss, linien } = bausteinform(n, FLAECHE);
      return `${umriss} ${linien}`;
    });
    expect(new Set(formen).size).toBe(namen.length);
  });

  it("zeichnet die 16-Bit-Fassung wie ihr Vorbild, nur doppelt", () => {
    for (const n of ["Not", "And", "Or", "Mux"]) {
      const [eins, viele] = [n, `${n}16`].map((x) => bausteinform(x, FLAECHE));
      expect(viele.umriss).toBe(eins.umriss);
      expect([eins.stapel, viele.stapel]).toEqual([undefined, true]);
    }
  });

  it("nimmt für eigene Chips den Kasten und lässt sich nicht täuschen", () => {
    for (const n of ["Notiz", "Oracle", "MyAnd", "CPU"]) {
      expect(artVon(n)).toBe("kasten");
    }
  });
});

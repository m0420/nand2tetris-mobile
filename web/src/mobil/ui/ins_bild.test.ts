import { describe, expect, it, vi } from "vitest";
import { rueckeInsBild } from "./ins_bild";

const rechteck = (top: number, bottom: number) => ({ top, bottom }) as DOMRect;

function aufbau(zeile: [number, number]) {
  const blatt = document.createElement("div");
  const feld = document.createElement("div");
  feld.dataset.rollfeld = "";
  const element = document.createElement("div");
  feld.append(element);
  blatt.append(feld);
  feld.getBoundingClientRect = () => rechteck(100, 200);
  element.getBoundingClientRect = () => rechteck(...zeile);
  return { blatt, feld, element };
}

describe("rueckeInsBild", () => {
  it("rollt das Rollfeld nach unten, wenn die Zeile darunter liegt", () => {
    const { feld, element } = aufbau([180, 230]);
    rueckeInsBild(element);
    expect(feld.scrollTop).toBe(30);
  });

  it("rollt das Rollfeld nach oben, wenn die Zeile darüber liegt", () => {
    const { feld, element } = aufbau([70, 120]);
    feld.scrollTop = 50;
    rueckeInsBild(element);
    expect(feld.scrollTop).toBe(20);
  });

  it("lässt alles, wenn die Zeile im Ausschnitt liegt", () => {
    const { feld, element } = aufbau([120, 150]);
    rueckeInsBild(element);
    expect(feld.scrollTop).toBe(0);
  });

  it("rollt nie einen Vorfahren des Rollfelds, etwa das Blatt", () => {
    const { blatt, element } = aufbau([180, 400]);
    blatt.scrollTop = 0;
    rueckeInsBild(element);
    expect(blatt.scrollTop).toBe(0);
  });

  // Blatt bis 160, das Feld ragt darunter (100 bis 200).
  function imBlatt(zeile: [number, number], unten = 160) {
    const teile = aufbau(zeile);
    const roller = document.createElement("div");
    roller.dataset.roller = "";
    roller.getBoundingClientRect = () => rechteck(0, unten);
    teile.blatt.dataset.flaeche = "";
    roller.append(teile.blatt);
    return teile;
  }

  it("rückt die Zeile über den Rand des Blatts, nicht nur in das Feld", () => {
    const { feld, element } = imBlatt([170, 190]);
    rueckeInsBild(element);
    expect(feld.scrollTop).toBe(30);
  });

  it("rechnet mit der Ruhelage, solange das Blatt noch steigt", () => {
    // Um 50 versetzt: Feld und Zeile stehen jetzt 50 tiefer als später.
    const { blatt, feld, element } = imBlatt([170, 190], 110);
    vi.stubGlobal(
      "DOMMatrixReadOnly",
      class {
        m42 = 50;
      },
    );
    blatt.style.transform = "translateY(50px)";
    document.body.append(blatt.parentElement as HTMLElement);
    rueckeInsBild(element);
    expect(feld.scrollTop).toBe(30);
    blatt.parentElement?.remove();
    vi.unstubAllGlobals();
  });

  it("nimmt das Feld, wenn vom Blatt darin keine Zeile zu sehen ist", () => {
    const { feld, element } = imBlatt([180, 230], 90);
    rueckeInsBild(element);
    expect(feld.scrollTop).toBe(30);
  });

  it("tut nichts ohne Rollfeld", () => {
    const element = document.createElement("div");
    expect(() => rueckeInsBild(element)).not.toThrow();
    expect(() => rueckeInsBild(undefined)).not.toThrow();
  });
});

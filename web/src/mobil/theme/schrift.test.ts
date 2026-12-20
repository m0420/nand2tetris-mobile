import { afterEach, describe, expect, it, vi } from "vitest";
import { pruefeSchrift, starteSchrift } from "./schrift";

const wurzel = document.documentElement;

afterEach(() => {
  wurzel.removeAttribute("style");
  delete wurzel.dataset.schrift;
  vi.unstubAllGlobals();
});

describe("schrift", () => {
  it.each([
    [17, undefined],
    [23, undefined],
    [23.5, "ax"],
    [53, "ax"],
  ])("Wurzelgröße %d px ergibt data-schrift=%s", (px, erwartet) => {
    wurzel.style.fontSize = `${px}px`;
    pruefeSchrift();
    expect(wurzel.dataset.schrift).toBe(erwartet);
  });

  it("nimmt data-schrift wieder weg, wenn die Schrift kleiner wird", () => {
    wurzel.style.fontSize = "53px";
    pruefeSchrift();
    wurzel.style.fontSize = "17px";
    pruefeSchrift();
    expect(wurzel.dataset.schrift).toBeUndefined();
  });

  it("setzt im Web 17 px an der Wurzel", () => {
    starteSchrift(false)();
    expect(wurzel.style.fontSize).toBe("17px");
  });

  it("folgt einer Änderung im Betrieb und räumt sein Messelement weg", () => {
    let melde: () => void = () => undefined;
    const getrennt = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(rueckruf: () => void) {
          melde = rueckruf;
        }
        observe = vi.fn();
        disconnect = getrennt;
      },
    );
    const vorher = document.body.childElementCount;
    const beende = starteSchrift(false);

    wurzel.style.fontSize = "40px";
    melde();
    expect(wurzel.dataset.schrift).toBe("ax");

    beende();
    expect(getrennt).toHaveBeenCalled();
    expect(document.body.childElementCount).toBe(vorher);
  });
});

// Wächter zu S24: Die Regel sieht nur Zustand, der im Handler selbst steht.
// Ruft der Handler eine Funktion, die `setX` oder `dispatch` aufruft, bleibt
// das für den Quelltext unsichtbar. Dieser Test zählt darum, wie oft React bei
// 60 `pointermove` rendert, und hat seine Umkehrprobe in beiden Richtungen.
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { Profiler, useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Blatt, DauerBlatt } from "./ebenen/blatt";
import { EbenenWurzel } from "./ebenen/ebenen_wurzel";
import { BildschirmStapel, type Schicht } from "./ui/bildschirm_stapel";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Zahl der Commits, die 60 Zeigerbewegungen auf `knoten` auslösen. */
function zaehleCommits(knoten: React.ReactElement, ziel = "zug") {
  let commits = 0;
  const { getByTestId } = render(
    <Profiler id="zug" onRender={() => commits++}>
      {knoten}
    </Profiler>,
  );
  const vorher = commits;
  for (let i = 1; i <= 60; i++) {
    fireEvent.pointerMove(getByTestId(ziel), { clientX: i * 2, clientY: i });
  }
  return commits - vorher;
}

/** Schlecht: der Handler ruft eine Hilfsfunktion, die den Zustand setzt. */
function Schlecht() {
  const [, setX] = useState(0);
  const rechne = (x: number) => setX(x);
  return <div data-testid="zug" onPointerMove={(e) => rechne(e.clientX)} />;
}

/** Gut: der Zug geht in einen Ref und ins DOM, React rendert nicht. */
function Gut() {
  const feld = useRef<HTMLDivElement>(null);
  const rechne = (x: number) => {
    if (feld.current) feld.current.style.transform = `translateX(${x}px)`;
  };
  return (
    <div
      data-testid="zug"
      ref={feld}
      onPointerMove={(e) => rechne(e.clientX)}
    />
  );
}

describe("Zug ohne React-Render", () => {
  it("Umkehrprobe: ein Setter in einer aufgerufenen Funktion rendert je Schritt", () => {
    expect(zaehleCommits(<Schlecht />)).toBeGreaterThanOrEqual(60);
  });

  it("ein Zug über Ref und DOM rendert nicht", () => {
    expect(zaehleCommits(<Gut />)).toBe(0);
  });

  it("Ziehen am Blatt rendert nichts", () => {
    // jsdom legt nichts aus: Roller 500, Fläche 300, Ruhelage also 300.
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    let commits = 0;
    render(
      <I18nProvider i18n={i18n}>
        <EbenenWurzel>
          <Profiler id="blatt" onRender={() => commits++}>
            <Blatt id="viel" titel="Much" offen onSchliessen={vi.fn()}>
              text
            </Blatt>
          </Profiler>
        </EbenenWurzel>
      </I18nProvider>,
    );
    const roller = document.querySelector("[data-roller]") as HTMLElement;
    const kante = document.querySelector("[data-kante]") as HTMLElement;
    const vorher = commits;
    fireEvent.touchStart(roller);
    for (let i = 1; i <= 60; i++) {
      roller.scrollTop = 300 - i;
      fireEvent.scroll(roller);
    }
    // Ohne `pointerdown` hört die Geste nicht zu.
    const finger = { pointerId: 1, isPrimary: true, clientY: 0 };
    fireEvent.pointerDown(kante, { ...finger, clientX: 0 });
    for (let i = 1; i <= 60; i++) {
      fireEvent.pointerMove(kante, { ...finger, clientX: i });
    }
    expect(vorher).toBeGreaterThan(0);
    expect(commits - vorher).toBe(0);
  });

  it("Zurück-Wischen zwischen Bildschirmen rendert nichts", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    const onZurueck = vi.fn();
    const schicht = (schluessel: string): Schicht => ({
      schluessel,
      mitLeiste: true,
      inhalt: () => schluessel,
    });
    let commits = 0;
    render(
      <Profiler id="stapel" onRender={() => commits++}>
        <BildschirmStapel
          stapel={{ bauen: [schicht("unten"), schicht("oben")] }}
          aktiv="bauen"
          leiste={null}
          onZurueck={onZurueck}
        />
      </Profiler>,
    );
    const bildschirm = (name: string) =>
      document.querySelector(`[data-schicht="${name}"]`) as HTMLElement;
    const kante = document.querySelector("[data-langdruck]") as HTMLElement;
    const vorher = commits;
    // Ohne `pointerdown` hört die Geste nicht zu.
    const finger = { pointerId: 1, isPrimary: true, clientY: 0 };
    fireEvent.pointerDown(kante, { ...finger, clientX: 0 });
    for (let i = 1; i <= 60; i++) {
      fireEvent.pointerMove(kante, { ...finger, clientX: i * 2 });
    }
    expect(bildschirm("oben").style.transform).toBe("translateX(120px)");
    expect(bildschirm("unten").style.transform).toBe("translateX(-84px)");
    expect(bildschirm("unten").dataset.gezogen).toBe("");
    // Unter 35 % der Breite und ohne Schwung: abgebrochen.
    fireEvent.pointerCancel(kante);
    expect(commits - vorher).toBe(0);
    expect(onZurueck).not.toHaveBeenCalled();
    expect(bildschirm("oben").style.transform).toBe("");
    expect(bildschirm("unten").style.transform).toBe("");
    expect(bildschirm("unten").dataset.gezogen).toBeUndefined();
  });

  it("Ziehen am dauerhaften Blatt rendert nichts, erst die neue Stufe", () => {
    vi.useFakeTimers();
    // Stufen bei 0, 200 und 400; jsdom legt nichts aus.
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(200);
    let commits = 0;
    render(
      <I18nProvider i18n={i18n}>
        <EbenenWurzel>
          <Profiler id="blatt" onRender={() => commits++}>
            <DauerBlatt id="werkbank" titel="Test">
              text
            </DauerBlatt>
          </Profiler>
        </EbenenWurzel>
      </I18nProvider>,
    );
    const roller = document.querySelector("[data-roller]") as HTMLElement;
    const blatt = screen.getByRole("region", { name: "Test" });
    const titel = screen.getByRole("heading", { name: "Test" });
    const vorher = commits;
    expect(vorher).toBeGreaterThan(0);
    // Wie iOS: Zeiger und Berührung zugleich, am Kopf, dann rollt WebKit.
    const finger = { pointerId: 1, isPrimary: true, clientX: 0 };
    fireEvent.pointerDown(titel, { ...finger, clientY: 500 });
    fireEvent.touchStart(titel, { touches: [{}] });
    for (let i = 1; i <= 60; i++) {
      fireEvent.pointerMove(titel, { ...finger, clientY: 500 - i * 3 });
      roller.scrollTop = i * 3;
      fireEvent.scroll(roller);
    }
    expect(commits - vorher).toBe(0);
    // Umkehrprobe: Losgelassen rastet es ein, das sieht der Zähler.
    fireEvent.touchEnd(titel, { touches: [] });
    roller.scrollTop = 200;
    fireEvent.scroll(roller);
    act(() => vi.runAllTimers());
    expect(blatt).toHaveAttribute("data-stufe", "mittel");
    expect(commits - vorher).toBeGreaterThan(0);
    vi.useRealTimers();
  });
});

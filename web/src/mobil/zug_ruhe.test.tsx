// Wächter zu S24: Die Regel sieht nur Zustand, der im Handler selbst steht.
// Ruft der Handler eine Funktion, die `setX` oder `dispatch` aufruft, bleibt
// das für den Quelltext unsichtbar. Dieser Test zählt darum, wie oft React bei
// 60 `pointermove` rendert, und hat seine Umkehrprobe in beiden Richtungen.
import { cleanup, fireEvent, render } from "@testing-library/react";
import { Profiler, useRef, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);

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
});

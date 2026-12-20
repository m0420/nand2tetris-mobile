import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Tastaturzeile } from "./tastaturzeile";

describe("Tastaturzeile", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sitzt am unteren Rand des sichtbaren Ausschnitts", () => {
    const sicht = Object.assign(new EventTarget(), {
      height: window.innerHeight,
      offsetTop: 0,
    });
    vi.stubGlobal("visualViewport", sicht);
    render(<Tastaturzeile label="Zeichen">x</Tastaturzeile>);
    const zeile = screen.getByRole("toolbar", { name: "Zeichen" });
    expect(zeile.style.getPropertyValue("--tastatur-unten")).toBe("0px");

    act(() => {
      sicht.height = window.innerHeight - 300;
      sicht.dispatchEvent(new Event("resize"));
    });

    expect(zeile.style.getPropertyValue("--tastatur-unten")).toBe("300px");
  });

  it("lässt dem Feld beim Drücken den Fokus", () => {
    render(<Tastaturzeile label="Zeichen">x</Tastaturzeile>);

    const durchgelassen = fireEvent.mouseDown(screen.getByRole("toolbar"));

    expect(durchgelassen).toBe(false);
  });
});

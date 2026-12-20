import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Laden } from "./laden";

const warte = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const zeichen = () => screen.queryByRole("status");
const inhalt = () => screen.queryByText("fertig");

const bei = (aktiv: boolean) => <Laden aktiv={aktiv}>fertig</Laden>;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Laden", () => {
  it("zeigt vor 300 ms nichts und danach das Zeichen", () => {
    render(bei(true));
    warte(299);
    expect(zeichen()).toBeNull();
    expect(inhalt()).toBeNull();
    warte(1);
    expect(zeichen()).not.toBeNull();
  });

  it("zeigt kein Zeichen, wenn das Laden vor 300 ms endet", () => {
    const { rerender } = render(bei(true));
    warte(299);
    rerender(bei(false));
    expect(zeichen()).toBeNull();
    expect(inhalt()).not.toBeNull();
    warte(1000);
    expect(zeichen()).toBeNull();
  });

  it("lässt das Zeichen mindestens 500 ms stehen", () => {
    const { rerender } = render(bei(true));
    warte(300);
    rerender(bei(false));
    warte(499);
    expect(zeichen()).not.toBeNull();
    expect(inhalt()).toBeNull();
    warte(1);
    expect(zeichen()).toBeNull();
    expect(inhalt()).not.toBeNull();
  });

  it("nimmt das Zeichen sofort weg, wenn es schon länger als 500 ms stand", () => {
    const { rerender } = render(bei(true));
    warte(300);
    warte(2000);
    rerender(bei(false));
    warte(0);
    expect(zeichen()).toBeNull();
  });

  it("behält das Zeichen, wenn während der Restzeit wieder geladen wird", () => {
    const { rerender } = render(bei(true));
    warte(300);
    rerender(bei(false));
    warte(200);
    rerender(bei(true));
    warte(1000);
    expect(zeichen()).not.toBeNull();
  });
});

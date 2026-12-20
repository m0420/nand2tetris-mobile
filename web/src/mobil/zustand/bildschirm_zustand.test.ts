import { act, renderHook } from "@testing-library/react";
import { useBildschirmZustand } from "./bildschirm_zustand";

const PFAD = "/mobil/bildschirm/werkbank/Not";

const mounte = (schluessel = "werkbank/Not", anfang = 0) =>
  renderHook(
    (props: { schluessel: string }) =>
      useBildschirmZustand(props.schluessel, anfang),
    { initialProps: { schluessel } },
  );

describe("useBildschirmZustand", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("beginnt mit dem Anfangswert und speichert ihn nicht", () => {
    const { result } = mounte("werkbank/Not", 7);

    expect(result.current[0]).toBe(7);
    expect(localStorage.getItem(PFAD)).toBeNull();
  });

  it("liest beim Mounten", () => {
    localStorage.setItem(PFAD, "42");

    expect(mounte().result.current[0]).toBe(42);
  });

  it("speichert unter dem Schlüssel, noch vor dem Rendern", () => {
    const { result } = mounte();

    act(() => {
      result.current[1](3);
      expect(localStorage.getItem(PFAD)).toBe("3");
    });

    expect(result.current[0]).toBe(3);
  });

  it("rechnet Funktionen nacheinander auf dem neuesten Wert", () => {
    const { result } = mounte();

    act(() => {
      result.current[1]((n) => n + 1);
      result.current[1]((n) => n + 1);
    });

    expect(result.current[0]).toBe(2);
    expect(localStorage.getItem(PFAD)).toBe("2");
  });

  it("behält den Wert, wenn der Bildschirm im selben Schritt verschwindet", () => {
    const { result, unmount } = mounte();

    act(() => {
      result.current[1](5);
      unmount();
    });

    expect(mounte().result.current[0]).toBe(5);
  });

  it("liest nach einem Schlüsselwechsel neu; ein alter Setzer bleibt beim alten", () => {
    localStorage.setItem("/mobil/bildschirm/werkbank/And", "9");
    const { result, rerender } = mounte();
    const alterSetzer = result.current[1];

    rerender({ schluessel: "werkbank/And" });
    expect(result.current[0]).toBe(9);

    act(() => alterSetzer(1));
    expect(result.current[0]).toBe(9);
    expect(localStorage.getItem(PFAD)).toBe("1");
    expect(localStorage.getItem("/mobil/bildschirm/werkbank/And")).toBe("9");
  });

  it("nimmt bei unlesbarem Inhalt den Anfangswert", () => {
    localStorage.setItem(PFAD, "{kaputt");

    expect(mounte("werkbank/Not", 7).result.current[0]).toBe(7);
  });

  it("zeigt den Wert auch bei vollem Speicher", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("voll", "QuotaExceededError");
    });
    const { result } = mounte();

    act(() => result.current[1](4));

    expect(result.current[0]).toBe(4);
  });
});

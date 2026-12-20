import { fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import type { GestenAusgang } from "./geste";
import { KLICK_FENSTER, useGeste } from "./use_geste";

function Flaeche({
  erkannt,
  klick,
}: {
  erkannt: (ausgang: GestenAusgang) => void;
  klick: () => void;
}) {
  const geste = useGeste(() => true, erkannt);
  return (
    <>
      <div {...geste} onClick={klick}>
        <span>Fläche</span>
      </div>
      <div onClick={klick}>Daneben</div>
    </>
  );
}

const zeige = (erkannt = vi.fn()) => {
  const klick = vi.fn();
  const { unmount } = render(
    <StrictMode>
      <Flaeche erkannt={erkannt} klick={klick} />
    </StrictMode>,
  );
  const flaeche = screen.getByText("Fläche");
  const finger = { isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 };
  return {
    erkannt,
    klick,
    unmount,
    flaeche,
    klicke: () => fireEvent.click(flaeche),
    druecke: () => fireEvent.pointerDown(flaeche, finger),
    hebe: () => fireEvent.pointerUp(flaeche, finger),
    brich: () => fireEvent.pointerCancel(flaeche, finger),
    ziehe: (dy: number) =>
      fireEvent.pointerMove(flaeche, { ...finger, clientY: 100 + dy }),
  };
};

describe("useGeste: Zeitgeber des langen Drucks", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("meldet Stillhalten nach 500 ms ohne Folgeereignis", () => {
    const { erkannt, druecke, hebe } = zeige();
    druecke();
    vi.advanceTimersByTime(499);
    expect(erkannt).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(erkannt).toHaveBeenCalledExactlyOnceWith(
      { art: "langerDruck" },
      expect.anything(),
    );
    // Das Heben danach ist kein Tipp mehr.
    hebe();
    expect(erkannt).toHaveBeenCalledOnce();
    // Übrig ist nur das Zeitfenster der Klick-Sperre.
    vi.advanceTimersByTime(KLICK_FENSTER);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["up", "hebe"],
    ["cancel", "brich"],
  ] as const)("lässt nach %s keinen Zeitgeber offen", (_, ende) => {
    const geste = zeige();
    geste.druecke();
    expect(vi.getTimerCount()).toBe(1);
    geste[ende]();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("lässt beim Unmount keinen Zeitgeber offen", () => {
    const { erkannt, druecke, unmount } = zeige();
    druecke();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(erkannt).not.toHaveBeenCalled();
  });

  it("löscht ihn erst, wenn der Weg zum Ziehen reicht", () => {
    const { druecke, ziehe } = zeige();
    druecke();
    ziehe(9);
    expect(vi.getTimerCount()).toBe(1);
    ziehe(10);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("zählt nach einem Druck ohne Ende den nächsten neu", () => {
    const { erkannt, druecke, hebe } = zeige();
    druecke();
    vi.advanceTimersByTime(500);
    druecke();
    hebe();
    expect(erkannt).toHaveBeenLastCalledWith(
      { art: "tippen" },
      expect.anything(),
    );
  });
});

describe("useGeste: kein Klick nach langem Druck", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const langerDruck = (geste: ReturnType<typeof zeige>, dauer = 500) => {
    geste.druecke();
    vi.advanceTimersByTime(dauer);
    geste.hebe();
  };

  it("schluckt genau den einen Klick nach dem Loslassen", () => {
    const geste = zeige();
    langerDruck(geste);
    expect(geste.klicke()).toBe(false);
    expect(geste.klick).not.toHaveBeenCalled();
    geste.klicke();
    expect(geste.klick).toHaveBeenCalledOnce();
  });

  it("zählt das Zeitfenster ab dem Loslassen, nicht ab dem Erkennen", () => {
    const geste = zeige();
    langerDruck(geste, 5000);
    geste.klicke();
    expect(geste.klick).not.toHaveBeenCalled();
  });

  it("schluckt ihn auch, wenn erst das Loslassen den Druck erkennt", () => {
    const geste = zeige();
    geste.druecke();
    // Die Uhr läuft weiter, ohne dass der Zeitgeber schon gefeuert hat.
    vi.setSystemTime(Date.now() + 600);
    geste.hebe();
    expect(geste.erkannt).toHaveBeenCalledExactlyOnceWith(
      { art: "langerDruck" },
      expect.anything(),
    );
    geste.klicke();
    expect(geste.klick).not.toHaveBeenCalled();
  });

  it("lässt den Klick nach kurzem Tippen durch", () => {
    const geste = zeige();
    geste.druecke();
    geste.hebe();
    geste.klicke();
    expect(geste.klick).toHaveBeenCalledOnce();
  });

  it("lässt nach dem Zeitfenster einen echten Klick durch", () => {
    const geste = zeige();
    langerDruck(geste);
    vi.advanceTimersByTime(KLICK_FENSTER);
    geste.klicke();
    expect(geste.klick).toHaveBeenCalledOnce();
  });

  it("lässt das nächste Tippen auch innerhalb des Zeitfensters durch", () => {
    const geste = zeige();
    langerDruck(geste);
    geste.druecke();
    geste.hebe();
    geste.klicke();
    expect(geste.klick).toHaveBeenCalledOnce();
  });

  it("lässt Klicks auf andere Elemente durch", () => {
    const geste = zeige();
    langerDruck(geste);
    fireEvent.click(screen.getByText("Daneben"));
    expect(geste.klick).toHaveBeenCalledOnce();
  });

  it("lässt nach dem Unmount keinen Listener am Fenster", () => {
    const geste = zeige();
    const anmelden = vi.spyOn(window, "addEventListener");
    geste.druecke();
    vi.advanceTimersByTime(500);
    const signale = anmelden.mock.calls.map(
      ([, , wie]) => (wie as AddEventListenerOptions).signal,
    );
    expect(signale.map((s) => s?.aborted)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    geste.unmount();
    expect(signale.every((s) => s?.aborted)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("verhindert das Kontextmenü und markiert das Element", () => {
    const { flaeche } = zeige();
    expect(flaeche.parentElement?.hasAttribute("data-langdruck")).toBe(true);
    expect(fireEvent.contextMenu(flaeche)).toBe(false);
    expect(fireEvent.contextMenu(screen.getByText("Daneben"))).toBe(true);
  });
});

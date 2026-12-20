import { fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import type { GestenAusgang } from "./geste";
import { useGeste } from "./use_geste";

function Flaeche({ erkannt }: { erkannt: (ausgang: GestenAusgang) => void }) {
  const geste = useGeste(() => true, erkannt);
  return <div {...geste}>Fläche</div>;
}

const zeige = (erkannt = vi.fn()) => {
  const { unmount } = render(
    <StrictMode>
      <Flaeche erkannt={erkannt} />
    </StrictMode>,
  );
  const flaeche = screen.getByText("Fläche");
  const finger = { isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 };
  return {
    erkannt,
    unmount,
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

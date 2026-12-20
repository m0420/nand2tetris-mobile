import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Blatt, DauerBlatt } from "./blatt";
import { EbenenWurzel } from "./ebenen_wurzel";
import { Modal } from "./modal";
import { ebenen } from "./speicher";
import { ToastEbene } from "./toast_ebene";

const zeige = (inhalt: ReactNode) =>
  render(
    <StrictMode>
      <I18nProvider i18n={i18n}>
        <EbenenWurzel>
          <header>
            <div data-leiste>Leiste</div>
          </header>
          {inhalt}
        </EbenenWurzel>
      </I18nProvider>
    </StrictMode>,
  );

function Seite({
  darueber = false,
  ohneAusloeser = false,
}: {
  darueber?: boolean;
  ohneAusloeser?: boolean;
}) {
  const [offen, setOffen] = useState<string[]>([]);
  const auf = (id: string) => setOffen((o) => [...o, id]);
  const zu = (id: string) => () => setOffen((o) => o.filter((x) => x !== id));
  return (
    <>
      {!(ohneAusloeser && offen.length > 0) && (
        <button type="button" onClick={() => auf("teile")}>
          Parts
        </button>
      )}
      <Blatt
        id="teile"
        titel="Choose part"
        offen={offen.includes("teile")}
        onSchliessen={zu("teile")}
        erlaubtDarueber={darueber}
      >
        <button type="button" onClick={() => auf("frage")}>
          Ask
        </button>
      </Blatt>
      <Modal
        id="frage"
        titel="Sure?"
        offen={offen.includes("frage")}
        onSchliessen={zu("frage")}
        schliessKnopf="abbrechen"
      >
        <input data-autofokus aria-label="Name" />
      </Modal>
    </>
  );
}

// Wie im Browser: der Klick löst aus, ohne dass der Knopf den Fokus bekommt.
const klick = (name: string) =>
  act(() => screen.getByRole("button", { name }).click());

const gesperrt = () => document.querySelectorAll("[inert]");
const ebenenOffen = () => document.querySelectorAll("[data-ebene]");
const ausloeserKnopf = () => screen.getByText("Parts");

afterEach(() => {
  act(() => ebenen.sende({ art: "alleSchliessen" }));
});

describe("Fokus", () => {
  it("geht beim Öffnen auf den Titel und sperrt den Hintergrund", () => {
    zeige(<Seite />);
    klick("Parts");
    expect(screen.getByRole("dialog", { name: "Choose part" })).toHaveAttribute(
      "aria-modal",
      "true",
    );
    expect(screen.getByText("Choose part")).toHaveFocus();
    expect(ausloeserKnopf().closest("[inert]")).not.toBeNull();
    expect(screen.getByRole("dialog").closest("[inert]")).toBeNull();
  });

  const wege = {
    "den Knopf": () => klick("Done"),
    "die Abdeckung": () => {
      const abdeckung = document.querySelector("[data-abdeckung]");
      act(() => (abdeckung as HTMLElement).click());
    },
    "Wischen nach unten": () => wische("[data-kopf]", [0, 0], [0, 300]),
    "Wischen vom linken Rand": () => wische("[data-kante]", [4, 0], [600, 0]),
    Zurück: () => act(() => ebenen.sende({ art: "zurueck" })),
  };

  function wische(auf: string, von: number[], nach: number[]) {
    const ziel = document.querySelector(auf) as Element;
    const bei = ([clientX, clientY]: number[]) => ({
      clientX,
      clientY,
      isPrimary: true,
    });
    fireEvent.pointerDown(ziel, bei(von));
    fireEvent.pointerMove(ziel, bei(nach));
    fireEvent.pointerUp(ziel, bei(nach));
  }

  it.each(Object.keys(wege) as (keyof typeof wege)[])(
    "kehrt beim Schließen über %s zum Auslöser zurück, ohne inert zu hinterlassen",
    (weg) => {
      zeige(<Seite />);
      klick("Parts");
      wege[weg]();
      expect(ebenenOffen()).toHaveLength(0);
      expect(ausloeserKnopf()).toHaveFocus();
      expect(gesperrt()).toHaveLength(0);
      // Erneut öffnen geht: Der Besitzer hat vom Schließen erfahren.
      klick("Parts");
      expect(ebenenOffen()).toHaveLength(1);
    },
  );

  it("sperrt mit modal={false} nichts und bleibt beim Druck daneben offen", () => {
    const daneben = vi.fn();
    function Frei() {
      const [offen, setOffen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOffen(true)}>
            Parts
          </button>
          <button type="button" onClick={daneben}>
            Run
          </button>
          <Blatt
            id="tasten"
            titel="Keys"
            modal={false}
            offen={offen}
            onSchliessen={() => setOffen(false)}
          >
            keys
          </Blatt>
        </>
      );
    }
    zeige(<Frei />);
    klick("Parts");
    expect(screen.getByRole("heading", { name: "Keys" })).toHaveFocus();
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-modal");
    expect(gesperrt()).toHaveLength(0);
    expect(document.querySelector("[data-abdeckung], [data-kante]")).toBeNull();
    klick("Run");
    expect(daneben).toHaveBeenCalled();
    expect(ebenenOffen()).toHaveLength(1);
    klick("Done");
    expect(ebenenOffen()).toHaveLength(0);
    expect(ausloeserKnopf()).toHaveFocus();
  });

  it("öffnet bei doppeltem Druck genau eine Ebene", () => {
    zeige(<Seite />);
    klick("Parts");
    klick("Parts");
    expect(ebenenOffen()).toHaveLength(1);
  });

  it("geht an die Navigationsleiste, wenn der Auslöser weg ist", () => {
    zeige(<Seite ohneAusloeser />);
    klick("Parts");
    klick("Done");
    expect(screen.getByText("Leiste")).toHaveFocus();
    expect(gesperrt()).toHaveLength(0);
  });

  it("behält beim Ersetzen den ersten Auslöser und nimmt data-autofokus", () => {
    zeige(<Seite />);
    klick("Parts");
    klick("Ask");
    expect(ebenenOffen()).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
    klick("Cancel");
    expect(ausloeserKnopf()).toHaveFocus();
    expect(gesperrt()).toHaveLength(0);
  });

  it("sperrt gestapelt die untere Ebene und kehrt Stufe für Stufe zurück", () => {
    zeige(<Seite darueber />);
    klick("Parts");
    klick("Ask");
    const frage = screen.getByText("Ask");
    expect(frage.closest("[inert]")).not.toBeNull();
    klick("Cancel");
    expect(frage).toHaveFocus();
    expect(frage.closest("[inert]")).toBeNull();
    expect(ausloeserKnopf().closest("[inert]")).not.toBeNull();
    klick("Done");
    expect(ausloeserKnopf()).toHaveFocus();
    expect(gesperrt()).toHaveLength(0);
  });

  it("kehrt zum ersten Auslöser zurück, wenn die untere Ebene alles schließt", () => {
    zeige(<Seite darueber />);
    klick("Parts");
    klick("Ask");
    act(() => ebenen.sende({ art: "schliessen", id: "teile", grund: "knopf" }));
    expect(ebenenOffen()).toHaveLength(0);
    expect(ausloeserKnopf()).toHaveFocus();
    expect(gesperrt()).toHaveLength(0);
  });

  it("lässt nichts gesperrt, wenn der Besitzer offen verschwindet", () => {
    function Weg() {
      const [da, setDa] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setDa(false)}>
            Leave
          </button>
          {da && (
            <Modal id="m" titel="Gone" offen onSchliessen={vi.fn()}>
              text
            </Modal>
          )}
        </>
      );
    }
    zeige(<Weg />);
    expect(gesperrt()).not.toHaveLength(0);
    // Ein gesperrter Knopf: etwa eine Navigation nimmt den Besitzer mit.
    act(() => screen.getByText("Leave").click());
    expect(ebenenOffen()).toHaveLength(0);
    expect(gesperrt()).toHaveLength(0);
  });

  it("lässt die Seite beim dauerhaften Blatt frei und stellt es am Griff", () => {
    zeige(<DauerBlatt id="werkbank" titel="Test" />);
    const blatt = screen.getByRole("region", { name: "Test" });
    expect(gesperrt()).toHaveLength(0);
    expect(ebenen.hatModal()).toBe(false);
    expect(blatt).toHaveAttribute("data-stufe", "klein");
    klick("Resize sheet");
    expect(blatt).toHaveAttribute("data-stufe", "mittel");
    act(() => ebenen.sende({ art: "stufe", id: "werkbank", stufe: "gross" }));
    expect(blatt).toHaveAttribute("data-stufe", "gross");
  });

  it("zeigt nie zwei Toasts und sperrt dabei nichts", () => {
    function Zwei() {
      const [offen, setOffen] = useState<string[]>([]);
      return (
        <>
          {["eins", "zwei"].map((id) => (
            <ToastEbene
              key={id}
              id={id}
              offen={offen.includes(id)}
              onSchliessen={() => setOffen((o) => o.filter((x) => x !== id))}
            >
              <p>{id}</p>
            </ToastEbene>
          ))}
          <button type="button" onClick={() => setOffen(["eins"])}>
            One
          </button>
          <button type="button" onClick={() => setOffen((o) => [...o, "zwei"])}>
            Two
          </button>
        </>
      );
    }
    zeige(<Zwei />);
    // Die Ansageregionen stehen, bevor der erste Text kommt.
    const regionen = document.querySelectorAll('[aria-live="polite"]');
    expect(regionen).toHaveLength(2);
    klick("One");
    expect(regionen[0]).toContainElement(screen.getByText("eins"));
    klick("Two");
    expect(screen.queryByText("eins")).not.toBeInTheDocument();
    expect(screen.getByText("zwei")).toBeInTheDocument();
    expect(gesperrt()).toHaveLength(0);
  });
});

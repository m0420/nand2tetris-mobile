import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import {
  liesBildschirmZustand,
  merkeBildschirmZustand,
} from "../zustand/bildschirm_zustand";
import stile from "./bildschirm.module.css";
import { Navigationsleiste } from "./navigationsleiste";
import { Text } from "./text";
import "./grund.css";

/**
 * Wurzel jedes Stapel-Bildschirms. Nur hier (und in der Tab-Leiste) stehen die
 * Safe Areas. `kopf` und `fuss` stehen fest, dazwischen wird gescrollt.
 *
 * Ob Inhalt unter der Leiste liegt (`data-gerollt`, Haarlinie) und ob der große
 * Titel hinaus ist (`data-titel-weg`, kleiner Titel), steht beim Rollen direkt
 * an der Wurzel: kein React-Render je Rollschritt.
 */
export function Bildschirm({
  schluessel,
  kopf,
  grosserTitel,
  onZurueck,
  fuss,
  randlos = false,
  children,
}: {
  /** Schlüssel des Bildschirms im Stapel; unter ihm bleibt die Position. */
  schluessel: string;
  kopf?: ReactNode;
  /** Großer Titel, der mitrollt. Die Leiste dazu baut `Bildschirm` selbst. */
  grosserTitel?: string;
  /** Zurück aus der Leiste zum großen Titel; fehlt an der Wurzel eines Tabs. */
  onZurueck?: () => void;
  fuss?: ReactNode;
  /** Der Inhalt füllt die Fläche selbst, ohne Seitenabstand. */
  randlos?: boolean;
  children: ReactNode;
}) {
  const inhalt = useRef<HTMLElement>(null);
  const titel = useRef<HTMLDivElement>(null);

  /** `roller` ist die Fläche selbst oder ein Roller, der an ihre Oberkante stößt. */
  const zeigeStand = (roller: Element) => {
    const flaeche = inhalt.current;
    const wurzel = flaeche?.parentElement;
    if (!flaeche || !wurzel) return;
    const oben = flaeche.getBoundingClientRect().top;
    // Was tiefer rollt, liegt nicht unter der Leiste.
    if (roller.getBoundingClientRect().top > oben + 1) return;
    const gerollt = flaeche.scrollTop > 0;
    wurzel.toggleAttribute("data-gerollt", gerollt || roller.scrollTop > 0);
    if (!titel.current) return;
    // Liegt die Leiste über der Fläche, zählt ihre Unterkante.
    const leiste = wurzel.querySelector("header [data-leiste]");
    const kante = Math.max(oben, leiste?.getBoundingClientRect().bottom ?? 0);
    wurzel.toggleAttribute(
      "data-titel-weg",
      gerollt && titel.current.getBoundingClientRect().bottom <= kante,
    );
  };

  useLayoutEffect(() => {
    const flaeche = inhalt.current;
    if (!flaeche) return;
    if (schluessel) {
      flaeche.scrollTop = liesBildschirmZustand(`scroll/${schluessel}`, 0);
    }
    zeigeStand(flaeche);
  }, [schluessel]);

  // Geht die Tastatur auf, rückt das Feld mit dem Fokus in den Ausschnitt.
  useEffect(() => {
    const sicht = window.visualViewport;
    if (!sicht) return;
    const zeige = () => {
      const feld = document.activeElement;
      if (feld !== inhalt.current && inhalt.current?.contains(feld)) {
        feld?.scrollIntoView({ block: "nearest" });
      }
    };
    sicht.addEventListener("resize", zeige);
    return () => sicht.removeEventListener("resize", zeige);
  }, []);

  return (
    <div className={stile.bildschirm}>
      {grosserTitel === undefined ? (
        kopf
      ) : (
        <Navigationsleiste titel={grosserTitel} gross onZurueck={onZurueck} />
      )}
      <main
        // Scrollfläche: ohne Zeiger nur mit Fokus zu bewegen.
        tabIndex={0}
        ref={inhalt}
        className={[
          stile.inhalt,
          randlos ? stile.randlos : "",
          fuss ? "" : stile.unten,
          grosserTitel !== undefined && !onZurueck ? stile.verdeckbar : "",
        ].join(" ")}
        onScroll={(ereignis) =>
          merkeBildschirmZustand(
            `scroll/${schluessel}`,
            ereignis.currentTarget.scrollTop,
          )
        }
        // Auch die Roller darin: Alte Werkzeugseiten rollen selbst.
        onScrollCapture={(ereignis) => zeigeStand(ereignis.target as Element)}
      >
        {grosserTitel !== undefined && (
          // Er wächst wie eine Leiste: höchstens 1,35-fach.
          <div ref={titel} className={stile.gross} data-leiste>
            <Text art="title-large" als="h1">
              {grosserTitel}
            </Text>
          </div>
        )}
        {children}
      </main>
      {fuss}
    </div>
  );
}

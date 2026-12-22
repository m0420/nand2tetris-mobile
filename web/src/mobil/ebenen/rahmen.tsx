// Der Rahmen von Blatt und Modal: ein einziger Roller mit Freiraum und Fläche.
// Überschrift und Inhalt sind ein Stück, und weil das Hinausschieben dasselbe
// Rollen ist, geht ein Zug vom Ende des Inhalts bis zum Schließen durch.
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { type ReactNode, useId, useLayoutEffect, useRef } from "react";
import { dauer } from "../theme/bewegung";
import { hinterlasseAbbild } from "./abbild";
import styles from "./ebene.module.css";
import {
  blende,
  gleite,
  gleiteWeiter,
  steigeAuf,
  versatz,
  wartet,
} from "./gleiten";
import type { Grund } from "./modell";
import { mitPunkt, nachLoslassen, type Spurpunkt, tempo } from "./ruhelage";

// So lange rollt WebKit nach dem Loslassen weiter, bis das Schließen zu sehen
// ist: drei Bilder, gemessen im Simulator.
const NACHLAUF = 48;

export function Rahmen({
  art,
  modal,
  titel,
  schliessKnopf,
  onSchliessen,
  children,
}: {
  art: "blatt" | "modal";
  modal: boolean;
  titel: string;
  schliessKnopf: "fertig" | "abbrechen";
  onSchliessen: (grund: Grund) => void;
  children?: ReactNode;
}) {
  const titelId = useId();
  const abdeckung = useRef<HTMLDivElement>(null);
  const roller = useRef<HTMLDivElement>(null);
  const halt = useRef<HTMLDivElement>(null);
  // Lage, Finger und Schwung stehen in Refs: Ein Zug rendert nichts (S24).
  const ruhe = useRef(0);
  const hoehe = useRef(0);
  const gerollt = useRef(0);
  const finger = useRef(false);
  const spur = useRef<Spurpunkt[]>([]);

  const decke = () => {
    if (!abdeckung.current || !roller.current) return;
    const anteil = ruhe.current ? roller.current.scrollTop / ruhe.current : 1;
    abdeckung.current.style.setProperty(
      "--offen",
      String(Math.min(1, Math.max(0, anteil))),
    );
  };

  /** Gleitet in die Ruhelage, von da, wo es gerade steht. */
  const federe = () => {
    const element = roller.current;
    if (!element) return;
    const von = ruhe.current - element.scrollTop;
    const dunkel = abdeckung.current
      ? Number(getComputedStyle(abdeckung.current).opacity)
      : 0;
    element.scrollTop = ruhe.current;
    delete element.dataset.verschoben;
    decke();
    gleite(element, von, 0, "ease-in-out");
    blende(abdeckung.current, { von: dunkel });
  };

  /** Beim Aushängen: von da, wo es gerade steht, hinaus. */
  const verlasse = (element: HTMLElement) => {
    const ebene = element.parentElement;
    if (!ebene) return;
    const lage = element.scrollTop;
    // Bis das Abbild steht, rollt WebKit den Wischer noch weiter; ohne diesen
    // Vorsprung ruckte das Blatt erst zurück.
    const schwung = tempo(spur.current, performance.now());
    const von = Math.max(0, versatz(element) - schwung * NACHLAUF);
    hinterlasseAbbild(ebene, (abbild, fertig) => {
      const bild = abbild.querySelector<HTMLElement>("[data-roller]");
      if (!bild) return fertig();
      bild.dataset.verschoben = "";
      bild.style.overflowY = "hidden";
      blende(abbild.querySelector("[data-abdeckung]"), { nach: 0 });
      if (!dauer("sheet") || (art === "modal" && lage >= ruhe.current)) {
        blende(bild, { nach: 0 }, fertig);
      } else {
        const nach = Math.min(lage, hoehe.current);
        gleite(bild, von, Math.max(von, nach), "ease-in-out", fertig);
      }
    });
  };

  // Vor dem ersten Bild: in die Ruhelage und von unten herein.
  useLayoutEffect(() => {
    const element = roller.current;
    const inhalt = halt.current;
    if (!element || !inhalt) return;
    const stelle = () => {
      const neu = Math.min(element.clientHeight, inhalt.offsetHeight);
      const waechst =
        element.clientHeight === hoehe.current ? neu - ruhe.current : 0;
      hoehe.current = element.clientHeight;
      if (neu === ruhe.current) return;
      ruhe.current = neu;
      if (finger.current) return;
      // Was über die Ruhelage hinaus gerollt ist, bleibt gerollt.
      element.scrollTop = neu + gerollt.current;
      decke();
      // Lädt Inhalt nach, wächst das Blatt von da, wo es gerade steht.
      if (waechst && !wartet(element)) gleiteWeiter(element, waechst);
    };
    stelle();
    // Das Modal steht in der Mitte und blendet ein, wie jede Ebene unter
    // reduzierter Bewegung (R6).
    if (art === "blatt" && dauer("sheet")) {
      steigeAuf(element, () => ruhe.current);
    } else blende(element, { von: 0 });
    blende(abdeckung.current, { von: 0 });
    // Tastatur, Drehen und wachsender Inhalt verschieben die Ruhelage.
    const beobachter = window.ResizeObserver && new ResizeObserver(stelle);
    beobachter?.observe(element);
    beobachter?.observe(inhalt);
    return () => {
      beobachter?.disconnect();
      // Noch nie zu sehen gewesen: Da gleitet nichts hinaus.
      if (!wartet(element)) verlasse(element);
    };
  }, [art]);

  const rolle = () => {
    const element = roller.current;
    if (!element || !ruhe.current) return;
    const lage = element.scrollTop;
    decke();
    spur.current = mitPunkt(spur.current, { lage, zeit: performance.now() });
    // Ein Blatt, das nicht bis oben reicht, zeigt alles: Da rollt nichts.
    if (ruhe.current === element.clientHeight) {
      gerollt.current = Math.max(0, lage - ruhe.current);
    }
    if (finger.current) {
      element.toggleAttribute("data-verschoben", lage < ruhe.current - 1);
    }
    if (lage <= 1) onSchliessen("wischen");
  };

  const lasseLos = () => {
    const element = roller.current;
    if (!element || !finger.current) return;
    finger.current = false;
    const schwung = tempo(spur.current, performance.now());
    const ziel = nachLoslassen(element.scrollTop, ruhe.current, schwung);
    if (ziel === "zu") onSchliessen("wischen");
    else if (ziel === "auf") federe();
  };

  return (
    <>
      {modal && (
        <div ref={abdeckung} className={styles.abdeckung} data-abdeckung />
      )}
      <div
        ref={roller}
        className={styles.roller}
        data-roller
        data-animiert
        onScroll={rolle}
        onTouchStart={() => {
          finger.current = true;
          spur.current = [];
        }}
        onTouchEnd={(ereignis) => {
          if (ereignis.touches.length === 0) lasseLos();
        }}
        onTouchCancel={lasseLos}
      >
        <div className={styles.frei} />
        <div ref={halt} className={styles.halt}>
          <div
            className={styles.flaeche}
            data-flaeche
            role="dialog"
            aria-modal={modal || undefined}
            aria-labelledby={titelId}
          >
            {art === "blatt" && (
              <div className={styles.griff}>
                <button
                  type="button"
                  className={styles.griffKnopf}
                  aria-label={t`Close`}
                  onClick={() => onSchliessen("knopf")}
                />
              </div>
            )}
            {/* Kopfzeile wie eine Leiste: Die Schrift ist gedeckelt, sonst
                rutscht der Knopf bei AX-Größen aus dem Bild. */}
            <div className={styles.zeile} data-leiste>
              <h2
                id={titelId}
                className={styles.titel}
                data-titel
                tabIndex={-1}
              >
                {titel}
              </h2>
              <button
                type="button"
                className={styles.knopf}
                onClick={() => onSchliessen("knopf")}
              >
                {schliessKnopf === "fertig" ? (
                  <Trans>Done</Trans>
                ) : (
                  <Trans>Cancel</Trans>
                )}
              </button>
            </div>
            <div className={styles.inhalt}>{children}</div>
          </div>
        </div>
      </div>
    </>
  );
}

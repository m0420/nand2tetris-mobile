import { type ReactNode, useCallback, useLayoutEffect, useRef } from "react";
import { signal } from "../../shell/feedback";
import stil from "./segment.module.css";

export type SegmentProps<W extends string> = {
  /** Name der Gruppe für VoiceOver, z. B. „Ansicht“. */
  label: string;
  optionen: readonly { wert: W; inhalt: ReactNode }[];
  wert: W;
  onWahl: (wert: W) => void;
};

// fieldset statt role="group": button-group.scss gestaltet [role="group"].
export function Segment<W extends string>({
  label,
  optionen,
  wert,
  onWahl,
}: SegmentProps<W>) {
  const gruppe = useRef<HTMLFieldSetElement>(null);
  const anzeige = useRef<HTMLSpanElement>(null);
  const gelegt = useRef({ wert, lage: "", sichtbar: false });

  /** Legt die helle Fläche unter die gewählte Option, ohne zu rendern. */
  const lege = useCallback((gleiten: boolean) => {
    const flaeche = anzeige.current;
    const pille = gruppe.current?.querySelector<HTMLElement>(
      '[aria-pressed="true"] > span',
    );
    const knopf = pille?.parentElement;
    if (!flaeche) return;
    const breite = pille?.offsetWidth ?? 0;
    const hoehe = pille?.offsetHeight ?? 0;
    const x = (knopf?.offsetLeft ?? 0) + (pille?.offsetLeft ?? 0);
    const y = (knopf?.offsetTop ?? 0) + (pille?.offsetTop ?? 0);
    const lage = `${x} ${y} ${breite} ${hoehe}`;
    if (lage === gelegt.current.lage) return;
    // Von nirgendwo her (erstes Bild, war verborgen) gleitet nichts.
    flaeche.toggleAttribute("data-gleitet", gleiten && gelegt.current.sichtbar);
    flaeche.style.width = `${breite}px`;
    flaeche.style.height = `${hoehe}px`;
    flaeche.style.transform = `translate(${x}px, ${y}px)`;
    gelegt.current.lage = lage;
    gelegt.current.sichtbar = breite > 0;
  }, []);

  useLayoutEffect(() => {
    lege(gelegt.current.wert !== wert);
    gelegt.current.wert = wert;
  });
  // Drehen, Schriftgröße und wieder sichtbar werden: sofort an die neue Stelle.
  const anzahl = optionen.length;
  useLayoutEffect(() => {
    const element = gruppe.current;
    if (!element || !anzahl || !window.ResizeObserver) return;
    const beobachter = new ResizeObserver(() => lege(false));
    for (const teil of [
      element,
      ...element.querySelectorAll("button > span"),
    ]) {
      beobachter.observe(teil);
    }
    return () => beobachter.disconnect();
  }, [lege, anzahl]);

  return (
    <fieldset
      ref={gruppe}
      className={stil.segment}
      aria-label={label}
      data-leiste
    >
      <span ref={anzeige} className={stil.anzeige} data-anzeige aria-hidden />
      {optionen.map((option) => (
        <button
          key={option.wert}
          type="button"
          className={stil.option}
          aria-pressed={option.wert === wert}
          onClick={() => {
            if (option.wert === wert) return;
            signal({ type: "press" });
            onWahl(option.wert);
          }}
        >
          <span className={stil.pille}>{option.inhalt}</span>
        </button>
      ))}
    </fieldset>
  );
}

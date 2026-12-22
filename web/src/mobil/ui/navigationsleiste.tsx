import { t } from "@lingui/core/macro";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import fokus from "./fokus.module.css";
import stile from "./navigationsleiste.module.css";
import { Text } from "./text";

export function Navigationsleiste({
  titel,
  gross = false,
  onZurueck,
  zurueckText,
  aktionen,
  onTitel,
}: {
  titel: string;
  /**
   * Leiste zum großen Titel, den `Bildschirm` mitrollen lässt: Der kleine Titel
   * erscheint erst, wenn der große hinaus ist. Ohne Knöpfe nimmt die Leiste
   * keinen Platz und legt sich dann über den Inhalt.
   */
  gross?: boolean;
  /** Fehlt an der Wurzel eines Tabs. */
  onZurueck?: () => void;
  /** Titel des Bildschirms darunter, sichtbar neben dem Pfeil. */
  zurueckText?: string;
  aktionen?: [ReactNode] | [ReactNode, ReactNode];
  /** Macht den Titel zum Knopf. */
  onTitel?: () => void;
}) {
  const leer = gross && !onZurueck && !aktionen;
  const zurueck = useRef<HTMLButtonElement>(null);

  // Passt der Zurück-Text nicht ganz neben den Pfeil, bleibt nur der Pfeil.
  // Direkt am Element, ohne zweiten Render.
  useLayoutEffect(() => {
    const knopf = zurueck.current;
    if (!knopf || !zurueckText) return;
    const messe = () => {
      delete knopf.dataset.nurPfeil;
      if (knopf.scrollWidth > knopf.clientWidth) knopf.dataset.nurPfeil = "";
    };
    messe();
    // Die Spalte ändert ihre Breite mit Titel, Knöpfen und Drehen.
    const beobachter = window.ResizeObserver && new ResizeObserver(messe);
    beobachter?.observe(knopf.parentElement as Element);
    return () => beobachter?.disconnect();
  }, [zurueckText]);
  return (
    <header
      className={[
        stile.kopf,
        gross ? stile.gross : "",
        leer ? stile.leer : "",
      ].join(" ")}
    >
      <div
        className={`${stile.leiste} ${zurueckText ? stile.mitText : ""}`}
        data-leiste
      >
        <div className={stile.links}>
          {onZurueck && (
            <button
              ref={zurueck}
              type="button"
              className={`${stile.zurueck} ${fokus.ring}`}
              aria-label={zurueckText ? undefined : t`Back`}
              onClick={onZurueck}
            >
              <span className={stile.pfeil} aria-hidden="true" />
              {zurueckText && (
                <span className={stile.zurueckText}>{zurueckText}</span>
              )}
            </button>
          )}
        </div>
        {/* Zum großen Titel nur fürs Auge: VoiceOver liest die `h1` darunter. */}
        <div className={stile.titel} aria-hidden={gross || undefined}>
          <Text art="title-small" als={gross ? "span" : "h1"}>
            {onTitel ? (
              <button
                type="button"
                className={`${stile.titelKnopf} ${fokus.ring}`}
                onClick={onTitel}
              >
                {titel}
              </button>
            ) : (
              titel
            )}
          </Text>
        </div>
        <div className={stile.rechts}>
          {aktionen?.[0]}
          {aktionen?.[1]}
        </div>
      </div>
    </header>
  );
}

import { t } from "@lingui/core/macro";
import type { ReactNode } from "react";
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
  /** Großer Titel unter der Leiste statt in ihr. */
  gross?: boolean;
  /** Fehlt an der Wurzel eines Tabs. */
  onZurueck?: () => void;
  /** Titel des Bildschirms darunter, sichtbar neben dem Pfeil. */
  zurueckText?: string;
  aktionen?: [ReactNode] | [ReactNode, ReactNode];
  /** Macht den Titel zum Knopf. */
  onTitel?: () => void;
}) {
  return (
    <header className={stile.kopf}>
      <div
        className={`${stile.leiste} ${zurueckText ? stile.mitText : ""}`}
        data-leiste
      >
        <div className={stile.links}>
          {onZurueck && (
            <button
              type="button"
              className={`${stile.zurueck} ${fokus.ring}`}
              aria-label={zurueckText ? undefined : t`Back`}
              onClick={onZurueck}
            >
              <span className={stile.pfeil} aria-hidden="true" />
              {zurueckText && (
                <span className={stile.zurueckText}>
                  <Text zeilen={1}>{zurueckText}</Text>
                </span>
              )}
            </button>
          )}
        </div>
        {!gross && (
          <div className={stile.titel}>
            <Text art="title-small" als="h1">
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
        )}
        <div className={stile.rechts}>
          {aktionen?.[0]}
          {aktionen?.[1]}
        </div>
      </div>
      {gross && (
        // Er steht fest und gehört zur Leiste: höchstens 1,35-fach.
        <div className={stile.gross} data-leiste>
          {/* Zwei Zeilen höchstens: bei AX-Schrift bleibt Platz für den Inhalt. */}
          <Text art="title-large" als="h1" zeilen={2}>
            {titel}
          </Text>
        </div>
      )}
    </header>
  );
}

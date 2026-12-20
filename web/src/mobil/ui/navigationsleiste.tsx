import { t } from "@lingui/core/macro";
import type { ReactNode } from "react";
import fokus from "./fokus.module.css";
import stile from "./navigationsleiste.module.css";
import { Text } from "./text";

export function Navigationsleiste({
  titel,
  gross = false,
  onZurueck,
  aktionen,
}: {
  titel: ReactNode;
  /** Großer Titel unter der Leiste statt in ihr. */
  gross?: boolean;
  /** Fehlt an der Wurzel eines Tabs. */
  onZurueck?: () => void;
  aktionen?: [ReactNode] | [ReactNode, ReactNode];
}) {
  return (
    <header className={stile.kopf}>
      <div className={stile.leiste} data-leiste>
        <div className={stile.links}>
          {onZurueck && (
            <button
              type="button"
              className={`${stile.zurueck} ${fokus.ring}`}
              aria-label={t`Back`}
              onClick={onZurueck}
            >
              <span className={stile.pfeil} aria-hidden="true" />
            </button>
          )}
        </div>
        {!gross && (
          <div className={stile.titel}>
            <Text art="title-small" als="h1">
              {titel}
            </Text>
          </div>
        )}
        <div className={stile.rechts}>
          {aktionen?.[0]}
          {aktionen?.[1]}
        </div>
      </div>
      {gross && (
        <div className={stile.gross}>
          <Text art="title-large" als="h1">
            {titel}
          </Text>
        </div>
      )}
    </header>
  );
}

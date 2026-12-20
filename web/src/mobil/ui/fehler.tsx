import { Trans } from "@lingui/react/macro";
import type { ReactNode } from "react";
import stile from "./fehler.module.css";
import { Liste, Zeile } from "./liste";
import { Text } from "./text";

export function Fehler({
  children,
  onZumFehler,
  onNochmal,
}: {
  /** Der Fehlertext, in klarer Sprache. */
  children: ReactNode;
  onZumFehler?: () => void;
  onNochmal?: () => void;
}) {
  return (
    <div className={stile.fehler}>
      <div className={stile.meldung} role="alert">
        <Text art="callout" als="p">
          {children}
        </Text>
      </div>
      {(onZumFehler || onNochmal) && (
        <Liste>
          {onZumFehler && (
            <Zeile
              titel={<Trans>Go to the error</Trans>}
              onDruck={onZumFehler}
            />
          )}
          {onNochmal && (
            <Zeile titel={<Trans>Try again</Trans>} onDruck={onNochmal} />
          )}
        </Liste>
      )}
    </div>
  );
}

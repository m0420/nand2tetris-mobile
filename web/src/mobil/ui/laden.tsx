import { t } from "@lingui/core/macro";
import { type ReactNode, useEffect, useRef, useState } from "react";
import stile from "./laden.module.css";

// Verhaltenszeiten aus framework.md 5.2, keine Bewegungsdauern: sie gelten auch
// bei reduzierter Bewegung.
const VERZOEGERUNG_MS = 300;
const MINDESTENS_MS = 500;

/** Ob das Ladezeichen steht: kein Flackern, kein Blitzen. */
function useLadezeichen(aktiv: boolean): boolean {
  const [sichtbar, setSichtbar] = useState(false);
  const seit = useRef(0);
  useEffect(() => {
    if (aktiv === sichtbar) return;
    const warten = aktiv
      ? VERZOEGERUNG_MS
      : Math.max(0, seit.current + MINDESTENS_MS - Date.now());
    const zeitgeber = setTimeout(() => {
      seit.current = Date.now();
      setSichtbar(aktiv);
    }, warten);
    return () => clearTimeout(zeitgeber);
  }, [aktiv, sichtbar]);
  return sichtbar;
}

export function Laden({
  aktiv,
  children,
}: {
  aktiv: boolean;
  /** Was steht, wenn nicht geladen wird. */
  children?: ReactNode;
}) {
  const sichtbar = useLadezeichen(aktiv);
  if (!sichtbar && !aktiv) return <>{children}</>;
  return (
    <div className={stile.laden} aria-busy="true">
      {sichtbar && (
        <span className={stile.zeichen} role="status" aria-label={t`Loading`} />
      )}
    </div>
  );
}

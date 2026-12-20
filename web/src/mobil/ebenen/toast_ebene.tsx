import { type ReactNode, useContext, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useBesitz } from "./besitz";
import styles from "./ebene.module.css";
import { SchichtContext } from "./ebenen_wurzel";
import type { Grund } from "./modell";
import { ebenen } from "./speicher";

/**
 * Platz für einen Toast (die Darstellung ist `ui/toast`). Er liegt über allem,
 * sperrt nichts, und ein neuer ersetzt den alten.
 */
export function ToastEbene({
  id,
  offen,
  onSchliessen,
  children,
}: {
  id: string;
  offen: boolean;
  onSchliessen: (grund: Grund) => void;
  children: ReactNode;
}) {
  useBesitz(id, offen, () => ({ id, art: "toast" }), onSchliessen);
  const schicht = useContext(SchichtContext);
  const da = useSyncExternalStore(
    ebenen.abonniere,
    () => ebenen.zustand().toast?.id === id,
  );
  if (!schicht) return null;
  // Der Behälter steht schon vor dem Text, sonst sagt VoiceOver ihn nicht an.
  return createPortal(
    <div className={styles.toast} aria-live="polite">
      {offen && da ? children : null}
    </div>,
    schicht,
  );
}

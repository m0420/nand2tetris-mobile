// Je Prüfung des Katalog-Laufs ein absichtlich falscher Zustand, sichtbar nur
// mit ?fehlerprobe=1. Meldet der Lauf einen davon nicht, ist die Prüfung blind.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { dauer } from "../theme/bewegung";

const TEXT = "Ein langer Text ohne Umbruch";
// Keine Token-Dauer.
const FEST_MS = 1234;

/**
 * Eine Animation aus JavaScript mit fester Dauer: Sie überhört auch „Bewegung
 * reduzieren“ (B3). Eine aus CSS schaltete dort schon Pico ab.
 */
function Fest() {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lauf = element.current?.animate?.([{ opacity: 0.9 }], FEST_MS);
    return () => lauf?.cancel();
  }, []);
  return <div ref={element}>{TEXT}</div>;
}

/** Schiebt den Text nach, sobald er schon steht. */
function Sprung() {
  const [nachgeladen, setNachgeladen] = useState(false);
  useEffect(() => {
    const zeitgeber = setTimeout(() => setNachgeladen(true), dauer("ui"));
    return () => clearTimeout(zeitgeber);
  }, []);
  return (
    <div>
      {nachgeladen && <div style={{ height: 24 }} />}
      <span>{TEXT}</span>
    </div>
  );
}

const proben: Record<string, ReactNode> = {
  Z1: (
    <div style={{ width: 40, whiteSpace: "nowrap" }}>
      <span style={{ display: "block" }}>{TEXT}</span>
    </div>
  ),
  Z2: (
    <div style={{ display: "flex" }}>
      <span>{TEXT}</span>
      <span style={{ marginLeft: -40 }}>{TEXT}</span>
    </div>
  ),
  Z3: <p style={{ color: "#123456", padding: 13 }}>{TEXT}</p>,
  Z4: (
    <button
      type="button"
      aria-label={TEXT}
      style={{ width: 20, height: 20, minWidth: 0, minHeight: 0, padding: 0 }}
    />
  ),
  Z5: <input aria-label={TEXT} style={{ fontSize: 12 }} />,
  Z6: <button type="button" style={{ width: 44, height: 44 }} />,
  Z7: <Sprung />,
  Z8: <span style={{ color: "#999999", background: "#ffffff" }}>{TEXT}</span>,
  B2: <Fest />,
};

export const fehlerproben = Object.entries(proben).map(
  ([pruefung, darstellung]) =>
    [`__fehlerprobe/${pruefung}`, darstellung] as const,
);

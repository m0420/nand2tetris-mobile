// Je Prüfung des Katalog-Laufs ein absichtlich falscher Zustand, sichtbar nur
// mit ?fehlerprobe=1. Meldet der Lauf einen davon nicht, ist die Prüfung blind.
// Der Name vor dem „-“ ist die Prüfung, die ihn finden muss. Die „UI-…“ gehören
// dem UI-Wächter (e2e/tests/mobile/ui_waechter.spec.ts), je Fehlerklasse einer.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Blatt } from "../ebenen/blatt";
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

function Konsole() {
  useEffect(() => console.error("Konsolenprobe"), []);
  return <span>{TEXT}</span>;
}

/** Ein Kasten am Bildschirmrand, an der Safe Area vorbei. */
function AmRand({ kante, text }: { kante: "top" | "bottom"; text: string }) {
  return <div style={{ position: "fixed", [kante]: 0, left: 0 }}>{text}</div>;
}

function ImBlatt({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Blatt id={id} titel={TEXT} offen onSchliessen={() => undefined}>
      {children}
    </Blatt>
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
  "UI-ueberlauf": <div style={{ width: 1200 }}>Überlaufprobe</div>,
  "UI-klein": (
    <button
      type="button"
      aria-label="Kleinprobe"
      style={{ width: 30, height: 30, minWidth: 0, minHeight: 0, padding: 0 }}
    />
  ),
  "UI-verdeckt": (
    <>
      <div style={{ position: "relative" }}>
        <button
          type="button"
          aria-label="Verdecktprobe"
          style={{ width: 44, height: 44 }}
        />
        <div style={{ position: "absolute", inset: 0 }} />
      </div>
      {/* Ganz weggeschnitten: Nur `scrollIntoView` holte ihn hervor. */}
      <div style={{ height: 40, overflow: "hidden" }}>
        <div style={{ height: 60 }} />
        <button
          type="button"
          aria-label="Wegschnittprobe"
          style={{ width: 44, height: 44 }}
        />
      </div>
    </>
  ),
  "UI-rand": (
    <>
      <AmRand kante="top" text="Inselprobe" />
      <AmRand kante="bottom" text="Indikatorprobe" />
    </>
  ),
  "UI-abgeschnitten": (
    <div style={{ width: 80, overflow: "hidden", whiteSpace: "nowrap" }}>
      Schnittprobe mit mehr Text, als hier Platz hat
    </div>
  ),
  "UI-marke": <p>{"Markenprobe mit `Nand`"}</p>,
  "UI-konsole": <Konsole />,
  // Die Fälle, für die die Prüfungen schon einmal blind waren.
  "Z1-Blatt": (
    <ImBlatt id="fehlerprobe-z1">
      <div style={{ width: 600 }}>{TEXT}</div>
    </ImBlatt>
  ),
  "Z3-Rand": <div style={{ margin: "0 13px" }}>{TEXT}</div>,
  "Z7-Blatt": (
    <ImBlatt id="fehlerprobe-z7">
      <Sprung />
    </ImBlatt>
  ),
};

export const fehlerproben = Object.entries(proben).map(
  ([pruefung, darstellung]) =>
    [`__fehlerprobe/${pruefung}`, darstellung] as const,
);

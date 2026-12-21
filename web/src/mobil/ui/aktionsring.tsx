import type { CSSProperties } from "react";
import { touch } from "../theme/touch";
import stil from "./aktionsring.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol, type SymbolName } from "./symbol";

interface Punkt {
  x: number;
  y: number;
}

export interface Aktion {
  symbol: SymbolName;
  label: string;
  zerstoerend?: boolean;
  onDruck: () => void;
}

/**
 * Eine Aktion im Ring: ein Kreis von `target-min`, darunter ihr Wort, höchstens
 * `BREITE` breit. Nachbarn stehen so weit auseinander, dass sich ihre Wörter
 * nicht berühren.
 */
const KREIS = touch["target-min"];
const BREITE = 2 * touch["target-min"];
const WORT = touch["target-min"] / 2;
const ABSTAND = BREITE + touch["target-min"] / 4;
/** Gesucht wird in Schritten von 15°, höchstens eine halbe Drehung weit. */
const DREHSCHRITT = Math.PI / 12;

/**
 * Wo die Aktionen um `mitte` liegen: auf einem Bogen im Abstand `radius`,
 * oben beginnend. Am Rand dreht sich der Bogen, bis alle Aktionen ganz auf
 * der Fläche liegen; geht das nicht, rücken sie an den Rand.
 */
export function ringLagen(
  mitte: Punkt,
  radius: number,
  anzahl: number,
  flaeche: { breite: number; hoehe: number },
): Punkt[] {
  const schritt = Math.min(
    2 * Math.asin(Math.min(1, ABSTAND / (2 * Math.max(radius, 1)))),
    (2 * Math.PI) / anzahl,
  );
  const bogen = (drehung: number) =>
    Array.from({ length: anzahl }, (_, i) => {
      const winkel = -Math.PI / 2 + drehung + (i - (anzahl - 1) / 2) * schritt;
      return {
        x: mitte.x + radius * Math.cos(winkel),
        y: mitte.y + radius * Math.sin(winkel),
      };
    });
  const passt = (p: Punkt) =>
    p.x - BREITE / 2 >= 0 &&
    p.x + BREITE / 2 <= flaeche.breite &&
    p.y - KREIS / 2 >= 0 &&
    p.y + KREIS / 2 + WORT <= flaeche.hoehe;
  for (let k = 0; k <= 12; k++) {
    for (const drehung of k === 0 ? [0] : [k * DREHSCHRITT, -k * DREHSCHRITT]) {
      const lagen = bogen(drehung);
      if (lagen.every(passt)) return lagen;
    }
  }
  const klemme = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(Math.max(lo, hi), v));
  return bogen(0).map((p) => ({
    x: klemme(p.x, BREITE / 2, flaeche.breite - BREITE / 2),
    y: klemme(p.y, KREIS / 2, flaeche.hoehe - KREIS / 2 - WORT),
  }));
}

/**
 * Aktionen rund um ein Ding auf einer Fläche (f-feinschliff.md F1): Sie
 * entfalten sich federnd aus seiner Mitte, eine nach der anderen. Bei
 * reduzierter Bewegung blenden sie nur ein. VoiceOver liest sie als Leiste in
 * ihrer Reihenfolge.
 */
export function Aktionsring({
  label,
  mitte,
  radius,
  flaeche,
  aktionen,
  reduziert,
}: {
  label: string;
  /** Mitte des Dings, in Punkten der Fläche. */
  mitte: Punkt;
  /** Abstand der Kreismitten von `mitte`. */
  radius: number;
  flaeche: { breite: number; hoehe: number };
  aktionen: readonly Aktion[];
  /** Nur Einblenden, wie bei „Bewegung reduzieren“ (für den Katalog). */
  reduziert?: boolean;
}) {
  const lagen = ringLagen(mitte, radius, aktionen.length, flaeche);
  return (
    <div
      className={stil.ring}
      role="toolbar"
      aria-label={label}
      data-reduziert={reduziert || undefined}
    >
      {aktionen.map((a, i) => {
        const p = lagen[i];
        return (
          <div
            key={a.label}
            className={stil.aktion}
            data-zerstoerend={a.zerstoerend || undefined}
            style={
              {
                "--ort-x": `${p.x}px`,
                "--ort-y": `${p.y}px`,
                "--her-x": `${mitte.x - p.x}px`,
                "--her-y": `${mitte.y - p.y}px`,
                "--nr": i,
              } as CSSProperties
            }
          >
            <button
              type="button"
              className={stil.kreis}
              aria-label={a.label}
              onClick={a.onDruck}
            >
              <Symbol name={a.symbol} />
            </button>
            <span className={stil.wort} aria-hidden="true">
              {a.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

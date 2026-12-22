import type { ReactNode } from "react";
import type { Abstand } from "../theme/tokens.gen";
import stile from "./stapel.module.css";

export type Ausrichtung = "anfang" | "mitte" | "ende" | "dehnen";

interface LayoutProps {
  abstand?: Abstand;
  ausrichtung?: Ausrichtung;
  children: ReactNode;
}

const gap = (abstand: Abstand) => ({ gap: `var(--abstand-${abstand})` });

/** Untereinander. */
export function Stapel({
  abstand = "3",
  ausrichtung = "dehnen",
  children,
}: LayoutProps) {
  return (
    <div
      className={`${stile.stapel} ${stile[ausrichtung]}`}
      style={{
        ...gap(abstand),
        ["--stapel-abstand" as string]: `var(--abstand-${abstand})`,
      }}
    >
      {children}
    </div>
  );
}

/** Nebeneinander; bei AX-Schrift untereinander. */
export function Reihe({
  abstand = "2",
  ausrichtung = "mitte",
  umbruch = false,
  children,
}: LayoutProps & { umbruch?: boolean }) {
  return (
    <div
      className={[
        stile.reihe,
        stile[ausrichtung],
        umbruch ? stile.umbruch : "",
      ].join(" ")}
      style={gap(abstand)}
    >
      {children}
    </div>
  );
}

/**
 * Überschrift links, ihre Handlung rechts. So hoch wie eine Berührfläche, auch
 * ohne Handlung: Erscheint sie, rückt darunter nichts.
 */
export function Kopfzeile({ children }: { children: ReactNode }) {
  return <div className={stile.kopfzeile}>{children}</div>;
}

/** Gleich breite Spalten; bei AX-Schrift höchstens zwei, oder eine Liste. */
export function Raster({
  abstand = "3",
  spalten = 4,
  beiAx = 2,
  children,
}: Omit<LayoutProps, "ausrichtung"> & {
  spalten?: 2 | 3 | 4;
  beiAx?: 1 | 2;
}) {
  return (
    <div
      className={stile.raster}
      style={{
        ...gap(abstand),
        ["--spalten" as string]: spalten,
        ["--spalten-ax" as string]: beiAx,
      }}
    >
      {children}
    </div>
  );
}

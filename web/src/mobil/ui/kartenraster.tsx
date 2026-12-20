import type { ReactNode } from "react";
import stile from "./kartenraster.module.css";

/** Karten nebeneinander, soweit die Breite reicht: hochkant eine Spalte. */
export function Kartenraster({ children }: { children: ReactNode }) {
  return <div className={stile.raster}>{children}</div>;
}

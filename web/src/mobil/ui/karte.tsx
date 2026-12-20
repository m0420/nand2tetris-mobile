import type { ReactNode } from "react";
import stile from "./karte.module.css";

export type KartenArt = "still" | "betont" | "hinweis";

export function Karte({
  art = "still",
  children,
}: {
  art?: KartenArt;
  children: ReactNode;
}) {
  return <div className={`${stile.karte} ${stile[art]}`}>{children}</div>;
}

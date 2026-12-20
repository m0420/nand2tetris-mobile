import type { ReactNode } from "react";
import stile from "./code.module.css";
import fokus from "./fokus.module.css";

export function Code({
  art = "code",
  children,
}: {
  art?: "code" | "digits";
  children: ReactNode;
}) {
  return (
    // Fokussierbar, damit lange Zeilen auch ohne Zeiger scrollen.
    <code
      className={`${stile.block} ${stile[art]} ${fokus.ring}`}
      data-rollt-quer
      tabIndex={0}
    >
      {children}
    </code>
  );
}

import { type ReactNode, useEffect, useRef } from "react";
import stile from "./code.module.css";
import fokus from "./fokus.module.css";

const UMBRUCH = "\n";

export interface Marke {
  /** Ab 1. */
  zeile: number;
  /** Steht hinter der Zeile, damit die Farbe nicht allein spricht. */
  hinweis?: string;
}

export function Code({
  art = "code",
  marke,
  children,
}: {
  art?: "code" | "digits";
  /** Die hervorgehobene Zeile eines Textes; sie rückt in den Ausschnitt. */
  marke?: Marke;
  children: ReactNode;
}) {
  const markiert = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    // jsdom kennt `scrollIntoView` nicht.
    markiert.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [marke?.zeile]);
  return (
    // Fokussierbar, damit lange Zeilen auch ohne Zeiger scrollen.
    <code
      className={`${stile.block} ${stile[art]} ${fokus.ring}`}
      data-rollt-quer
      tabIndex={0}
    >
      {marke && typeof children === "string"
        ? children
            .trimEnd()
            .split(/\r?\n/)
            .map((text, i) => {
              const hier = i + 1 === marke.zeile;
              return (
                <span
                  key={i}
                  ref={hier ? markiert : undefined}
                  className={stile.zeile}
                  aria-current={hier ? "step" : undefined}
                >
                  {text}
                  {hier && marke.hinweis && (
                    <span className={stile.hinweis}>{marke.hinweis}</span>
                  )}
                  {UMBRUCH}
                </span>
              );
            })
        : children}
    </code>
  );
}

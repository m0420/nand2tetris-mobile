import { type ReactNode, useEffect, useRef } from "react";
import stile from "./code.module.css";
import fokus from "./fokus.module.css";
import { rueckeInsBild } from "./ins_bild";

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
  wort,
  children,
}: {
  art?: "code" | "digits";
  /** Die hervorgehobene Zeile eines Textes; sie rückt in den Ausschnitt. */
  marke?: Marke;
  /** Ein Bezeichner, der überall im Text hervorgehoben wird. */
  wort?: string;
  children: ReactNode;
}) {
  const markiert = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    rueckeInsBild(markiert.current);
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
        : wort && typeof children === "string"
          ? // Die Fundstellen stehen an den ungeraden Plätzen.
            children.split(new RegExp(`\\b(${wort})\\b`)).map((teil, i) =>
              i % 2 ? (
                <mark key={i} className={stile.wort}>
                  {teil}
                </mark>
              ) : (
                teil
              ),
            )
          : children}
    </code>
  );
}

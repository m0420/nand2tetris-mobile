import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { useBildschirmZustand } from "../zustand/bildschirm_zustand";
import stile from "./bildschirm.module.css";
import "./grund.css";

/**
 * Wurzel jedes Stapel-Bildschirms. Nur hier (und in der Tab-Leiste) stehen die
 * Safe Areas. `kopf` und `fuss` stehen fest, dazwischen wird gescrollt.
 */
export function Bildschirm({
  schluessel,
  kopf,
  fuss,
  randlos = false,
  children,
}: {
  /** Schlüssel des Bildschirms im Stapel; unter ihm bleibt die Position. */
  schluessel: string;
  kopf?: ReactNode;
  fuss?: ReactNode;
  /** Der Inhalt füllt die Fläche selbst, ohne Seitenabstand. */
  randlos?: boolean;
  children: ReactNode;
}) {
  const inhalt = useRef<HTMLElement>(null);
  const [position, merke] = useBildschirmZustand(`scroll/${schluessel}`, 0);
  const gemerkt = useRef(position);
  gemerkt.current = position;

  useLayoutEffect(() => {
    if (inhalt.current && schluessel) {
      inhalt.current.scrollTop = gemerkt.current;
    }
  }, [schluessel]);

  // Geht die Tastatur auf, rückt das Feld mit dem Fokus in den Ausschnitt.
  useEffect(() => {
    const sicht = window.visualViewport;
    if (!sicht) return;
    const zeige = () => {
      const feld = document.activeElement;
      if (feld !== inhalt.current && inhalt.current?.contains(feld)) {
        feld?.scrollIntoView({ block: "nearest" });
      }
    };
    sicht.addEventListener("resize", zeige);
    return () => sicht.removeEventListener("resize", zeige);
  }, []);

  return (
    <div className={stile.bildschirm}>
      {kopf}
      <main
        // Scrollfläche: ohne Zeiger nur mit Fokus zu bewegen.
        // biome-ignore lint/a11y/noNoninteractiveTabindex: siehe oben
        tabIndex={0}
        ref={inhalt}
        className={[
          stile.inhalt,
          randlos ? stile.randlos : "",
          fuss ? "" : stile.unten,
        ].join(" ")}
        onScroll={(ereignis) => merke(ereignis.currentTarget.scrollTop)}
      >
        {children}
      </main>
      {fuss}
    </div>
  );
}

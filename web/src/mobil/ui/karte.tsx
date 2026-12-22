import type { ReactNode } from "react";
import { signal } from "../../shell/feedback";
import fokus from "./fokus.module.css";
import stile from "./karte.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";

export type KartenArt =
  | "still"
  | "betont"
  | "hinweis"
  | "aktion"
  | "zeile"
  | "kachel"
  | "liste";

/**
 * Klasse und Marke einer Karte. Jede Fläche der App, die eine Karte ist,
 * nimmt sie hier: Rundung, Fläche und Innenabstand stehen nur in
 * `karte.module.css`. `druck` fügt Skalierung und Abdunkeln beim Antippen an.
 */
export function karteAttr(
  art: KartenArt,
  { druck = false, zusatz = "" }: { druck?: boolean; zusatz?: string } = {},
) {
  return {
    className: [stile.karte, stile[art], druck ? stile.druck : "", zusatz]
      .filter(Boolean)
      .join(" "),
    "data-karte": art,
  };
}

export function Karte({
  art = "still",
  schliessen,
  children,
}: {
  art?: KartenArt;
  /** Ein Kreuz oben rechts, mit Namen für VoiceOver. */
  schliessen?: { label: string; onDruck: () => void };
  children: ReactNode;
}) {
  return (
    <div
      {...karteAttr(art, { zusatz: schliessen ? stile.schliessbar : "" })}
      data-schliessbar={schliessen ? "" : undefined}
    >
      {children}
      {schliessen && (
        <button
          type="button"
          className={`${stile.schliessen} ${fokus.ring}`}
          aria-label={schliessen.label}
          onClick={() => {
            signal({ type: "press" });
            schliessen.onDruck();
          }}
        >
          <Symbol name="close" groesse="klein" />
        </button>
      )}
    </div>
  );
}

import type { ReactNode } from "react";
import { signal } from "../../shell/feedback";
import fokus from "./fokus.module.css";
import stile from "./karte.module.css";

export type KartenArt = "still" | "betont" | "hinweis";

export function Karte({
  art = "still",
  schliessen,
  children,
}: {
  art?: KartenArt;
  /** Ein × oben rechts, mit Namen für VoiceOver. */
  schliessen?: { label: string; onDruck: () => void };
  children: ReactNode;
}) {
  return (
    <div
      className={`${stile.karte} ${stile[art]} ${schliessen ? stile.schliessbar : ""}`}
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
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  );
}

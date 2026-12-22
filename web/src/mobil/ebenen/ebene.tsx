// Der gemeinsame Unterbau von Blatt und Modal: Eintrag im Stapel, Portal,
// Zurück-Wischen vom linken Rand. Was man sieht und schiebt, ist der Rahmen.
import {
  type CSSProperties,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { beruehrung } from "../theme/tokens.gen";
import { useBesitz } from "./besitz";
import styles from "./ebene.module.css";
import { ausloeser, SchichtContext } from "./ebenen_wurzel";
import type { GestenAusgang } from "./geste";
import type { Grund } from "./modell";
import { Rahmen } from "./rahmen";
import { ebenen } from "./speicher";
import { useGeste } from "./use_geste";
import { useVerdeckt } from "./use_verdeckt";

// Zurück-Wischen ohne Schwung zählt ab diesem Anteil der Breite (framework.md 6.3).
const ZURUECK_ANTEIL = 0.35;

export interface EbeneProps {
  /** Eindeutig in der App; dieselbe `id` öffnet nur einmal. */
  id: string;
  offen: boolean;
  /** Übersetzt, aus `t`; benennt die Ebene auch für VoiceOver. */
  titel: string;
  /** Der Stapel hat die Ebene geschlossen: `offen` auf `false` setzen. */
  onSchliessen: (grund: Grund) => void;
  erlaubtDarueber?: boolean;
  children?: ReactNode;
}

export function Ebene({
  art,
  id,
  offen,
  titel,
  onSchliessen,
  erlaubtDarueber = false,
  schliessKnopf = "fertig",
  modal = true,
  children,
}: EbeneProps & {
  art: "blatt" | "modal";
  modal?: boolean;
  schliessKnopf?: "fertig" | "abbrechen";
}) {
  useBesitz(
    id,
    offen,
    () => ({
      id,
      art,
      ausloeser: ausloeser(),
      erlaubtDarueber,
      sperrt: modal,
      dauerhaft: false,
    }),
    onSchliessen,
  );
  const schicht = useContext(SchichtContext);
  const stelle = useSyncExternalStore(ebenen.abonniere, () => {
    const { stapel } = ebenen.zustand();
    const i = stapel.findIndex((e) => e.id === id);
    if (i < 0) return "weg";
    return stapel.slice(i + 1).some((e) => e.sperrt) ? "gesperrt" : "frei";
  });
  // Ein Blatt steht über der Tastatur, nicht hinter ihr.
  const unten = `${useVerdeckt()}px`;
  const offenSeit = useRef(0);
  useLayoutEffect(() => {
    if (offen) offenSeit.current = performance.now();
  }, [offen]);

  const schliesse = (grund: Grund) =>
    ebenen.sende({ art: "schliessen", id, grund });

  const zurueck = useGeste(
    () => true,
    (ausgang: GestenAusgang) => {
      if (
        (ausgang.art === "wischen" && ausgang.richtung === "rechts") ||
        (ausgang.art === "loslassen" &&
          ausgang.dx > window.innerWidth * ZURUECK_ANTEIL)
      ) {
        schliesse("zurueck");
      }
    },
  );

  if (!offen || stelle === "weg" || !schicht) return null;
  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: der Tipp daneben; schließen lässt sich die Ebene auch mit ihrem Knopf
    // biome-ignore lint/a11y/useKeyWithClickEvents: siehe oben
    <div
      className={styles.ebene}
      data-ebene={id}
      data-art={art}
      data-modal={modal ? "" : undefined}
      style={{ "--tastatur-unten": unten } as CSSProperties}
      inert={stelle === "gesperrt"}
      onClickCapture={(ereignis) => {
        // Der zweite Tipp eines Doppeltipps auf den Öffner träfe schon die
        // Ebene und schlösse sie wieder. `detail` ist 0, wenn kein Zeiger
        // klickt.
        if (
          ereignis.detail > 0 &&
          performance.now() - offenSeit.current < beruehrung["double-tap"]
        ) {
          ereignis.stopPropagation();
          ereignis.preventDefault();
        }
      }}
      onClick={(ereignis) => {
        // React reicht auch Klicks aus Ebenen weiter, die im Inhalt stehen.
        const ziel = ereignis.target as Element;
        if (
          modal &&
          ereignis.currentTarget.contains(ziel) &&
          !ziel.closest("[data-flaeche], [data-kante]")
        ) {
          schliesse("abdeckung");
        }
      }}
    >
      <Rahmen
        art={art}
        modal={modal}
        titel={titel}
        schliessKnopf={schliessKnopf}
        onSchliessen={schliesse}
      >
        {children}
      </Rahmen>
      {modal && <div className={styles.kante} data-kante {...zurueck} />}
    </div>,
    schicht,
  );
}

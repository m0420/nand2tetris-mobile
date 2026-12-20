// Der gemeinsame Rahmen von Blatt und Modal: Abdeckung, Fläche mit Titel und
// Knopf, Wischen nach unten und vom linken Rand.
import { Trans } from "@lingui/react/macro";
import {
  type CSSProperties,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { beruehrung } from "../theme/tokens.gen";
import { useBesitz } from "./besitz";
import { schliesstBlatt } from "./blatt_stufen";
import styles from "./ebene.module.css";
import { ausloeser, SchichtContext } from "./ebenen_wurzel";
import type { GestenAusgang } from "./geste";
import type { Grund } from "./modell";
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
  const titelId = useId();
  // Ein Blatt steht über der Tastatur, nicht hinter ihr.
  const unten = `${useVerdeckt()}px`;
  const flaeche = useRef<HTMLDivElement>(null);
  const [zug, setZug] = useState(0);
  const offenSeit = useRef(0);
  useLayoutEffect(() => {
    if (offen) offenSeit.current = performance.now();
  }, [offen]);

  const schliesse = (grund: Grund) =>
    ebenen.sende({ art: "schliessen", id, grund });

  const geste = useGeste(
    (ziel) =>
      ziel.closest("[data-kante]") !== null ||
      (ziel.closest("[data-kopf]") !== null && !ziel.closest("button")),
    (ausgang: GestenAusgang, ziel) => {
      if (ziel.closest("[data-kante]")) {
        if (
          (ausgang.art === "wischen" && ausgang.richtung === "rechts") ||
          (ausgang.art === "loslassen" &&
            ausgang.dx > window.innerWidth * ZURUECK_ANTEIL)
        ) {
          schliesse("zurueck");
        }
        return;
      }
      if (ausgang.art === "ziehen") {
        setZug(Math.max(0, ausgang.dy));
        return;
      }
      setZug(0);
      if (schliesstBlatt(ausgang, flaeche.current?.offsetHeight ?? 0)) {
        schliesse("wischen");
      }
    },
  );

  if (!offen || stelle === "weg" || !schicht) return null;
  return createPortal(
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
    >
      {modal && (
        <div
          className={styles.abdeckung}
          data-abdeckung
          onClick={() => schliesse("abdeckung")}
        />
      )}
      <div
        ref={flaeche}
        className={styles.flaeche}
        role="dialog"
        aria-modal={modal || undefined}
        aria-labelledby={titelId}
        data-animiert
        style={zug ? { transform: `translateY(${zug}px)` } : undefined}
      >
        <div className={styles.kopf} data-kopf {...geste}>
          {art === "blatt" && <div className={styles.griff} />}
          {/* Kopfzeile wie eine Leiste: Die Schrift ist gedeckelt, sonst
              rutscht der Knopf bei AX-Größen aus dem Bild. */}
          <div className={styles.zeile} data-leiste>
            <h2 id={titelId} className={styles.titel} data-titel tabIndex={-1}>
              {titel}
            </h2>
            <button
              type="button"
              className={styles.knopf}
              onClick={() => schliesse("knopf")}
            >
              {schliessKnopf === "fertig" ? (
                <Trans>Done</Trans>
              ) : (
                <Trans>Cancel</Trans>
              )}
            </button>
          </div>
        </div>
        {/* Scrollfläche: ohne Zeiger nur mit Fokus zu bewegen. */}
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: siehe oben */}
        <div className={styles.inhalt} tabIndex={0}>
          {children}
        </div>
      </div>
      {modal && <div className={styles.kante} data-kante {...geste} />}
    </div>,
    schicht,
  );
}

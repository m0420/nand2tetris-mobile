import { t } from "@lingui/core/macro";
import {
  type ReactNode,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useBesitz } from "./besitz";
import styles from "./blatt.module.css";
import {
  type BlattZustand,
  blattReducer,
  naechsteStufe,
  STUFEN,
  type Stufe,
} from "./blatt_stufen";
import { Ebene, type EbeneProps } from "./ebene";
import type { GestenAusgang } from "./geste";
import { ebenen } from "./speicher";
import { useGeste } from "./use_geste";

/**
 * Blatt von unten; sperrt die Seite wie ein Modal. Mit `modal={false}` bleibt
 * es in niedriger Höhe über der Seite, die bedienbar bleibt, und geht nur über
 * „Fertig“ oder den Griff zu.
 */
export function Blatt(props: EbeneProps & { modal?: boolean }) {
  return <Ebene {...props} art="blatt" />;
}

/**
 * Das dauerhafte Blatt der Werkbank: liegt in der Seite, sperrt nichts, hat die
 * Stufen klein, mittel und groß. Von außen ansteuern mit
 * `ebenen.sende({ art: "stufe", id, stufe })`.
 */
export function DauerBlatt({
  id,
  titel,
  anfang = "klein",
  children,
}: {
  id: string;
  titel: string;
  anfang?: Stufe;
  children?: ReactNode;
}) {
  useBesitz(id, true, () => ({
    id,
    art: "blatt",
    stufe: anfang,
    ausloeser: null,
    erlaubtDarueber: false,
    sperrt: false,
    dauerhaft: true,
  }));
  const stufe = useSyncExternalStore(
    ebenen.abonniere,
    () => ebenen.zustand().stapel.find((e) => e.id === id)?.stufe ?? anfang,
  );
  const titelId = useId();
  const blatt = useRef<HTMLElement>(null);
  // Während des Ziehens: Höhe beim Start und Weg des Fingers.
  const [zug, setZug] = useState<{ hoehe: number; dy: number } | null>(null);
  const beginn = useRef({ hoehe: 0, gezogen: false });

  const setze = (neu: Stufe) => ebenen.sende({ art: "stufe", id, stufe: neu });

  const hoehen = () => {
    const hoehe = (s: Stufe) =>
      blatt.current?.querySelector<HTMLElement>(`[data-mass="${s}"]`)
        ?.offsetHeight ?? 0;
    return {
      klein: hoehe("klein"),
      mittel: hoehe("mittel"),
      gross: hoehe("gross"),
    };
  };

  const geste = useGeste(
    (ziel) => {
      const am =
        ziel.closest("[data-kopf]") !== null &&
        (!ziel.closest("button") || ziel.closest("[data-griff]") !== null);
      if (am) {
        beginn.current = {
          hoehe: blatt.current?.offsetHeight ?? 0,
          gezogen: false,
        };
      }
      return am;
    },
    (ausgang: GestenAusgang) => {
      if (ausgang.art === "tippen" || ausgang.art === "langerDruck") return;
      if (ausgang.art === "ziehen") {
        beginn.current.gezogen = true;
        setZug({ hoehe: beginn.current.hoehe, dy: ausgang.dy });
        return;
      }
      setZug(null);
      const vorher: BlattZustand = { art: stufe };
      const neu = blattReducer(
        vorher,
        ausgang.art === "abbruch"
          ? { art: "abbruch" }
          : ausgang.art === "wischen" &&
              (ausgang.richtung === "hoch" || ausgang.richtung === "runter")
            ? { art: "wischen", richtung: ausgang.richtung }
            : { art: "loslassen", dy: ausgang.dy, hoehen: hoehen() },
      );
      if (neu.art !== "ziehend") setze(neu.art);
    },
  );

  return (
    <section
      ref={blatt}
      className={styles.blatt}
      aria-labelledby={titelId}
      data-stufe={stufe}
      data-ziehend={zug ? "" : undefined}
      data-animiert
      style={zug ? { height: zug.hoehe - zug.dy } : undefined}
    >
      <div className={styles.kopf} data-kopf {...geste}>
        <button
          type="button"
          className={styles.griffKnopf}
          data-griff
          aria-label={t`Resize sheet`}
          onClick={() => {
            // Nach dem Ziehen kommt noch ein Klick; er zählt nicht.
            if (!beginn.current.gezogen) setze(naechsteStufe(stufe));
            beginn.current.gezogen = false;
          }}
        >
          <span className={styles.griff} />
        </button>
        <h2 id={titelId} className={styles.titel}>
          {titel}
        </h2>
      </div>
      {/* Scrollfläche: ohne Zeiger nur mit Fokus zu bewegen. */}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: siehe oben */}
      <div className={styles.inhalt} tabIndex={0}>
        {children}
      </div>
      {STUFEN.map((s) => (
        <span key={s} className={styles.mass} data-mass={s} />
      ))}
    </section>
  );
}

import { t } from "@lingui/core/macro";
import {
  type CSSProperties,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { dauer } from "../theme/bewegung";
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
export function Blatt(
  props: EbeneProps & {
    modal?: boolean;
    /** „Abbrechen“, wo der Inhalt selbst bestätigt. */
    schliessKnopf?: "fertig" | "abbrechen";
  },
) {
  return <Ebene {...props} art="blatt" />;
}

/**
 * Das dauerhafte Blatt der Werkbank: liegt in der Seite, sperrt nichts, hat die
 * Stufen klein, mittel und groß. Von außen ansteuern mit
 * `ebenen.sende({ art: "stufe", id, stufe })`. An seiner Stelle im Fluss hält
 * ein Platzhalter den Raum frei, den es verdeckt, höchstens bis „mittel“.
 */
export function DauerBlatt({
  id,
  titel,
  anfang = "klein",
  kopf,
  verborgen = false,
  children,
}: {
  id: string;
  titel: string;
  anfang?: Stufe;
  /** Zeile unter dem Griff statt der Überschrift. */
  kopf?: ReactNode;
  /** Fokus-Modus oder offene Tastatur. */
  verborgen?: boolean;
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
  // Die Stufe „klein“ richtet sich nach der Höhe des Kopfs.
  const kopfzeile = useRef<HTMLDivElement>(null);
  const [kopfHoehe, setKopfHoehe] = useState(0);
  // Vor dem ersten Bild, sonst springt die Seite darüber.
  useLayoutEffect(() => {
    const element = kopfzeile.current;
    if (!element || !window.ResizeObserver) return;
    setKopfHoehe(element.offsetHeight);
    const beobachter = new ResizeObserver(() =>
      setKopfHoehe(element.offsetHeight),
    );
    beobachter.observe(element);
    return () => beobachter.disconnect();
  }, []);

  // Ändert sich die Höhe durch eine Stufe oder das Loslassen, gleitet das Blatt
  // von seiner alten Lage in die neue, per transform und nie per height (R3).
  const lage = useRef({ hoehe: 0, stufe, zog: false });
  useLayoutEffect(() => {
    const element = blatt.current;
    if (!element) return;
    const alt = lage.current;
    const hoehe = element.offsetHeight;
    const wechselt = alt.stufe !== stufe || (alt.zog && !zug);
    lage.current = { hoehe, stufe, zog: zug !== null };
    const ms = dauer("sheet");
    if (!wechselt || !alt.hoehe || alt.hoehe === hoehe || !ms) return;
    element.animate?.(
      [
        { transform: `translateY(${hoehe - alt.hoehe}px)` },
        { transform: "translateY(0)" },
      ],
      {
        duration: ms,
        easing:
          getComputedStyle(element)
            .getPropertyValue("--kurve-ease-out")
            .trim() || "ease-out",
      },
    );
  });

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

  const masse = { "--kopf-hoehe": `${kopfHoehe}px` } as CSSProperties;

  return (
    <>
      <div
        className={styles.platz}
        data-stufe={stufe}
        hidden={verborgen}
        style={masse}
      />
      <section
        ref={blatt}
        className={styles.blatt}
        aria-label={kopf ? titel : undefined}
        aria-labelledby={kopf ? undefined : titelId}
        data-stufe={stufe}
        data-ziehend={zug ? "" : undefined}
        data-animiert
        hidden={verborgen}
        style={zug ? { ...masse, height: zug.hoehe - zug.dy } : masse}
      >
        <div ref={kopfzeile} className={styles.kopf} data-kopf {...geste}>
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
          {kopf ?? (
            <h2 id={titelId} className={styles.titel}>
              {titel}
            </h2>
          )}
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
    </>
  );
}

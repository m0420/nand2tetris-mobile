import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { GestenAusgang } from "../ebenen/geste";
import { useGeste } from "../ebenen/use_geste";
import { dauer } from "../theme/bewegung";
import stile from "./bildschirm_stapel.module.css";
import "./grund.css";

export interface Schicht {
  schluessel: string;
  /** Unter dem Bildschirm steht die Tab-Leiste; sonst deckt er sie zu. */
  mitLeiste: boolean;
  /** `sichtbar`: der Bildschirm liegt oben oder geht gerade. */
  inhalt: (sichtbar: boolean) => ReactNode;
}

// Zurück-Wischen ohne Schwung zählt ab diesem Anteil der Breite (framework.md 6.3).
const ZURUECK_ANTEIL = 0.35;
// So weit weicht der untere Bildschirm nach links aus, wie in iOS.
const AUSWEICHEN = 0.3;

const LINKS = `translateX(${-AUSWEICHEN * 100}%)`;
const MITTE = "translateX(0)";
const RECHTS = "translateX(100%)";

/** Schiebt, oder überblendet unter reduzierter Bewegung (framework.md 6.3). */
function bewege(
  element: HTMLElement | undefined,
  bilder: Keyframe[],
  dann?: () => void,
): Animation | undefined {
  const ms = dauer("ui") || dauer("tap");
  if (!element?.animate || !ms) {
    dann?.();
    return undefined;
  }
  const easing =
    getComputedStyle(element).getPropertyValue("--kurve-ease-out").trim() ||
    "ease-out";
  const animation = element.animate(bilder, {
    duration: ms,
    easing,
    // Der gehende Bildschirm springt am Ende nicht zurück.
    fill: "forwards",
  });
  animation.onfinish = () => {
    animation.cancel();
    dann?.();
  };
  return animation;
}

const schieben = () => dauer("ui") > 0;

interface Wechsel {
  art: "hinein" | "zurueck";
  /** Beim Zurück bleibt der alte Bildschirm, bis er draußen ist. */
  geht?: Schicht;
  /** Der Bildschirm, der beim Hinein verdeckt wird. */
  darunter: string;
}

interface Stand {
  aktiv: string;
  schichten: readonly Schicht[];
  wechsel: Wechsel | null;
}

const gleich = (a: readonly Schicht[], b: readonly Schicht[]) =>
  a.length === b.length &&
  a.every((schicht, i) => schicht.schluessel === b[i].schluessel);

function wechselVon(
  vorher: readonly Schicht[],
  jetzt: readonly Schicht[],
): Wechsel | null {
  const alt = vorher.at(-1);
  const neu = jetzt.at(-1);
  if (!alt || !neu || alt.schluessel === neu.schluessel) return null;
  if (jetzt.some((s) => s.schluessel === alt.schluessel)) {
    return { art: "hinein", darunter: alt.schluessel };
  }
  return vorher.some((s) => s.schluessel === neu.schluessel)
    ? { art: "zurueck", geht: alt, darunter: neu.schluessel }
    : null;
}

/**
 * Die Bildschirme aller Tabs mit der Tab-Leiste darunter. Jeder bleibt
 * montiert; bedienbar ist nur der oberste des aktiven Tabs.
 */
export function BildschirmStapel<Id extends string>({
  stapel,
  aktiv,
  leiste,
  onZurueck,
}: {
  /** Je Tab unten zuerst, nie leer. */
  stapel: Record<Id, readonly Schicht[]>;
  aktiv: NoInfer<Id>;
  leiste: ReactNode;
  /** Zurück-Wischen vom linken Rand. */
  onZurueck: () => void;
}) {
  const schichten = stapel[aktiv];
  const [stand, setStand] = useState<Stand>({
    aktiv,
    schichten,
    wechsel: null,
  });
  // Der weggewischte Bildschirm ist schon draußen und geht nicht noch einmal.
  const [gewischt, setGewischt] = useState<string>();
  // Weg des Fingers beim Zurück-Wischen; `null` in Ruhe.
  const [zug, setZug] = useState<number | null>(null);

  let { wechsel } = stand;
  if (stand.aktiv !== aktiv || !gleich(stand.schichten, schichten)) {
    wechsel =
      stand.aktiv === aktiv ? wechselVon(stand.schichten, schichten) : null;
    if (wechsel?.geht && wechsel.geht.schluessel === gewischt) wechsel = null;
    setStand({ aktiv, schichten, wechsel });
    setGewischt(undefined);
    setZug(null);
  }

  const oben = schichten[schichten.length - 1];
  const unten = schichten.at(-2);
  const knoten = useRef(new Map<string, HTMLDivElement>());
  const fokus = useRef(new Map<string, HTMLElement>());

  useLayoutEffect(() => {
    if (!wechsel) return;
    const fertig = () => setStand((s) => ({ ...s, wechsel: null }));
    const element = knoten.current.get(`${aktiv}/${oben.schluessel}`);
    const zweites = knoten.current.get(`${aktiv}/${wechsel.darunter}`);
    const laufende: (Animation | undefined)[] = [];
    if (wechsel.art === "hinein") {
      laufende.push(
        bewege(
          element,
          schieben()
            ? [{ transform: RECHTS }, { transform: MITTE }]
            : [{ opacity: 0 }, { opacity: 1 }],
          fertig,
        ),
      );
      if (schieben()) {
        laufende.push(
          bewege(zweites, [{ transform: MITTE }, { transform: LINKS }]),
        );
      }
    } else {
      const geht = knoten.current.get(`${aktiv}/${wechsel.geht?.schluessel}`);
      laufende.push(
        bewege(
          geht,
          schieben()
            ? [{ transform: MITTE }, { transform: RECHTS }]
            : [{ opacity: 1 }, { opacity: 0 }],
          fertig,
        ),
      );
      if (schieben()) {
        laufende.push(
          bewege(element, [{ transform: LINKS }, { transform: MITTE }]),
        );
      }
    }
    // Der Fokus folgt auf den neuen Bildschirm, zurück auf den Auslöser.
    const merkt = fokus.current.get(`${aktiv}/${oben.schluessel}`);
    (merkt?.isConnected ? merkt : element)?.focus({ preventScroll: true });
    return () => {
      for (const animation of laufende) animation?.cancel();
    };
  }, [wechsel, aktiv, oben.schluessel]);

  const geste = useGeste(
    () => true,
    (ausgang: GestenAusgang) => {
      if (ausgang.art === "ziehen") {
        setZug(Math.max(0, ausgang.dx));
        return;
      }
      const element = knoten.current.get(`${aktiv}/${oben.schluessel}`);
      const darunter = knoten.current.get(`${aktiv}/${unten?.schluessel}`);
      const breite = element?.offsetWidth ?? 0;
      const zurueck =
        (ausgang.art === "wischen" && ausgang.richtung === "rechts") ||
        (ausgang.art === "loslassen" && ausgang.dx > breite * ZURUECK_ANTEIL);
      if (!zurueck) {
        setZug(null);
        return;
      }
      const von = zug ?? 0;
      bewege(darunter, [
        { transform: darunter?.style.transform || LINKS },
        { transform: MITTE },
      ]);
      bewege(
        element,
        [{ transform: `translateX(${von}px)` }, { transform: RECHTS }],
        () => {
          setGewischt(oben.schluessel);
          setZug(null);
          onZurueck();
        },
      );
      setZug(breite);
    },
  );

  /** Wie weit der untere Bildschirm beim Ziehen noch ausweicht. */
  const rest = () => {
    const breite = knoten.current.get(
      `${aktiv}/${oben.schluessel}`,
    )?.offsetWidth;
    return breite ? Math.max(0, 1 - (zug ?? 0) / breite) : 1;
  };

  return (
    <div className={stile.flaeche}>
      {(Object.keys(stapel) as Id[]).map((tab) => {
        const geht = tab === aktiv ? wechsel?.geht : undefined;
        return [...stapel[tab], ...(geht ? [geht] : [])].map((schicht) => {
          const schluessel = `${tab}/${schicht.schluessel}`;
          const istOben =
            tab === aktiv && schicht.schluessel === oben.schluessel;
          const istGehend = schicht === geht;
          const istDarunter =
            tab === aktiv &&
            (zug !== null
              ? schicht.schluessel === unten?.schluessel
              : wechsel?.art === "hinein" &&
                schicht.schluessel === wechsel.darunter);
          const transform =
            zug === null
              ? undefined
              : istOben
                ? `translateX(${zug}px)`
                : istDarunter
                  ? `translateX(${-AUSWEICHEN * 100 * rest()}%)`
                  : undefined;
          return (
            <div
              key={schluessel}
              ref={(element) => {
                if (!element) return;
                knoten.current.set(schluessel, element);
                return () => {
                  knoten.current.delete(schluessel);
                };
              }}
              className={[
                stile.schicht,
                schicht.mitLeiste ? stile.mitLeiste : stile.deckt,
                istOben || istGehend || istDarunter ? "" : stile.verdeckt,
              ].join(" ")}
              style={{ transform }}
              data-schicht={schicht.schluessel}
              data-oben={istOben ? "" : undefined}
              inert={!istOben}
              tabIndex={-1}
              onFocusCapture={(ereignis) => {
                if (ereignis.target !== ereignis.currentTarget) {
                  fokus.current.set(schluessel, ereignis.target);
                }
              }}
              // iOS fokussiert Knöpfe beim Tippen nicht.
              onClickCapture={(ereignis) => {
                const knopf = (ereignis.target as Element).closest("button");
                if (knopf) fokus.current.set(schluessel, knopf);
              }}
            >
              {schicht.inhalt(istOben || istGehend)}
              {istOben && unten && <div className={stile.kante} {...geste} />}
            </div>
          );
        });
      })}
      <div
        className={stile.leiste}
        inert={!oben.mitLeiste}
        // Ein Bildschirm ohne Tab-Leiste liegt mit Absicht über ihr.
        data-ueberlagert={oben.mitLeiste ? undefined : ""}
      >
        {leiste}
      </div>
    </div>
  );
}

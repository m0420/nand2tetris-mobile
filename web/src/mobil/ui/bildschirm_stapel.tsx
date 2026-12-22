import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { GestenAusgang } from "../ebenen/geste";
import { gleite } from "../ebenen/gleiten";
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

/**
 * Schiebt, oder überblendet unter reduzierter Bewegung (framework.md 6.3, R6).
 * `ueberblenden` ist die feste Überblendung von 150 ms, die auch dort bleibt.
 */
function bewege(
  element: HTMLElement | undefined,
  bilder: Keyframe[],
  dann?: () => void,
  ueberblenden = false,
): Animation | undefined {
  const ms = ueberblenden ? dauer("fade") : dauer("ui") || dauer("fade");
  if (!element?.animate || !ms) {
    dann?.();
    return undefined;
  }
  const easing = ueberblenden
    ? "linear"
    : getComputedStyle(element).getPropertyValue("--kurve-ease-out").trim() ||
      "ease-out";
  const animation = element.animate(bilder, {
    duration: ms,
    easing,
    // Bis zum Ende steht der Bildschirm, wo die Animation ihn hinführt.
    fill: "forwards",
  });
  animation.onfinish = () => {
    // R5: Erst setzt React die Endlage (der gehende Bildschirm ist danach
    // ausgehängt), dann erst fällt die Animation weg. Sonst stünde er für einen
    // Frame wieder voll im Bild.
    if (dann) flushSync(dann);
    animation.cancel();
  };
  return animation;
}

const schieben = () => dauer("ui") > 0;

interface Wechsel {
  /** `blende`: Tab-, Kapitel- und Ersatzwechsel, 150 ms Überblendung über dem alten. */
  art: "hinein" | "zurueck" | "blende";
  /** Beim Zurück und beim Ersetzen bleibt der alte Bildschirm, bis er draußen ist. */
  geht?: Schicht;
  /** Der Bildschirm, der beim Hinein verdeckt wird. */
  darunter: string;
  /** Der Tab des Bildschirms darunter, wenn er nicht der aktive ist. */
  darunterTab?: string;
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
    : { art: "blende", geht: alt, darunter: alt.schluessel };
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

  let { wechsel } = stand;
  if (stand.aktiv !== aktiv || !gleich(stand.schichten, schichten)) {
    const alt = stand.schichten.at(-1);
    wechsel =
      stand.aktiv === aktiv
        ? wechselVon(stand.schichten, schichten)
        : alt
          ? {
              art: "blende",
              darunter: alt.schluessel,
              darunterTab: stand.aktiv,
            }
          : null;
    if (wechsel?.geht && wechsel.geht.schluessel === gewischt) wechsel = null;
    setStand({ aktiv, schichten, wechsel });
    setGewischt(undefined);
  }

  const oben = schichten[schichten.length - 1];
  const unten = schichten.at(-2);
  const knoten = useRef(new Map<string, HTMLDivElement>());
  const fokus = useRef(new Map<string, HTMLElement>());
  // Weg des Fingers beim Zurück-Wischen; `null` in Ruhe. Die Lage steht direkt
  // an den Elementen, nie im Zustand: Ein Zug rendert nichts (S24).
  const zug = useRef<number>(null);

  /** Nimmt den Bildschirmen, was der Zug an sie geschrieben hat. */
  const raeume = () => {
    zug.current = null;
    for (const element of knoten.current.values()) {
      element.style.transform = "";
      delete element.dataset.gezogen;
    }
  };

  // Wechselt der Stapel mitten im Zug, bleibt nichts verschoben stehen.
  useLayoutEffect(raeume, [aktiv, oben.schluessel]);

  useLayoutEffect(() => {
    if (!wechsel) return;
    const fertig = () => setStand((s) => ({ ...s, wechsel: null }));
    const element = knoten.current.get(`${aktiv}/${oben.schluessel}`);
    const zweites = knoten.current.get(`${aktiv}/${wechsel.darunter}`);
    const laufende: (Animation | undefined)[] = [];
    if (wechsel.art === "blende") {
      // Der neue Bildschirm blendet über den alten, der bis zum Ende voll steht:
      // nie ein Frame mit Papier oder Hintergrund dazwischen.
      laufende.push(
        bewege(element, [{ opacity: 0 }, { opacity: 1 }], fertig, true),
      );
    } else if (wechsel.art === "hinein") {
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
    // Der Fokus folgt auf den neuen Bildschirm, zurück auf den Auslöser. Ein
    // Tabwechsel lässt ihn auf dem Tab.
    if (!wechsel.darunterTab) {
      const merkt = fokus.current.get(`${aktiv}/${oben.schluessel}`);
      (merkt?.isConnected ? merkt : element)?.focus({ preventScroll: true });
    }
    return () => {
      for (const animation of laufende) animation?.cancel();
    };
  }, [wechsel, aktiv, oben.schluessel]);

  const geste = useGeste(
    () => true,
    (ausgang: GestenAusgang) => {
      const element = knoten.current.get(`${aktiv}/${oben.schluessel}`);
      const darunter = knoten.current.get(`${aktiv}/${unten?.schluessel}`);
      if (!element || !darunter) return;
      const breite = element.offsetWidth;
      /** Wo der untere Bildschirm steht, wenn der obere um `x` gezogen ist. */
      const ausgewichen = (x: number) => -AUSWEICHEN * Math.max(0, breite - x);

      if (ausgang.art === "ziehen") {
        // Ein Zurückgleiten von eben läge über dem Finger.
        if (zug.current === null) {
          for (const e of [element, darunter]) {
            for (const animation of e.getAnimations?.() ?? []) {
              animation.cancel();
            }
          }
        }
        const x = Math.max(0, ausgang.dx);
        zug.current = x;
        element.style.transform = `translateX(${x}px)`;
        darunter.style.transform = `translateX(${ausgewichen(x)}px)`;
        darunter.dataset.gezogen = "";
        return;
      }
      const von = zug.current;
      const zurueck =
        (ausgang.art === "wischen" && ausgang.richtung === "rechts") ||
        (ausgang.art === "loslassen" && ausgang.dx > breite * ZURUECK_ANTEIL);
      if (!zurueck) {
        if (von === null) return;
        zug.current = null;
        element.style.transform = "";
        gleite(element, von, 0, "ease-in-out", undefined, "X");
        // Der untere bleibt sichtbar, bis er wieder an seinem Platz ist.
        gleite(
          darunter,
          ausgewichen(von),
          ausgewichen(0),
          "ease-in-out",
          () => {
            // Erst verdecken, dann fällt die gehaltene Endlage weg (R5).
            delete darunter.dataset.gezogen;
            darunter.style.transform = "";
            for (const animation of darunter.getAnimations?.() ?? []) {
              animation.cancel();
            }
          },
          "X",
        );
        return;
      }
      bewege(darunter, [
        { transform: darunter.style.transform || LINKS },
        { transform: MITTE },
      ]);
      // Die Endlage steht schon darunter, die Animation liegt darüber.
      element.style.transform = `translateX(${breite}px)`;
      bewege(
        element,
        [{ transform: `translateX(${von ?? 0}px)` }, { transform: RECHTS }],
        () => {
          setGewischt(oben.schluessel);
          onZurueck();
          // Führt Zurück nicht vom Bildschirm weg, steht er wieder da.
          raeume();
        },
      );
    },
  );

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
            wechsel !== null &&
            wechsel.art !== "zurueck" &&
            tab === (wechsel.darunterTab ?? aktiv) &&
            schicht.schluessel === wechsel.darunter;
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
                istOben && wechsel?.art === "blende" ? stile.ueber : "",
                istOben || istGehend || istDarunter ? "" : stile.verdeckt,
              ].join(" ")}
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

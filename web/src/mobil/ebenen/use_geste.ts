import {
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { beruehrung } from "../theme/tokens.gen";
import {
  type GestenAusgang,
  type GestenEreignis,
  gesteReducer,
  RUHEND,
} from "./geste";
import "./langdruck.css";

/** So lange nach dem Loslassen gilt ein Klick noch dem langen Druck. */
export const KLICK_FENSTER = 400;

/**
 * Nach einem langen Druck schickt WebKit beim Loslassen noch einen Klick. Die
 * Sperre schluckt genau den, am Fenster in der Capture-Phase und damit vor allen
 * Handlern. Ein neuer erster Finger oder KLICK_FENSTER nach dem Loslassen hebt
 * sie auf, damit kein echter Klick verloren geht. Liefert das Aufheben.
 */
function sperreKlick(element: Element, losgelassen: boolean) {
  const abbruch = new AbortController();
  const wie = { capture: true, signal: abbruch.signal };
  let frist: ReturnType<typeof setTimeout> | undefined;
  const hebeAuf = () => {
    clearTimeout(frist);
    abbruch.abort();
  };
  const warte = () => {
    frist ??= setTimeout(hebeAuf, KLICK_FENSTER);
  };
  // Nicht an den Handlern des Elements: Es kann vor dem Loslassen verschwinden.
  const ende = (e: globalThis.PointerEvent) => {
    if (e.isPrimary) warte();
  };
  window.addEventListener("pointerup", ende, wie);
  window.addEventListener("pointercancel", ende, wie);
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.isPrimary) hebeAuf();
    },
    wie,
  );
  window.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Node) || !element.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      hebeAuf();
    },
    wie,
  );
  if (losgelassen) warte();
  return hebeAuf;
}

/**
 * Zeigerereignisse eines Elements durch den Gestenreducer. `beginnt` entscheidet
 * am Druckpunkt, ob hier überhaupt eine Geste startet. `touch-action` des
 * Elements muss im CSS stehen, sonst bricht WebKit das Ziehen ab.
 *
 * Das Ergebnis gehört an die Elemente, auf denen gedrückt wird: Nach einem
 * langen Druck kommt dort kein Klick an, und iOS zeigt weder Callout noch
 * Textauswahl (langdruck.css). Jeder lange Druck läuft über diesen Hook (S15).
 */
export function useGeste(
  beginnt: (ziel: Element) => boolean,
  erkannt: (ausgang: GestenAusgang, ziel: Element) => void,
) {
  const zustand = useRef(RUHEND);
  const ziel = useRef<Element | null>(null);
  // Das Element mit den Handlern; auf ihm wird der Klick gesperrt.
  const traeger = useRef<Element | null>(null);
  const sperre = useRef<() => void>(undefined);
  // Der Zeitgeber feuert nach späteren Renders, er braucht den neuesten Rückruf.
  const rueckruf = useRef(erkannt);
  useLayoutEffect(() => {
    rueckruf.current = erkannt;
  });
  const uhr = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(uhr.current);
      sperre.current?.();
    },
    [],
  );

  const sende = (ereignis: GestenEreignis) => {
    zustand.current = gesteReducer(zustand.current, ereignis);
    const { art, ausgang } = zustand.current;
    // Nur solange der Finger still drückt, kann es ein langer Druck werden.
    if (art !== "gedrueckt") clearTimeout(uhr.current);
    if (ausgang?.art === "langerDruck" && traeger.current) {
      sperre.current?.();
      sperre.current = sperreKlick(traeger.current, ereignis.art === "up");
    }
    if (ausgang && ziel.current) rueckruf.current(ausgang, ziel.current);
  };
  const punkt = (art: "down" | "move" | "up", e: PointerEvent) => {
    if (!e.isPrimary) return;
    sende({ art, x: e.clientX, y: e.clientY, zeit: e.timeStamp });
  };

  return {
    "data-langdruck": "",
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onPointerDown(e: PointerEvent) {
      if (!e.isPrimary || !(e.target instanceof Element)) return;
      if (!beginnt(e.target)) return;
      ziel.current = e.target;
      traeger.current = e.currentTarget;
      // Sonst reißt das Ziehen ab, sobald der Zeiger das Element verlässt; bei
      // Berührung tut WebKit das von selbst, bei Maus und Stift nicht. Am Ziel,
      // nicht am Handler, damit der Klick beim Knopf bleibt.
      e.target.setPointerCapture?.(e.pointerId);
      // Ein neuer erster Finger: Ein früherer Druck ist vorbei, auch wenn sein
      // Ende nie ankam, weil sein Element verschwunden ist.
      zustand.current = RUHEND;
      clearTimeout(uhr.current);
      punkt("down", e);
      const dauer = beruehrung["long-press"];
      const zeit = e.timeStamp + dauer;
      uhr.current = setTimeout(() => sende({ art: "zeit", zeit }), dauer);
    },
    onPointerMove: (e: PointerEvent) => punkt("move", e),
    onPointerUp: (e: PointerEvent) => punkt("up", e),
    onPointerCancel: () => sende({ art: "cancel" }),
  };
}

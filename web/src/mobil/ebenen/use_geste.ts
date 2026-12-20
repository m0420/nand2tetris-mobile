import { type PointerEvent, useEffect, useLayoutEffect, useRef } from "react";
import { beruehrung } from "../theme/tokens.gen";
import {
  type GestenAusgang,
  type GestenEreignis,
  gesteReducer,
  RUHEND,
} from "./geste";

/**
 * Zeigerereignisse eines Elements durch den Gestenreducer. `beginnt` entscheidet
 * am Druckpunkt, ob hier überhaupt eine Geste startet. `touch-action` des
 * Elements muss im CSS stehen, sonst bricht WebKit das Ziehen ab.
 */
export function useGeste(
  beginnt: (ziel: Element) => boolean,
  erkannt: (ausgang: GestenAusgang, ziel: Element) => void,
) {
  const zustand = useRef(RUHEND);
  const ziel = useRef<Element | null>(null);
  // Der Zeitgeber feuert nach späteren Renders, er braucht den neuesten Rückruf.
  const rueckruf = useRef(erkannt);
  useLayoutEffect(() => {
    rueckruf.current = erkannt;
  });
  const uhr = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(uhr.current), []);

  const sende = (ereignis: GestenEreignis) => {
    zustand.current = gesteReducer(zustand.current, ereignis);
    const { art, ausgang } = zustand.current;
    // Nur solange der Finger still drückt, kann es ein langer Druck werden.
    if (art !== "gedrueckt") clearTimeout(uhr.current);
    if (ausgang && ziel.current) rueckruf.current(ausgang, ziel.current);
  };
  const punkt = (art: "down" | "move" | "up", e: PointerEvent) => {
    if (!e.isPrimary) return;
    sende({ art, x: e.clientX, y: e.clientY, zeit: e.timeStamp });
  };

  return {
    onPointerDown(e: PointerEvent) {
      if (!e.isPrimary || !(e.target instanceof Element)) return;
      if (!beginnt(e.target)) return;
      ziel.current = e.target;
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

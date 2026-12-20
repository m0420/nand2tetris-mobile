import { type PointerEvent, useRef } from "react";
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

  const sende = (ereignis: GestenEreignis) => {
    zustand.current = gesteReducer(zustand.current, ereignis);
    const { ausgang } = zustand.current;
    if (ausgang && ziel.current) erkannt(ausgang, ziel.current);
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
      punkt("down", e);
    },
    onPointerMove: (e: PointerEvent) => punkt("move", e),
    onPointerUp: (e: PointerEvent) => punkt("up", e),
    onPointerCancel: () => sende({ art: "cancel" }),
  };
}

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useReducer,
  useRef,
} from "react";

const ORDNER = "/mobil/bildschirm/";

function lies<T>(pfad: string, anfang: T): T {
  const text = localStorage.getItem(pfad);
  if (text === null) return anfang;
  try {
    return JSON.parse(text) as T;
  } catch {
    return anfang;
  }
}

function schreibe(pfad: string, wert: unknown): void {
  try {
    localStorage.setItem(pfad, JSON.stringify(wert));
  } catch {
    // Speicher voll: Der Wert gilt weiter, nur nicht über den Neustart hinaus.
  }
}

/** Liest einen gemerkten Wert, ohne ihn zu abonnieren. */
export const liesBildschirmZustand = <T>(schluessel: string, anfang: T): T =>
  lies(ORDNER + schluessel, anfang);

/** Merkt einen Wert, ohne zu rendern, etwa die Rollstellung je Rollschritt. */
export const merkeBildschirmZustand = (schluessel: string, wert: unknown) =>
  schreibe(ORDNER + schluessel, wert);

/**
 * Wie `useState`, aber der Wert übersteht einen Neustart der App. Er wird schon
 * beim Setzen geschrieben, nicht erst beim Rendern: Der Bildschirm kann im
 * selben Schritt verschwinden, und iOS kann die App jederzeit beenden.
 */
export function useBildschirmZustand<T>(
  schluessel: string,
  anfang: T,
): [T, Dispatch<SetStateAction<T>>] {
  const pfad = ORDNER + schluessel;
  const ref = useRef<{ pfad: string; wert: T }>(null);
  if (ref.current?.pfad !== pfad) {
    ref.current = { pfad, wert: lies(pfad, anfang) };
  }
  // Ein Setzer, der nach einem Schlüsselwechsel noch läuft, trifft seinen
  // alten Eintrag.
  const eintrag = ref.current;
  const [, zeichneNeu] = useReducer((n: number) => n + 1, 0);

  const setze = useCallback(
    (neu: SetStateAction<T>) => {
      const wert =
        typeof neu === "function" ? (neu as (alt: T) => T)(eintrag.wert) : neu;
      if (Object.is(wert, eintrag.wert)) return;
      eintrag.wert = wert;
      schreibe(eintrag.pfad, wert);
      zeichneNeu();
    },
    [eintrag],
  );

  return [eintrag.wert, setze];
}

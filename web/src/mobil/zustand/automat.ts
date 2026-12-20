import { type Dispatch, useReducer } from "react";

/**
 * Ein Ablauf als reine Funktion über einem vereinigten Typ von Zuständen
 * (docs/architektur/framework.md 8.1). Ein `switch` ohne `default` mit
 * deklariertem Rückgabetyp meldet einen vergessenen Fall als Typfehler.
 */
export type Automat<Z, E> = (zustand: Z, ereignis: E) => Z;

export function useAutomat<Z, E>(
  automat: Automat<Z, E>,
  anfang: Z,
): [Z, Dispatch<E>] {
  return useReducer(automat, anfang);
}

/**
 * Jede asynchrone Arbeit trägt die Generation, mit der sie gestartet wurde. Ein
 * Automat nimmt ihr Ergebnis nur an, solange er auf genau diese wartet, damit
 * ein überholter Lauf nie einen falschen Status zeigt.
 */

// Modulweit, damit ein neu gemounteter Bildschirm keine Nummer wiederverwendet.
let zuletzt = 0;

export function neueGeneration(): number {
  zuletzt += 1;
  return zuletzt;
}

/**
 * Ob `ereignis` zur selben Arbeit gehört wie `zustand`. Ein abgebrochener
 * Zustand behält seine Generation, deshalb prüft der Automat auch die Art.
 */
export function istAktuell(
  zustand: object,
  ereignis: { generation: number },
): boolean {
  return "generation" in zustand && zustand.generation === ereignis.generation;
}

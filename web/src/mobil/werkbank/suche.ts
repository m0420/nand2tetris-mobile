// Suchen und Ersetzen (kapitel-1.md 2.2): wörtlich, und wie in HDL zählt die
// Groß- und Kleinschreibung.

/** Die Anfänge aller Treffer, ohne Überschneidung. */
export function treffer(text: string, nadel: string): number[] {
  const stellen: number[] = [];
  if (!nadel) return stellen;
  let stelle = text.indexOf(nadel);
  while (stelle >= 0) {
    stellen.push(stelle);
    stelle = text.indexOf(nadel, stelle + nadel.length);
  }
  return stellen;
}

/** Der erste Treffer ab `ab`, am Ende wieder von vorn. */
export const naechster = (stellen: number[], ab: number): number | undefined =>
  stellen.find((stelle) => stelle >= ab) ?? stellen[0];

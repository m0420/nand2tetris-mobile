import { versatz } from "../ebenen/gleiten";

/** Unterkante des Blatts, wo es zur Ruhe kommt, in der Lage von `feld` jetzt. */
function unterkante(feld: Element): number {
  const flaeche = feld.closest<HTMLElement>("[data-flaeche]");
  const roller = flaeche?.closest("[data-roller]");
  if (!flaeche || !roller) return Number.POSITIVE_INFINITY;
  const rand = Number.parseFloat(getComputedStyle(flaeche).paddingBottom) || 0;
  // Gleitet das Blatt gerade, ist das Feld noch um denselben Weg versetzt.
  return roller.getBoundingClientRect().bottom - rand + versatz(flaeche);
}

/**
 * Rückt `element` in seinem Rollfeld ins Bild und rollt sonst nichts.
 * `scrollIntoView` rollt jeden Vorfahren mit: Lief ein Test bei kleinem Blatt,
 * rollte es dessen Inhalt über den Rand, und die Reiter verschwanden.
 *
 * Ragt das Feld unter das Blatt, zählt nur, was zu sehen ist: In „mittel“ läge
 * die laufende Zeile sonst darunter.
 */
export function rueckeInsBild(element: Element | null | undefined) {
  const feld = element?.closest<HTMLElement>("[data-rollfeld]");
  if (!element || !feld) return;
  const e = element.getBoundingClientRect();
  const f = feld.getBoundingClientRect();
  const kante = unterkante(feld);
  const unten =
    kante - f.top >= e.bottom - e.top ? Math.min(f.bottom, kante) : f.bottom;
  if (e.top < f.top) feld.scrollTop -= f.top - e.top;
  else if (e.bottom > unten) feld.scrollTop += e.bottom - unten;
}

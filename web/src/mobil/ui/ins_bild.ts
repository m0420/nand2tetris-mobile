/**
 * Rückt `element` in seinem Rollfeld ins Bild und rollt sonst nichts.
 * `scrollIntoView` rollt jeden Vorfahren mit: Lief ein Test bei kleinem Blatt,
 * rollte es dessen Inhalt über den Rand, und die Reiter verschwanden.
 */
export function rueckeInsBild(element: Element | null | undefined) {
  const feld = element?.closest<HTMLElement>("[data-rollfeld]");
  if (!element || !feld) return;
  const e = element.getBoundingClientRect();
  const f = feld.getBoundingClientRect();
  if (e.top < f.top) feld.scrollTop -= f.top - e.top;
  else if (e.bottom > f.bottom) feld.scrollTop += e.bottom - f.bottom;
}

import { dauer } from "../theme/bewegung";

function bewege(
  element: HTMLElement | null,
  bilder: Keyframe[],
  takt: KeyframeAnimationOptions,
  fertig?: () => void,
) {
  if (!element?.animate || !takt.duration) {
    fertig?.();
    return;
  }
  const animation = element.animate(bilder, takt);
  if (fertig) animation.onfinish = fertig;
}

/**
 * Überblendet. Das fehlende Ende ergänzt der Browser aus der Deckkraft, die das
 * Element gerade hat; so stimmt es auch mitten in einer anderen Überblendung.
 * Was ausblendet (`nach`), bleibt weg, bis React es aushängt (R5, theme.md).
 */
export function blende(
  element: HTMLElement | null,
  ende: { von: number } | { nach: number },
  fertig?: () => void,
) {
  const ein = "von" in ende;
  bewege(
    element,
    [
      ein
        ? { opacity: ende.von, offset: 0 }
        : { opacity: ende.nach, offset: 1 },
    ],
    { duration: dauer("fade"), fill: ein ? "none" : "forwards" },
    fertig,
  );
}

/**
 * Schiebt `element` per transform von `von` nach `nach` (pt entlang `achse`,
 * nach unten oder rechts, R3).
 * `nach: 0` ist die Endlage im DOM, jede andere hält bis zum Aushängen. Unter
 * reduzierter Bewegung liefert `dauer` 0: Es springt sofort in die Endlage.
 *
 * `ease-out` startet schnell und passt zu dem, was von außen kommt. Was der
 * Finger gerade losgelassen hat, nimmt `ease-in-out`: Mit `ease-out` legte es
 * im ersten Bild den halben Weg zurück.
 */
export function gleite(
  element: HTMLElement | null,
  von: number,
  nach: number,
  kurve: "ease-out" | "ease-in-out",
  fertig?: () => void,
  achse: "X" | "Y" = "Y",
) {
  if (!element || von === nach) {
    fertig?.();
    return;
  }
  bewege(
    element,
    [
      { transform: `translate${achse}(${von}px)` },
      { transform: `translate${achse}(${nach}px)` },
    ],
    {
      duration: dauer("sheet"),
      easing:
        getComputedStyle(element).getPropertyValue(`--kurve-${kurve}`).trim() ||
        kurve,
      fill: nach === 0 ? "none" : "forwards",
    },
    fertig,
  );
}

/** Wie weit eine laufende Bewegung `element` gerade nach unten versetzt. */
export function versatz(element: HTMLElement): number {
  const { transform } = getComputedStyle(element);
  return !transform || transform === "none"
    ? 0
    : new DOMMatrixReadOnly(transform).m42;
}

/**
 * Wie `gleite` in die Endlage, aber eine laufende Bewegung geht darin auf:
 * `dazu` kommt zu dem hinzu, was von ihr noch fehlt. Zwei Bewegungen
 * übereinander blitzen, sobald die obere endet und die untere wieder zählt.
 */
export function gleiteWeiter(
  element: HTMLElement,
  dazu: number,
  kurve: "ease-out" | "ease-in-out" = "ease-out",
  fertig?: () => void,
) {
  const rest = versatz(element);
  for (const animation of laufende(element)) animation.finish();
  gleite(element, rest + dazu, 0, kurve, fertig);
}

/** Die Bewegungen, die `element` selbst gerade macht. */
export const laufende = (element: HTMLElement): Animation[] =>
  element.getAnimations?.() ?? [];

/**
 * Lässt ein frisch eingehängtes Blatt von unten kommen. Das Einhängen kostet
 * einige Bilder; liefe die Zeit schon, erschiene es mitten im Weg. Darum steht
 * es draußen, bis es einmal gezeichnet ist; wie weit der Weg dann ist, sagt
 * `hoehe`. Eine angehaltene Animation taugt dafür nicht: WebKit zeigt ihr erstes
 * Bild noch einmal, wenn die nächste endet.
 */
export function steigeAuf(element: HTMLElement, hoehe: () => number) {
  element.style.transform = "translateY(100%)";
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!element.isConnected) return;
      element.style.transform = "";
      gleite(element, hoehe(), 0, "ease-out");
    }),
  );
}

/** Steht das Blatt noch draußen und wartet auf `steigeAuf`? */
export const wartet = (element: HTMLElement) => element.style.transform !== "";

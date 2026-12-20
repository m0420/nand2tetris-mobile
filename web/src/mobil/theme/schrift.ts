// Dynamic Type (docs/architektur/framework.md 9.1). Alle Typo-Größen sind rem,
// also bestimmt die Schriftgröße der Wurzel, wie groß der Text ist.
import { isNative } from "../../platform";
import { dynamik } from "./tokens.gen";

/** Über `ax-from` gilt das AX-Layout: `data-schrift="ax"` an der Wurzel. */
export function pruefeSchrift(wurzel = document.documentElement): void {
  const groesse = Number.parseFloat(getComputedStyle(wurzel).fontSize);
  if (groesse > dynamik["ax-from"]) wurzel.dataset.schrift = "ax";
  else delete wurzel.dataset.schrift;
}

/**
 * Setzt die Wurzelgröße (nativ die Systemgröße, im Web 17 px) und hält
 * `data-schrift` aktuell, auch wenn sich die Textgröße im Betrieb ändert.
 * Gibt eine Funktion zurück, die das Beobachten beendet.
 */
export function starteSchrift(nativ = isNative): () => void {
  const wurzel = document.documentElement;
  if (nativ) wurzel.style.font = "-apple-system-body";
  else wurzel.style.fontSize = `${dynamik.base}px`;
  pruefeSchrift(wurzel);
  if (typeof ResizeObserver === "undefined") return () => undefined;

  // Ein 1rem breites Element ändert seine Größe genau dann, wenn rem sich ändert.
  const mass = document.createElement("div");
  mass.setAttribute("aria-hidden", "true");
  mass.style.cssText =
    // biome-ignore lint/plugin: S16: unsichtbares Maß für rem, kein Bedienelement
    "position:absolute;visibility:hidden;pointer-events:none;width:1rem;height:0";
  document.body.append(mass);
  const beobachter = new ResizeObserver(() => pruefeSchrift(wurzel));
  beobachter.observe(mass);
  return () => {
    beobachter.disconnect();
    mass.remove();
  };
}

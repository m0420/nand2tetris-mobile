// Darstellung, Kontrast und Bewegung der App. Setzt data-theme, data-kontrast und
// data-bewegung am Wurzelelement; die Werte dazu stehen in tokens.gen.css.
// Einziger Besitzer dieser Attribute ist dieses Modul: App.tsx ruft startTheme
// auf und schreibt sie nicht selbst.
//
// Die Einstellung „Darstellung“ (Auto | Hell | Dunkel) ist der gespeicherte
// Theme-Wert der App (shell/theme_store.ts): "system" für Auto, "light" für
// Hell und "dark" für Dunkel. Die Anzeige übersetzt nur die Beschriftung.
import { animationsOn } from "../../shell/feedback";
import {
  readStoredTheme,
  type Theme,
  writeStoredTheme,
} from "../../shell/theme_store";

const DUNKEL = "(prefers-color-scheme: dark)";
const KONTRAST = "(prefers-contrast: more)";
const BEWEGUNG = "(prefers-reduced-motion: reduce)";

function passt(abfrage: string): boolean {
  return window.matchMedia?.(abfrage).matches ?? false;
}

/** Die gespeicherte Darstellung. Ohne gültigen Eintrag gilt "system" (Auto). */
export function darstellungLesen(): Theme {
  return readStoredTheme();
}

/** Speichert die Darstellung und wendet sie sofort an. */
export function darstellungSchreiben(
  darstellung: Theme,
  wurzel = document.documentElement,
): void {
  writeStoredTheme(darstellung);
  anwenden(wurzel, darstellung);
}

/**
 * Setzt die drei Attribute aus Darstellung, System und der App-Einstellung
 * „Animationen“. Ruft die Einstellungsseite es nach einer Änderung der
 * Animationen auf, denn der Browser meldet die nicht als Medienänderung.
 */
export function anwenden(
  wurzel = document.documentElement,
  darstellung: Theme = readStoredTheme(),
): void {
  const dunkel =
    darstellung === "dark" || (darstellung === "system" && passt(DUNKEL));
  wurzel.dataset.theme = dunkel ? "dark" : "light";

  if (passt(KONTRAST)) wurzel.dataset.kontrast = "mehr";
  else delete wurzel.dataset.kontrast;

  if (animationsOn()) delete wurzel.dataset.bewegung;
  else wurzel.dataset.bewegung = "aus";
}

/**
 * Wendet alles an und folgt danach Änderungen der Medien. Gibt eine Funktion
 * zurück, die alle Listener abmeldet.
 */
export function startTheme(wurzel = document.documentElement): () => void {
  anwenden(wurzel);
  const abfragen = [DUNKEL, KONTRAST, BEWEGUNG]
    .map((abfrage) => window.matchMedia?.(abfrage))
    .filter((abfrage): abfrage is MediaQueryList => abfrage !== undefined);
  const folge = () => anwenden(wurzel);
  for (const abfrage of abfragen) abfrage.addEventListener("change", folge);
  return () => {
    for (const abfrage of abfragen)
      abfrage.removeEventListener("change", folge);
  };
}

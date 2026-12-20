// Darstellung, Kontrast und Bewegung der mobilen Oberfläche. Setzt data-theme,
// data-kontrast und data-bewegung am Wurzelelement; die Werte dazu stehen in
// tokens.gen.css. Gespeichert wird im Speicher der App (shell/theme_store.ts):
// Auto als "system", Hell als "light", Dunkel als "dark".
import { animationsOn } from "../../shell/feedback";
import {
  readStoredTheme,
  type Theme,
  writeStoredTheme,
} from "../../shell/theme_store";

export type Darstellung = "auto" | "hell" | "dunkel";

const ALS_THEME: Record<Darstellung, Theme> = {
  auto: "system",
  hell: "light",
  dunkel: "dark",
};

const ALS_DARSTELLUNG: Record<Theme, Darstellung> = {
  system: "auto",
  light: "hell",
  dark: "dunkel",
};

const DUNKEL = "(prefers-color-scheme: dark)";
const KONTRAST = "(prefers-contrast: more)";
const BEWEGUNG = "(prefers-reduced-motion: reduce)";

function passt(abfrage: string): boolean {
  return window.matchMedia?.(abfrage).matches ?? false;
}

/** Die gespeicherte Darstellung. Ohne gültigen Eintrag gilt Auto. */
export function darstellungLesen(): Darstellung {
  return ALS_DARSTELLUNG[readStoredTheme()];
}

/** Speichert die Darstellung und wendet sie sofort an. */
export function darstellungSchreiben(
  darstellung: Darstellung,
  wurzel = document.documentElement,
): void {
  writeStoredTheme(ALS_THEME[darstellung]);
  anwenden(wurzel);
}

/**
 * Setzt die drei Attribute aus Darstellung, System und App-Einstellung
 * „Animationen“. Nach einer Änderung dieser Einstellung ruft die Einstellungsseite
 * es auf, denn der Browser meldet sie nicht als Medienänderung.
 */
export function anwenden(wurzel = document.documentElement): void {
  const darstellung = darstellungLesen();
  const dunkel =
    darstellung === "dunkel" || (darstellung === "auto" && passt(DUNKEL));
  wurzel.dataset.theme = dunkel ? "dunkel" : "hell";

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

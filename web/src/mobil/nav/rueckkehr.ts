/**
 * Die Rückkehr-Regel (docs/design/informationsarchitektur.md): Innerhalb von
 * 30 Minuten nach dem letzten Verlassen öffnet die App genau dort, wo man war,
 * sonst auf der Platine des aktuellen Kapitels.
 */
import { KAPITEL_MANIFESTE } from "../kapitel";
import {
  bildschirm,
  type NavZustand,
  navReducer,
  startZustand,
} from "./modell";
import { urlAus, zustandAus } from "./url";

export const RUECKKEHR_FRIST = 30 * 60 * 1000;
const PFAD = "/mobil/ort";

/** Wo die App zuletzt stand, und wann sie dort verlassen wurde. */
export interface Ort {
  url: string;
  zeit: number;
}

export function merkeOrt(ort: Ort): void {
  try {
    localStorage.setItem(PFAD, JSON.stringify(ort));
  } catch {
    // Speicher voll: Dann beginnt der nächste Start auf der Platine.
  }
}

export function liesOrt(): Ort | null {
  try {
    const ort = JSON.parse(localStorage.getItem(PFAD) ?? "null");
    return typeof ort?.url === "string" && typeof ort.zeit === "number"
      ? ort
      : null;
  } catch {
    return null;
  }
}

export const abgelaufen = (ort: Ort, jetzt: number) =>
  jetzt - ort.zeit > RUECKKEHR_FRIST;

/** Zweistellige Kapitelnummer; ohne bekanntes Projekt das erste Kapitel. */
export function kapitelVon(projekt: string | undefined): string {
  const nummer = Number(projekt);
  const bekannt = KAPITEL_MANIFESTE.some((k) => k.nummer === nummer);
  return String(bekannt ? nummer : 1).padStart(2, "0");
}

/** Bauen › Bauplan › Platine des Kapitels. */
export function aufPlatine(kapitel: string): NavZustand {
  return navReducer(startZustand(), {
    art: "oeffnen",
    bildschirm: bildschirm("platine", kapitel),
  });
}

export function startOrt({
  url,
  ort,
  jetzt,
  kapitel,
  basis,
}: {
  url: string;
  ort: Ort | null;
  jetzt: number;
  kapitel: string;
  basis?: string;
}): NavZustand {
  const verlinkt = zustandAus(url, basis);
  // Beim Neuladen steht die gespiegelte URL in der Adresse, für sie gilt die
  // Frist. Jede andere ist ein Deep Link.
  if (verlinkt && urlAus(verlinkt, basis) !== ort?.url) return verlinkt;
  const gemerkt =
    ort && !abgelaufen(ort, jetzt) ? zustandAus(ort.url, basis) : null;
  return gemerkt ?? aufPlatine(kapitel);
}

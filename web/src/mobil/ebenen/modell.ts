/**
 * Der zentrale Stapel für Blätter, Modale und Toasts (docs/architektur/
 * framework.md 5.4). Ein reiner Reducer: Alle Regeln stehen hier, nicht in den
 * Komponenten.
 */
import type { Stufe } from "./blatt_stufen";

export interface Eintrag {
  id: string;
  art: "blatt" | "modal";
  /** Nur das dauerhafte Blatt hat eine Stufe. */
  stufe?: Stufe;
  /** Dorthin geht der Fokus beim Schließen zurück. */
  ausloeser: HTMLElement | null;
  /** Ein weiteres Modal oder Blatt darf sich darüber legen. */
  erlaubtDarueber: boolean;
  /** Das Werkbank-Blatt: zählt nicht als Modal und wird nicht geschlossen. */
  dauerhaft: boolean;
}

export interface Toast {
  id: string;
  art: "toast";
}

export interface EbenenZustand {
  /** Von unten nach oben; dauerhafte Einträge liegen immer unten. */
  stapel: readonly Eintrag[];
  /** Nie mehr als einer, ein neuer ersetzt den alten. */
  toast: Toast | null;
}

export type Grund =
  | "knopf"
  | "abdeckung"
  | "wischen"
  | "zurueck"
  /** Ein anderes Modal hat den Platz übernommen. */
  | "ersetzt"
  /** Der Besitzer ist weg; nur so verschwindet auch ein dauerhaftes Blatt. */
  | "entfernt";

export type EbenenAktion =
  | { art: "oeffnen"; eintrag: Eintrag | Toast }
  | { art: "schliessen"; id: string; grund: Grund }
  | { art: "stufe"; id: string; stufe: Stufe }
  /** Zurück schließt die oberste Ebene. */
  | { art: "zurueck" }
  | { art: "alleSchliessen" };

export const LEER: EbenenZustand = { stapel: [], toast: null };

/** Die oberste Ebene, die die Seite sperrt, falls es eine gibt. */
export function oberstes(zustand: EbenenZustand): Eintrag | undefined {
  const oben = zustand.stapel.at(-1);
  return oben?.dauerhaft ? undefined : oben;
}

/** Ob Zurück erst einer Ebene gehört (nav/modell.ts fragt danach). */
export function hatModal(zustand: EbenenZustand): boolean {
  return oberstes(zustand) !== undefined;
}

function oeffnen(zustand: EbenenZustand, neu: Eintrag): EbenenZustand {
  const { stapel } = zustand;
  if (stapel.some((e) => e.id === neu.id)) return zustand;
  if (neu.dauerhaft) {
    const dauerhafte = stapel.filter((e) => e.dauerhaft);
    const andere = stapel.filter((e) => !e.dauerhaft);
    return { ...zustand, stapel: [...dauerhafte, neu, ...andere] };
  }
  const oben = oberstes(zustand);
  if (oben === undefined || oben.erlaubtDarueber) {
    return { ...zustand, stapel: [...stapel, neu] };
  }
  // Ersetzen: Der Auslöser des neuen Eintrags steckt im alten oder liegt auf
  // der gesperrten Seite, deshalb behält der neue den des alten.
  return {
    ...zustand,
    stapel: [...stapel.slice(0, -1), { ...neu, ausloeser: oben.ausloeser }],
  };
}

function schliessen(
  zustand: EbenenZustand,
  id: string,
  grund: Grund,
): EbenenZustand {
  if (zustand.toast?.id === id) return { ...zustand, toast: null };
  const stelle = zustand.stapel.findIndex((e) => e.id === id);
  if (stelle < 0) return zustand;
  if (zustand.stapel[stelle].dauerhaft) {
    return grund === "entfernt"
      ? { ...zustand, stapel: zustand.stapel.filter((e) => e.id !== id) }
      : zustand;
  }
  // Mit einem tieferen Eintrag geht alles darüber.
  return { ...zustand, stapel: zustand.stapel.slice(0, stelle) };
}

export function ebenenReducer(
  zustand: EbenenZustand,
  aktion: EbenenAktion,
): EbenenZustand {
  switch (aktion.art) {
    case "oeffnen":
      if (aktion.eintrag.art !== "toast") {
        return oeffnen(zustand, aktion.eintrag);
      }
      return zustand.toast?.id === aktion.eintrag.id
        ? zustand
        : { ...zustand, toast: aktion.eintrag };
    case "schliessen":
      return schliessen(zustand, aktion.id, aktion.grund);
    case "stufe": {
      const alt = zustand.stapel.find((e) => e.id === aktion.id);
      if (!alt || alt.stufe === aktion.stufe) return zustand;
      return {
        ...zustand,
        stapel: zustand.stapel.map((e) =>
          e === alt ? { ...e, stufe: aktion.stufe } : e,
        ),
      };
    }
    case "zurueck": {
      const oben = oberstes(zustand);
      return oben ? schliessen(zustand, oben.id, "zurueck") : zustand;
    }
    case "alleSchliessen": {
      const stapel = zustand.stapel.filter((e) => e.dauerhaft);
      return stapel.length === zustand.stapel.length && !zustand.toast
        ? zustand
        : { stapel, toast: null };
    }
  }
}

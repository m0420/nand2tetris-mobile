/**
 * Navigation (docs/architektur/framework.md 6.1): je Tab ein eigener Stapel von
 * Bildschirmen. Ein reiner Reducer ohne UI.
 */
export const TABS = ["bauen", "lernen", "ich"] as const;
export type Tab = (typeof TABS)[number];

const WURZELN = { bauen: "bauplan", lernen: "kurs", ich: "ich" } as const;
export type WurzelArt = (typeof WURZELN)[Tab];

export const UNTER_ARTEN = [
  "platine",
  "werkbank",
  "werkzeug",
  "einheit",
] as const;
export type UnterArt = (typeof UNTER_ARTEN)[number];

export type BildschirmArt = WurzelArt | UnterArt;

/** Die unterste Ebene eines Tabs. Sie liegt fest und wird nie geöffnet. */
export interface Wurzel {
  art: WurzelArt;
  parameter?: never;
  schluessel: WurzelArt;
}

export interface Unterbildschirm {
  art: UnterArt;
  /** Kapitel, Chip, Werkzeug oder Einheit; nicht leer. */
  parameter: string;
  /** Eindeutig im Stapel, für React-`key` und `useBildschirmZustand`. */
  schluessel: string;
}

export type Bildschirm = Wurzel | Unterbildschirm;

export interface NavZustand {
  tab: Tab;
  /** Nie leer, vorn die Wurzel des Tabs, kein Schlüssel doppelt. */
  stapel: Record<Tab, readonly Bildschirm[]>;
}

export type NavEreignis =
  | { art: "tab"; tab: Tab }
  | { art: "oeffnen"; bildschirm: Unterbildschirm }
  /** Zurück gehört erst der offenen Ebene: `hatModal` kommt aus `ebenen/`. */
  | { art: "zurueck"; hatModal: boolean }
  | { art: "zurueckBis"; ziel: BildschirmArt }
  | { art: "ersetzen"; bildschirm: Unterbildschirm }
  /** Die Rückkehr-Regel setzt beim Zurückholen alles neu. */
  | { art: "neustart"; zustand: NavZustand };

export function bildschirm(art: UnterArt, parameter: string): Unterbildschirm {
  return { art, parameter, schluessel: `${art}/${parameter}` };
}

function wurzelStapel(tab: Tab): readonly Bildschirm[] {
  return [{ art: WURZELN[tab], schluessel: WURZELN[tab] }];
}

export function startZustand(): NavZustand {
  return {
    tab: "bauen",
    stapel: {
      bauen: wurzelStapel("bauen"),
      lernen: wurzelStapel("lernen"),
      ich: wurzelStapel("ich"),
    },
  };
}

/**
 * Legt `neu` oben auf. Liegt der Schlüssel schon im Stapel (Doppeltipp), geht
 * es stattdessen dorthin zurück.
 */
export function legeAuf(
  stapel: readonly Bildschirm[],
  neu: Unterbildschirm,
): readonly Bildschirm[] {
  const schon = stapel.findIndex((b) => b.schluessel === neu.schluessel);
  return schon < 0 ? [...stapel, neu] : stapel.slice(0, schon + 1);
}

/** Setzt den Stapel des aktiven Tabs; ohne Änderung bleibt `zustand` derselbe. */
function mitStapel(
  zustand: NavZustand,
  stapel: readonly Bildschirm[],
): NavZustand {
  const alt = zustand.stapel[zustand.tab];
  if (stapel.length === alt.length && stapel.at(-1) === alt.at(-1)) {
    return zustand;
  }
  return { ...zustand, stapel: { ...zustand.stapel, [zustand.tab]: stapel } };
}

export function navReducer(
  zustand: NavZustand,
  ereignis: NavEreignis,
): NavZustand {
  const stapel = zustand.stapel[zustand.tab];
  switch (ereignis.art) {
    case "neustart":
      return ereignis.zustand;
    case "tab":
      // Der aktive Tab springt wie in iOS zu seiner Wurzel.
      return ereignis.tab === zustand.tab
        ? mitStapel(zustand, stapel.slice(0, 1))
        : { ...zustand, tab: ereignis.tab };
    case "oeffnen":
      return mitStapel(zustand, legeAuf(stapel, ereignis.bildschirm));
    case "zurueck":
      return ereignis.hatModal || stapel.length === 1
        ? zustand
        : mitStapel(zustand, stapel.slice(0, -1));
    case "zurueckBis": {
      const ziel = stapel.map((b) => b.art).lastIndexOf(ereignis.ziel);
      return ziel < 0 ? zustand : mitStapel(zustand, stapel.slice(0, ziel + 1));
    }
    case "ersetzen":
      // Die Wurzel bleibt: über ihr wird aus dem Ersetzen ein Öffnen.
      return mitStapel(
        zustand,
        legeAuf(
          stapel.length > 1 ? stapel.slice(0, -1) : stapel,
          ereignis.bildschirm,
        ),
      );
  }
}

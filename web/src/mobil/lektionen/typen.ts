/** Die Einheiten im Tab „Lernen“ (docs/design/lernkonzept.md). */
import type { MessageDescriptor } from "@lingui/core";

export type Bit = 0 | 1;

/** Eine Schaltung als reine Funktion: Damit rechnen Schalter und Tabelle. */
export interface Funktion {
  /** Die Namen der Eingänge in Tabellenreihenfolge. */
  ein: readonly string[];
  aus: string;
  /** Die Werte stehen in der Reihenfolge von `ein`. */
  rechne: (werte: readonly Bit[]) => Bit;
}

export type Karte = { text: MessageDescriptor } & (
  | { art: "text" }
  /** `tabelle` zeigt darunter alle Fälle; der eingestellte ist markiert. */
  | { art: "schalter"; funktion: Funktion; tabelle?: boolean }
  /** Die Spalte des Ausgangs füllt der Lernende selbst. */
  | { art: "tabelle"; funktion: Funktion }
  /** HDL zum Lesen; `zeile` (ab 1) oder `wort` ist hervorgehoben. */
  | {
      art: "code";
      hdl: string;
      zeile?: number;
      wort?: string;
      funktion?: Funktion;
    }
);

export interface Frage {
  frage: MessageDescriptor;
  /** Zahlen stehen als Text da, Wörter werden übersetzt. */
  antworten: readonly (string | MessageDescriptor)[];
  /** Stelle in `antworten`. */
  richtig: number;
  /** Nummer der Karte, die die Antwort erklärt, ab 1. */
  karte: number;
}

export interface Lektion {
  karten: readonly Karte[];
  fragen: readonly Frage[];
  /** Beschriftung des Knopfs, der am Ende zur Platine des Kapitels führt. */
  bauen?: MessageDescriptor;
}

import type { MessageDescriptor } from "@lingui/core";

/** Name eines Chips, so wie er in `CHIP_PROJECTS` steht. */
export type ChipName = string;

/** Werkzeug, das die Dateien eines Kapitels öffnet. */
export type WerkzeugId = "hdl" | "asm" | "vm" | "jack";

/** Reiter des Blatts in der Werkbank. */
export type BlattReiterId = "auftrag" | "test" | "pins" | "geraete";

export interface KapitelGruppe {
  titel: MessageDescriptor;
  chips: ChipName[];
}

/** Die Breite jedes Ein- und Ausgangs eines Chips, in der Reihenfolge der Pins. */
export interface Anschluesse {
  ein: readonly number[];
  aus: readonly number[];
}

export interface KapitelManifest {
  /** 1 bis 12. */
  nummer: number;
  titel: MessageDescriptor;
  werkzeug: WerkzeugId;
  grundstein?: ChipName;
  /** Was das Blatt des Grundsteins erklärt. Nie, wie man damit baut. */
  grundsteinInfo?: {
    einleitung: MessageDescriptor;
    fakten: MessageDescriptor[];
  };
  /** Für die gezeichneten Pins der Bausteine. */
  anschluesse?: Record<ChipName, Anschluesse>;
  gruppen: KapitelGruppe[];
  /** Die Reiter des Blatts je Chip. Nur Chips mit Gerät haben „geraete“. */
  blattReiter: Record<ChipName, BlattReiterId[]>;
  /** Die Spezifikation jedes Chips, den das Kapitel zeigt. */
  auftrag: Record<ChipName, MessageDescriptor>;
  /** Nur Kapitelnummern, nie Bauteile: Lernschutz. */
  wiederIn: Record<ChipName, number[]>;
}

import type { MessageDescriptor } from "@lingui/core";

/** Name eines Chips, so wie er in `CHIP_PROJECTS` steht. */
export type ChipName = string;

/** Werkzeug, das die Dateien eines Kapitels öffnet. */
export type WerkzeugId = "hdl" | "asm" | "vm" | "jack";

/** Reiter des Blatts in der Werkbank. */
export type BlattReiterId = "auftrag" | "test" | "pins";

export interface KapitelGruppe {
  titel: MessageDescriptor;
  chips: ChipName[];
}

export interface KapitelManifest {
  /** 1 bis 12. */
  nummer: number;
  titel: MessageDescriptor;
  werkzeug: WerkzeugId;
  grundstein?: ChipName;
  gruppen: KapitelGruppe[];
  blattReiter: BlattReiterId[];
  /** Die Spezifikation jedes Chips, den das Kapitel zeigt. */
  auftrag: Record<ChipName, MessageDescriptor>;
  /** Nur Kapitelnummern, nie Bauteile: Lernschutz. */
  wiederIn: Record<ChipName, number[]>;
}

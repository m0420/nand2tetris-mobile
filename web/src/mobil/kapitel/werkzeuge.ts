import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import type { WerkzeugId } from "./typen";

/** Bildschirm, der eine Datei eines Werkzeugs öffnet. */
export type BildschirmId = "werkbank" | "werkzeug";

/**
 * Die Seite „Hardware Simulator“ im Werkzeugkasten. Statt der alten Chipseite
 * zeigt die App dort die Dateiliste des freien Simulators.
 */
export const FREIER_SIMULATOR = "chip";

/** Der Ordner der Chips, die nicht zum Kurs gehören. */
export const EIGENE = "eigene";

export const WERKZEUG_BILDSCHIRM: Record<WerkzeugId, BildschirmId> = {
  hdl: "werkbank",
  asm: "werkzeug",
  vm: "werkzeug",
  jack: "werkzeug",
};

/** Die alte Seite eines Werkzeugs, unter `bauen/werkzeug/<seite>`. */
export const WERKZEUG_SEITE: Record<WerkzeugId, string> = {
  hdl: FREIER_SIMULATOR,
  asm: "asm",
  vm: "vm",
  jack: "compiler",
};

/** Die Titel aller alten Seiten. */
export const SEITEN_TITEL: Record<string, MessageDescriptor> = {
  chip: msg`Hardware Simulator`,
  cpu: msg`CPU Emulator`,
  asm: msg`Assembler`,
  vm: msg`VM Emulator`,
  compiler: msg`Jack Compiler`,
  bitmap: msg`Bitmap Editor`,
  util: msg`Converter`,
  about: msg`About`,
};

/** Der Werkzeugkasten im Bauplan, in Kursreihenfolge. */
export const WERKZEUGKASTEN: readonly {
  seite: string;
  unter: MessageDescriptor;
}[] = [
  { seite: "chip", unter: msg`Load any chip` },
  { seite: "cpu", unter: msg`Try finished programs` },
  { seite: "asm", unter: msg`From chapter 6` },
  { seite: "vm", unter: msg`From chapter 7` },
  { seite: "compiler", unter: msg`From chapter 9` },
  { seite: "bitmap", unter: msg`Draw sprites` },
  { seite: "util", unter: msg`Binary, decimal and hex` },
];

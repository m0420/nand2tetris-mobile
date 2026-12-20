import { msg } from "@lingui/core/macro";
import { kapitel01 } from "./01";
import { kapitel02 } from "./02";
import { kapitel03 } from "./03";
import { kapitel05 } from "./05";
import type { KapitelManifest, WerkzeugId } from "./typen";

/** Gerüst für ein Kapitel ohne Gestaltung: Werkzeug und leere Gruppen. */
function geruest(
  nummer: number,
  werkzeug: WerkzeugId,
  titel: KapitelManifest["titel"],
): KapitelManifest {
  return {
    nummer,
    titel,
    werkzeug,
    gruppen: [],
    blattReiter: {},
    auftrag: {},
    wiederIn: {},
  };
}

/** Alle Kapitel in Kursreihenfolge. */
export const KAPITEL_MANIFESTE: readonly KapitelManifest[] = [
  kapitel01,
  kapitel02,
  kapitel03,
  geruest(4, "hdl", msg`Machine language`),
  kapitel05,
  geruest(6, "asm", msg`Assembler`),
  geruest(7, "vm", msg`Virtual machine I: stack arithmetic`),
  geruest(8, "vm", msg`Virtual machine II: program control`),
  geruest(9, "jack", msg`High-level language`),
  geruest(10, "jack", msg`Compiler I: syntax analysis`),
  geruest(11, "jack", msg`Compiler II: code generation`),
  geruest(12, "jack", msg`Operating system`),
];

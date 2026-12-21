// Die Vervollständigung des HDL-Editors. Lernschutz: Sie nimmt mechanische
// Arbeit ab, nie das Denken. Ein Chip kommt nur aus den erlaubten, ein Pin nur
// aus dem Chip, den die Person selbst gewählt hat, und rechts vom `=` stehen nur
// Namen, die sie selbst schon geschrieben hat. Nie ein Vorschlag, welcher Draht
// wohin gehört; die Reihenfolge ist die des Kurses und des Textes, nie nach
// Passung.
import {
  type Completion,
  type CompletionContext,
  type CompletionResult,
  type CompletionSource,
  snippet,
} from "@codemirror/autocomplete";
import { hasBuiltinChip } from "@nand2tetris/simulator/chip/builtins/index.js";
import { HdlSignatures } from "../languages/hdl";
import { namen } from "../mobil/werkbank/tastaturzeile";
import { allowedParts, partSignature, pinsOfSignature } from "./part_picker";

/** Wo der Text gerade ist und was dort stehen darf. */
export type Lage =
  | { art: "chip"; wort: string }
  | { art: "pin"; chip: string; wort: string }
  | { art: "name"; wort: string };

/** Kommentare werden zu Leerraum, die Stellen bleiben. `undefined`: Der Text endet in einem. */
function ohneKommentare(text: string): string | undefined {
  let aus = "";
  let i = 0;
  while (i < text.length) {
    if (text.startsWith("//", i)) {
      const ende = text.indexOf("\n", i);
      if (ende < 0) return undefined;
      aus += " ".repeat(ende - i);
      i = ende;
    } else if (text.startsWith("/*", i)) {
      const ende = text.indexOf("*/", i + 2);
      if (ende < 0) return undefined;
      aus += text.slice(i, ende + 2).replace(/[^\n]/g, " ");
      i = ende + 2;
    } else {
      aus += text[i];
      i++;
    }
  }
  return aus;
}

/**
 * Was vor der Stelle `position` steht: ein Chip am Anfang einer Anweisung im
 * `PARTS:`-Block, ein Pin links vom `=` oder ein Name rechts davon.
 */
export function lageVon(text: string, position: number): Lage | undefined {
  const davor = ohneKommentare(text.slice(0, position));
  if (davor === undefined) return undefined;
  const block = davor.match(/\bPARTS\s*:/);
  if (!block || block.index === undefined) return undefined;
  const wort = davor.match(/[A-Za-z_]\w*$/)?.[0] ?? "";
  const bisher = davor.slice(block.index + block[0].length);

  let klammer = 0;
  let index = 0;
  let chip = "";
  for (let i = 0; i < bisher.length; i++) {
    const zeichen = bisher[i];
    if (zeichen === "(" && index === 0) {
      klammer = 1;
      chip = bisher.slice(0, i).match(/([A-Za-z_]\w*)\s*$/)?.[1] ?? "";
    } else if (zeichen === "[") index++;
    else if (zeichen === "]") index = Math.max(0, index - 1);
    else if (zeichen === ")" || zeichen === ";" || zeichen === "}") {
      klammer = 0;
      index = 0;
    }
  }
  if (index > 0) return undefined;

  const vorWort = bisher.slice(0, bisher.length - wort.length);
  if (klammer === 0) {
    // Nur am Anfang einer Anweisung, nicht hinter einem fertigen Chip.
    const anfang = vorWort.trimEnd();
    return anfang === "" || anfang.endsWith(";")
      ? { art: "chip", wort }
      : undefined;
  }
  if (/=\s*$/.test(vorWort)) return { art: "name", wort };
  if (/[(,]\s*$/.test(vorWort)) return { art: "pin", chip, wort };
  return undefined;
}

const bekannt = new Map<string, string>();

/** Die Signatur eines Chips; die der eingebauten ändert sich nie. */
async function signaturVon(name: string): Promise<string | undefined> {
  if (!hasBuiltinChip(name)) return HdlSignatures[name];
  let signatur = bekannt.get(name);
  if (signatur === undefined) {
    signatur = await partSignature(name);
    bekannt.set(name, signatur);
  }
  return signatur;
}

/** Die Signatur als Vorlage: Hinter jedem `= ` wartet ein Sprung auf den Pin. */
export const signaturVorlage = (signatur: string) =>
  signatur.replace(/= /g, "= ${}");

export interface Herkunft {
  /** Projektordner und Chip der Datei, für die erlaubten Chips. */
  projekt: string;
  chip: string;
}

export interface Vorschlaege {
  /** Wo das getippte Wort beginnt. */
  von: number;
  optionen: Completion[];
}

const beginntMit = (wort: string) => (name: string) =>
  name.toLowerCase().startsWith(wort.toLowerCase());

/**
 * Die Vorschläge an der Stelle `position`. Ohne getipptes Wort nur nach `(`,
 * `,` und `=` oder auf ausdrücklichen Wunsch.
 */
export async function vorschlaegeFuer(
  text: string,
  position: number,
  herkunft: Herkunft,
  ausdruecklich = false,
): Promise<Vorschlaege | undefined> {
  const lage = lageVon(text, position);
  if (!lage) return undefined;
  const von = position - lage.wort.length;
  let optionen: Completion[];
  if (lage.art === "chip") {
    if (lage.wort === "" && !ausdruecklich) return undefined;
    const namenListe = allowedParts(herkunft.projekt, herkunft.chip).filter(
      beginntMit(lage.wort),
    );
    optionen = await Promise.all(
      namenListe.map(async (name): Promise<Completion> => {
        const signatur = await signaturVon(name);
        return {
          label: name,
          type: "class",
          detail: pinsOfSignature(signatur).join(", "),
          apply: signatur ? snippet(signaturVorlage(signatur)) : name,
        };
      }),
    );
  } else if (lage.art === "pin") {
    const pins = pinsOfSignature(await signaturVon(lage.chip));
    optionen = pins.filter(beginntMit(lage.wort)).map((pin) => ({
      label: pin,
      type: "property",
      apply: `${pin}=`,
    }));
  } else {
    // Ohne das Wort, das gerade entsteht: Es ist noch nicht „geschrieben“.
    const eigene = namen(text.slice(0, von) + text.slice(position));
    optionen = eigene
      .filter(beginntMit(lage.wort))
      .map((name) => ({ label: name, type: "variable" }));
  }
  // Ein fertig getipptes Wort braucht keine Liste.
  if (
    optionen.length === 0 ||
    (optionen.length === 1 && optionen[0].label === lage.wort)
  ) {
    return undefined;
  }
  return { von, optionen };
}

/** Die Quelle für `autocompletion({ override })`. */
export const hdlQuelle =
  (herkunft: () => Herkunft): CompletionSource =>
  async (context: CompletionContext): Promise<CompletionResult | null> => {
    const text = context.state.doc.toString();
    const vorschlaege = await vorschlaegeFuer(
      text,
      context.pos,
      herkunft(),
      context.explicit,
    );
    if (!vorschlaege || context.aborted) return null;
    return {
      from: vorschlaege.von,
      options: vorschlaege.optionen,
      // Die Reihenfolge des Kurses und des Textes bleibt.
      filter: false,
    };
  };

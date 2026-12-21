// Die Randnotiz zu einer Meldung aus `simulator/src/chip/builder.ts`
// (docs/design/kapitel-1.md Abschnitt 4). Sie nennt das Problem, nie die Lösung.
// Die deutschen Wortlaute stehen als Kommentar für den Katalog (D1) dabei.
import type { MessageDescriptor } from "@lingui/core";
import { msg, plural } from "@lingui/core/macro";
import type {
  CompilationError,
  Span,
} from "@nand2tetris/simulator/languages/base.js";

type Regel = [RegExp, (chip: string, ...teile: string[]) => MessageDescriptor];

const FEHLT_SEMIKOLON = /^expected .*";"/;

const REGELN: Regel[] = [
  [
    FEHLT_SEMIKOLON,
    () =>
      msg({
        comment: "de: Hier fehlt ein `;`.",
        message: `A \`;\` is missing here.`,
      }),
  ],
  [
    /^Undefined chip name: (\S+)/,
    (_chip, name) =>
      msg({
        comment:
          "de: Ein Bauteil `{name}` gibt es nicht. Bauteil + zeigt alle.",
        message: `There is no part called \`${name}\`. Part + lists them all.`,
      }),
  ],
  [
    /^Undefined pin name: (\S+)/,
    (_chip, pin) =>
      msg({
        comment: "de: `{pin}` ist kein *Pin* dieses Bauteils.",
        message: `\`${pin}\` is not a *pin* of this part.`,
      }),
  ],
  [
    /^Different bus widths: (\S+)\((\d+)\) and (\S+)\((\d+)\)/,
    (_chip, left, leftBits, right, rightBits) =>
      msg({
        comment:
          "de: Breiten passen nicht: `{left}` hat {leftBits} Bit, `{right}` hat {rightBits} Bit.",
        message: `Widths differ: \`${left}\` is ${plural(Number(leftBits), { one: "# bit", other: "# bits" })}, \`${right}\` is ${plural(Number(rightBits), { one: "# bit", other: "# bits" })}.`,
      }),
  ],
  [
    /^Cannot write to pin (\S+) multiple times/,
    (_chip, pin) =>
      msg({
        comment: "de: `{pin}` wird an zwei Stellen beschrieben.",
        message: `\`${pin}\` is written in two places.`,
      }),
  ],
  [
    /^Cannot write to input pin (\S+)/,
    (_chip, pin) =>
      msg({
        comment:
          "de: `{pin}` ist ein Eingang und kann nicht beschrieben werden.",
        message: `\`${pin}\` is an input and cannot be written.`,
      }),
  ],
  [
    /^Internal pin (\S+) already defined/,
    (_chip, wire) =>
      msg({
        comment:
          "de: Der Draht `{wire}` wird schon an anderer Stelle beschrieben.",
        message: `Wire \`${wire}\` is already written elsewhere.`,
      }),
  ],
  [
    /^Undefined internal pin name: (\S+)/,
    (_chip, wire) =>
      msg({
        comment: "de: Der Draht `{wire}` wird nirgends beschrieben.",
        message: `Wire \`${wire}\` is never written.`,
      }),
  ],
  [
    /^Looping wire|^Circular pin dependency/,
    () =>
      msg({
        comment: "de: Dieser Draht führt im Kreis.",
        message: `This wire loops back on itself.`,
      }),
  ],
  [
    /^Cannot use chip (\S+) to implement itself/,
    (_chip, name) =>
      msg({
        comment: "de: `{name}` kann nicht in sich selbst stecken.",
        message: `\`${name}\` cannot contain itself.`,
      }),
  ],
  [
    /^Wrong chip name/,
    (chip) =>
      msg({
        comment:
          "de: Der Name nach `CHIP` muss `{chip}` heißen, wie die Datei.",
        message: `The name after \`CHIP\` must be \`${chip}\`, like the file.`,
      }),
  ],
  [
    /^Bus start index should be less than or equal to bus end index/,
    () =>
      msg({
        comment:
          "de: In einem *Bus*-Bereich darf der erste Index nicht größer als der letzte sein.",
        message: `In a *bus* range the first index cannot be larger than the last.`,
      }),
  ],
  [
    /^Sub-bus index out of range \((\S+) has width (\d+)\)/,
    (_chip, pin, width) =>
      msg({
        comment:
          "de: Der Index liegt hinter dem Ende: `{pin}` ist {width} Bit breit.",
        message: `The index is past the end: \`${pin}\` is ${plural(Number(width), { one: "# bit", other: "# bits" })} wide.`,
      }),
  ],
  [
    /^Internal pins \(in this case: (\S+)\) cannot be subscripted or indexed/,
    (_chip, wire) =>
      msg({
        comment: "de: Der Draht `{wire}` ist intern und bekommt keinen Index.",
        message: `Wire \`${wire}\` is internal and cannot take an index.`,
      }),
  ],
  [
    /^Internal pin name cannot be "true" or "false"|^Cannot wire to constant bus/,
    () =>
      msg({
        comment:
          "de: `true` und `false` sind Konstanten und können nicht beschrieben werden.",
        message: `\`true\` and \`false\` are constants and cannot be written.`,
      }),
  ],
  [
    /^Constant bus cannot be subscripted or indexed/,
    () =>
      msg({
        comment: "de: Die Konstanten `true` und `false` bekommen keinen Index.",
        message: `The constants \`true\` and \`false\` cannot take an index.`,
      }),
  ],
  [
    /^The constant bus (\S+) must be in lower-case/,
    (_chip, name) =>
      msg({
        comment: "de: `{name}` wird klein geschrieben.",
        message: `\`${name}\` must be written in lower case.`,
      }),
  ],
  [
    /^Cannot use output pin as input/,
    () =>
      msg({
        comment:
          "de: Ein Ausgang dieses *Chips* kann nicht als Eingang dienen.",
        message: `An output of this *chip* cannot be used as an input.`,
      }),
  ],
];

/** Die Meldung des Kerns ohne „Line n: “. */
export const kern = (meldung: string) => meldung.replace(/^Line \d+: /, "");

/** Die Zeile aus „Line n: …“, wenn die Meldung eine nennt. */
export function zeileAus(meldung: string): number | undefined {
  const zeile = meldung.match(/^Line (\d+): /)?.[1];
  return zeile === undefined ? undefined : Number(zeile);
}

/** Die Randnotiz; ein unbekannter Text bleibt, wie der Kern ihn liefert. */
export function fehlertext(
  meldung: string,
  chip: string,
): MessageDescriptor | string {
  const text = kern(meldung);
  for (const [muster, regel] of REGELN) {
    const fund = text.match(muster);
    if (fund) return regel(chip, ...fund.slice(1));
  }
  return text;
}

/** Der Kern meldet, was er erwartet hätte: Es fehlt ein Zeichen oder ein Wort. */
const FEHLT_ETWAS = /^expected /;

/**
 * Wo die Notiz hingehört: auf dem Token, das fehlt oder falsch ist. Der Parser
 * meldet ein fehlendes Zeichen erst beim nächsten Wort, oft in der nächsten
 * Zeile; es fehlt aber am Ende dessen, was davor steht. Steht das Folgetoken in
 * derselben Zeile, ist es das falsche Token selbst.
 */
export function stelle(
  fehler: CompilationError,
  text: string,
): Span | undefined {
  const { span } = fehler;
  if (!span || !FEHLT_ETWAS.test(kern(fehler.message))) return span;
  // Kommentare werden zu Leerraum, die Positionen bleiben.
  const davor = text
    .slice(0, span.start)
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, (k) => k.replace(/[^\n]/g, " "))
    .trimEnd();
  const amEnde = (): Span => ({
    start: davor.length - 1,
    end: davor.length,
    line: davor.split("\n").length,
  });
  if (davor && text.slice(davor.length, span.start).includes("\n")) {
    return amEnde();
  }
  // Eine leere Stelle bekommt das Wort, das dort steht.
  if (span.start < span.end) return span;
  const wort = text.slice(span.start).match(/^(?:[A-Za-z_]\w*|\S)/)?.[0];
  if (wort) return { ...span, end: span.start + wort.length };
  return davor ? amEnde() : span;
}

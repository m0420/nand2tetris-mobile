// Woran man einen Baustein auf einen Blick erkennt: sein Umriss. Gatter tragen
// die Formen aus dem Kursbuch, Weichen sind Trapeze, Getaktetes hat unten eine
// Kerbe für den Takt. Die Form sagt nur, was der Name schon sagt (Lernschutz).
import { touch } from "../theme/touch";
import type { Flaeche } from "./leitung";

export interface Bausteinform {
  /** Der geschlossene Umriss. */
  umriss: string;
  /** Linien darüber: der Kringel der Verneinung, die Kerbe für den Takt. */
  linien?: string;
  /** So weit laufen die Eingänge in das Kästchen hinein, bis die Form beginnt. */
  hinein: number;
  /** Abstand der Beschriftung vom linken und rechten Rand. */
  textLinks: number;
  textRechts: number;
  /** Rechts ist kein Platz: Der Name des Ausgangs steht unter der Spitze. */
  ausUnten?: boolean;
  /** Rechnet mit ganzen Wörtern: ein zweiter Umriss dahinter. */
  stapel?: boolean;
  /** Groß in der Mitte, z. B. `+`. */
  zeichen?: string;
}

type Art =
  | "not"
  | "and"
  | "nand"
  | "or"
  | "xor"
  | "mux"
  | "dmux"
  | "alu"
  | "speicher"
  | "takt"
  | "rechner"
  | "kasten";

const ARTEN: readonly (readonly [RegExp, Art])[] = [
  [/^Not(16)?$/, "not"],
  [/^And(16)?$/, "and"],
  [/^Nand$/, "nand"],
  [/^Or(16|8Way)?$/, "or"],
  [/^Xor$/, "xor"],
  [/^Mux/, "mux"],
  [/^DMux/, "dmux"],
  [/^ALU/, "alu"],
  [/^(RAM|ROM)\d|^Memory$/, "speicher"],
  [/^(DFF|Bit|[AD]?Register|PC)$/, "takt"],
  [/^(HalfAdder|FullAdder|Add16|Inc16)$/, "rechner"],
];

export const artVon = (name: string): Art =>
  ARTEN.find(([muster]) => muster.test(name))?.[1] ?? "kasten";

const FUSS = 4;
const kreis = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Der Umriss im Kasten eines Bausteins, unter der Zeile mit seinem Namen. */
export function bausteinform(
  name: string,
  { breite: b, hoehe }: Flaeche,
): Bausteinform {
  const o = touch["part-head"];
  const u = hoehe - FUSS;
  const h = u - o;
  const m = o + h / 2;
  const stapel = /16$/.test(name) || undefined;
  const text = { textLinks: 12, textRechts: 12 };
  /** Platz für den Kringel vor dem Pin. */
  const ende = b - 16;
  const kringel = kreis(b - 11.5, m, 4.5);
  /** Ein D von `x` bis `bis`. */
  const bogen = (bis: number) => {
    const r = Math.min(h / 2, bis * 0.55);
    return `M0 ${o}H${bis - r}A${r} ${h / 2} 0 0 1 ${bis - r} ${u}H0Z`;
  };
  const schild = (x: number) =>
    `M${x} ${o}C${b * 0.6} ${o} ${b * 0.86} ${m - h * 0.24} ${b} ${m}C${b * 0.86} ${m + h * 0.24} ${b * 0.6} ${u} ${x} ${u}Q${x + 20} ${m} ${x} ${o}Z`;
  const rechteck = `M8 ${o}H${b - 8}a8 8 0 0 1 8 8V${u - 8}a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V${o + 8}a8 8 0 0 1 8-8Z`;
  const kerbe = `M${b / 2 - 7} ${u}L${b / 2} ${u - 10}L${b / 2 + 7} ${u}`;
  const schraeg = Math.min(16, h * 0.2);
  switch (artVon(name)) {
    case "not":
      return {
        umriss: `M0 ${o}L${ende} ${m}L0 ${u}Z`,
        linien: kringel,
        hinein: 0,
        ...text,
        textLinks: 11,
        textRechts: 0,
        ausUnten: true,
        stapel,
      };
    case "and":
      return { umriss: bogen(b), hinein: 0, ...text, stapel };
    case "nand":
      return {
        umriss: bogen(ende),
        linien: kringel,
        hinein: 0,
        ...text,
        textRechts: 21,
      };
    case "or":
      return {
        umriss: schild(0),
        hinein: 12,
        textLinks: 15,
        textRechts: 13,
        stapel,
      };
    case "xor":
      return {
        umriss: schild(7),
        linien: `M0 ${o}Q20 ${m} 0 ${u}`,
        hinein: 19,
        textLinks: 21,
        textRechts: 13,
      };
    case "mux":
      return {
        umriss: `M0 ${o}L${b} ${o + schraeg}V${u - schraeg}L0 ${u}Z`,
        hinein: 0,
        ...text,
        stapel,
      };
    case "dmux":
      return {
        umriss: `M0 ${o + schraeg}L${b} ${o}V${u}L0 ${u - schraeg}Z`,
        hinein: 0,
        ...text,
      };
    case "alu":
      return {
        umriss: `M0 ${o}L${b} ${o + 24}V${u - 24}L0 ${u}V${m + 12}L12 ${m}L0 ${m - 12}Z`,
        hinein: 0,
        ...text,
      };
    case "speicher":
      return {
        umriss: rechteck,
        linien: `${kerbe}${[-8, 0, 8].map((y) => `M${b / 2 - 9} ${m + y}h18`).join("")}`,
        hinein: 0,
        ...text,
      };
    case "takt":
      return { umriss: rechteck, linien: kerbe, hinein: 0, ...text };
    case "rechner":
      return {
        umriss: rechteck,
        hinein: 0,
        ...text,
        stapel,
        zeichen: name === "Inc16" ? "+1" : "+",
      };
    default:
      return { umriss: rechteck, hinein: 0, ...text };
  }
}

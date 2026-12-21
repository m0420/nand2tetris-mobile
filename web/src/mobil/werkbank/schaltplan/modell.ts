// Das HDL-Modell des Schaltplans (docs/design/umsetzung.md K4). Der Text ist die
// einzige Quelle: Das Modell merkt sich, wo im Text etwas steht, und jede
// Änderung ersetzt genau diese Stellen. Kommentare und Leerzeilen bleiben.
//
// Lernschutz: Ein Draht entsteht nur in `verbinde`, und das braucht beide
// Enden. Neue und doppelte Bausteine haben leere Pins.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { isErr, isOk, Ok } from "@davidsouther/jiffies/result.ts";
import { loadChip, parse } from "@nand2tetris/simulator/chip/builder.js";
import { HDL } from "@nand2tetris/simulator/languages/hdl.js";

export interface Pin {
  name: string;
  breite: number;
}

/** Bits eines Busses, beide Enden eingeschlossen. */
export interface Bereich {
  von: number;
  bis: number;
}

/** Eine Verbindung `pin=wert` in einem Baustein. */
export interface Draht {
  /** Pin des Bausteins (links vom `=`). */
  pin: string;
  /** Busteil links, z. B. "[0..7]", sonst "". */
  teil: string;
  /** Signalname rechts ohne Busteil; `null`, wenn die Seite leer ist. */
  wert: string | null;
  busteil: string;
  von: number;
  /** Position hinter dem `=`. */
  gleich: number;
  /** Die rechte Seite im Text; leer: beide vor dem `,` oder `)`. */
  rhsVon: number;
  rhsBis: number;
}

export interface Teil {
  /** Name und laufende Nummer; gilt nur für diesen Text. */
  id: string;
  name: string;
  von: number;
  bis: number;
  draehte: Draht[];
}

export interface Hdl {
  text: string;
  name: string;
  eingaenge: Pin[];
  ausgaenge: Pin[];
  teile: Teil[];
}

export type Gelesen =
  | { ok: true; hdl: Hdl }
  | { ok: false; grund: "syntax" | "builtin"; zeile?: number };

export interface Signatur {
  ein: Pin[];
  aus: Pin[];
  getaktet: boolean;
}

export type Signaturen = ReadonlyMap<string, Signatur>;

/**
 * Ein Anschluss: Pin eines Bausteins oder, mit `teil: null`, des Chips. Ein
 * Bus-Pin steht mit jedem verdrahteten Stück in einer eigenen Zeile; `bereich`
 * sagt dann, welches gemeint ist.
 */
export interface Stelle {
  teil: string | null;
  pin: string;
  bereich?: Bereich;
}

export type Grund =
  | "zwei-quellen"
  | "zwei-senken"
  | "nur-ueber-bauteil"
  | "breite"
  | "schleife";

export type Verbunden =
  | { art: "text"; text: string }
  /** Die Breiten passen nicht: Die Person wählt, welche Bits gemeint sind. */
  | { art: "bits"; quelle: Stelle; ziel: Stelle; breiten: [number, number] }
  | { art: "nein"; grund: Grund };

/** Welche Bits von Quelle und Ziel; ohne Angabe alle. */
export interface Bits {
  quelle: Bereich;
  ziel: Bereich;
}

export interface Umgebung {
  ordner: string;
  fs: FileSystem;
}

interface Ersatz {
  von: number;
  bis: number;
  neu: string;
}

const ersetze = (text: string, stellen: Ersatz[]) =>
  [...stellen]
    .sort((a, b) => b.von - a.von || b.bis - a.bis)
    .reduce((t, s) => t.slice(0, s.von) + s.neu + t.slice(s.bis), text);

/** Index des nächsten Zeichens, das weder Leerraum noch Kommentar ist. */
function weiter(text: string, i: number): number {
  const muster = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\//y;
  muster.lastIndex = i;
  while (muster.test(text)) i = muster.lastIndex;
  return i;
}

/** Ein Name, den die Grammatik nimmt und den niemand tippt. */
const LEER = "N2TLEER";

/**
 * Die Grammatik verlangt rechts von `=` einen Namen. Für den Schaltplan sind
 * leere Seiten erlaubt: Sie bekommen vor dem Parsen einen Platzhalter.
 */
function auffuellen(text: string) {
  const stellen: number[] = [];
  const muster = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|=/g;
  for (let m = muster.exec(text); m; m = muster.exec(text)) {
    if (m[0] !== "=") continue;
    const k = weiter(text, m.index + 1);
    if (text[k] === "," || text[k] === ")") stellen.push(m.index + 1);
  }
  const voll = ersetze(
    text,
    stellen.map((i) => ({ von: i, bis: i, neu: LEER })),
  );
  /** Position im gefüllten Text → Position im echten Text. */
  const zurueck = (p: number) => {
    let davor = 0;
    for (const stelle of stellen) {
      const hier = stelle + davor;
      if (p <= hier) break;
      if (p < hier + LEER.length) return stelle;
      davor += LEER.length;
    }
    return p - davor;
  };
  return { voll, zurueck };
}

const NAME = /[A-Za-z0-9]*/y;

function leseDraht(
  text: string,
  lhs: { pin: string; start: number; ende: number },
): Draht {
  const gleichZeichen = weiter(text, lhs.ende);
  const gleich = gleichZeichen + 1;
  const k = weiter(text, gleich);
  const links = text.slice(lhs.start, lhs.ende);
  const klammer = links.indexOf("[");
  const draht = {
    pin: lhs.pin,
    teil: klammer < 0 ? "" : links.slice(klammer),
    von: lhs.start,
    gleich,
    rhsVon: k,
  };
  NAME.lastIndex = k;
  const wert = NAME.exec(text)?.[0] ?? "";
  if (wert === "") return { ...draht, wert: null, busteil: "", rhsBis: k };
  const nach = weiter(text, k + wert.length);
  const rhsBis =
    text[nach] === "[" ? text.indexOf("]", nach) + 1 : k + wert.length;
  return {
    ...draht,
    wert,
    busteil: text.slice(k + wert.length, rhsBis).trim(),
    rhsBis,
  };
}

export function lies(text: string): Gelesen {
  const { voll, zurueck } = auffuellen(text);
  const ergebnis = HDL.parse(voll);
  if (!isOk(ergebnis)) {
    const fehler = isErr(ergebnis)
      ? (ergebnis as { err: { span?: { line: number } } }).err
      : undefined;
    return { ok: false, grund: "syntax", zeile: fehler?.span?.line };
  }
  const chip = Ok(ergebnis);
  if (chip.parts === "BUILTIN") return { ok: false, grund: "builtin" };
  const zaehler = new Map<string, number>();
  const pins = (liste: typeof chip.ins): Pin[] =>
    liste.map(({ pin, width }) => ({ name: String(pin), breite: width }));
  return {
    ok: true,
    hdl: {
      text,
      name: chip.name.value,
      eingaenge: pins(chip.ins),
      ausgaenge: pins(chip.outs),
      teile: chip.parts.map((part) => {
        const nummer = zaehler.get(part.name) ?? 0;
        zaehler.set(part.name, nummer + 1);
        return {
          id: `${part.name}#${nummer}`,
          name: part.name,
          von: zurueck(part.span.start),
          bis: zurueck(part.span.end),
          draehte: part.wires.map(({ lhs }) =>
            leseDraht(text, {
              pin: lhs.pin,
              start: zurueck(lhs.span.start),
              ende: zurueck(lhs.span.end),
            }),
          ),
        };
      }),
    },
  };
}

/** Modell → Text: die rechten Seiten des Modells an ihren Stellen. */
export const zuText = (hdl: Hdl): string =>
  ersetze(
    hdl.text,
    hdl.teile.flatMap((t) =>
      t.draehte.flatMap((d) =>
        d.wert === null
          ? []
          : [{ von: d.rhsVon, bis: d.rhsBis, neu: d.wert + d.busteil }],
      ),
    ),
  );

/** Pins und Takt jedes verwendeten Chips; Unbekannte fehlen im Ergebnis. */
export async function ladeSignaturen(
  namen: Iterable<string>,
  /** Der Chip selbst: Sich selbst zu laden endete nie. */
  selbst: string,
  { ordner, fs }: Umgebung,
): Promise<Signaturen> {
  const signaturen = new Map<string, Signatur>();
  for (const name of new Set(namen)) {
    if (name === selbst) continue;
    const ergebnis = await loadChip(name, ordner, fs);
    if (!isOk(ergebnis)) continue;
    const chip = Ok(ergebnis);
    const pins = (seite: typeof chip.ins): Pin[] =>
      [...seite.entries()].map((p) => ({ name: p.name, breite: p.width }));
    signaturen.set(name, {
      ein: pins(chip.ins),
      aus: pins(chip.outs),
      getaktet: chip.clocked,
    });
    chip.remove();
  }
  return signaturen;
}

const istKonstante = (wert: string) => wert === "true" || wert === "false";

const istAusgang = (signaturen: Signaturen, teil: Teil, pin: string) =>
  signaturen.get(teil.name)?.aus.some((p) => p.name === pin) ?? false;

/** Alle Drähte, mit denen ein Ausgang eines Bausteins `signal` treibt. */
const treiber = (hdl: Hdl, signaturen: Signaturen, signal: string) =>
  hdl.teile.flatMap((teil) =>
    teil.draehte
      .filter((d) => d.wert === signal && istAusgang(signaturen, teil, d.pin))
      .map((draht) => ({ teil, draht })),
  );

export const bereichAus = (busteil: string): Bereich | undefined => {
  const m = /^\[\s*(\d+)\s*(?:\.\.\s*(\d+)\s*)?\]$/.exec(busteil);
  if (!m) return undefined;
  return { von: Number(m[1]), bis: Number(m[2] ?? m[1]) };
};

/** `[3]`, `[0..7]`; nichts, wenn der ganze Pin gemeint ist. */
export const busteilVon = (b: Bereich | undefined, breite: number): string =>
  !b || (b.von === 0 && b.bis === breite - 1)
    ? ""
    : b.von === b.bis
      ? `[${b.von}]`
      : `[${b.von}..${b.bis}]`;

const weite = (b: Bereich) => b.bis - b.von + 1;
const trifft = (a: Bereich, b: Bereich) => a.von <= b.bis && b.von <= a.bis;

/** Eindeutiger Name eines Anschlusses: `Nand#0:a`, `Not16#0:in[0..7]`, `:out`. */
export const schluesselVon = (s: Stelle): string =>
  `${s.teil ?? ""}:${s.pin}${
    s.bereich ? `[${s.bereich.von}..${s.bereich.bis}]` : ""
  }`;

export function stelleVon(schluessel: string): Stelle {
  const i = schluessel.indexOf(":");
  const k = schluessel.indexOf("[", i);
  const bereich = k < 0 ? undefined : bereichAus(schluessel.slice(k));
  return {
    teil: schluessel.slice(0, i) || null,
    pin: schluessel.slice(i + 1, k < 0 ? undefined : k),
    ...(bereich && { bereich }),
  };
}

/** Eine Zeile am Baustein: ein Pin oder das verdrahtete Stück eines Busses. */
export interface PinZeile {
  schluessel: string;
  /** Name mit Busteil, wie er am Baustein steht. */
  text: string;
  breite: number;
  /** Fest auf `false` oder `true`. */
  konstante?: 0 | 1;
  /** Ein Signal, das niemand treibt; es steht nur als Name da. */
  ohneQuelle?: string;
  /** Nummer des Drahts am Baustein, der diesen Eingang belegt. */
  draht?: number;
}

export interface Verbindung {
  /** Index in `netze`. */
  netz: number;
  /** Schlüssel der Quelle und des Ziels. */
  von: string;
  nach: string;
  /** Was im Text dafür steht: Baustein und Nummer seines Drahts. */
  teil: string;
  draht: number;
  /** Busteil am Ein- oder Ausgang des Chips, z. B. "[0..7]". */
  busteil: string;
}

export interface Verdrahtung {
  teile: {
    id: string;
    name: string;
    getaktet: boolean;
    ein: PinZeile[];
    aus: PinZeile[];
  }[];
  netze: { name: string; breite: number }[];
  verbindungen: Verbindung[];
}

/** Die Zeilen eines Eingangs: jedes verdrahtete Stück und was noch frei ist. */
function eingangsZeilen(teil: Teil, pin: Pin): PinZeile[] {
  const belegt = teil.draehte.filter(
    (d) => d.pin === pin.name && d.wert !== null,
  );
  const stuecke = belegt.map((d) => bereichAus(d.teil));
  const zeile = (bereich: Bereich | undefined, d?: Draht): PinZeile => ({
    schluessel: schluesselVon({ teil: teil.id, pin: pin.name, bereich }),
    text: pin.name + busteilVon(bereich, pin.breite),
    breite: bereich ? weite(bereich) : pin.breite,
    ...(d && { draht: teil.draehte.indexOf(d) }),
    ...(d && istKonstante(d.wert ?? "")
      ? { konstante: d.wert === "true" ? (1 as const) : (0 as const) }
      : {}),
  });
  if (belegt.length === 0) return [zeile(undefined)];
  const zeilen = belegt.map((d, i) => ({ d, zeile: zeile(stuecke[i], d) }));
  const frei: PinZeile[] = [];
  if (stuecke.every((b) => b)) {
    const offen = (bit: number) =>
      bit < pin.breite &&
      !stuecke.some((b) => b && trifft(b, { von: bit, bis: bit }));
    for (let bit = 0; bit < pin.breite; bit++) {
      if (!offen(bit)) continue;
      const von = bit;
      while (offen(bit + 1)) bit++;
      frei.push(zeile({ von, bis: bit }));
    }
  }
  const anfang = (z: PinZeile) => stelleVon(z.schluessel).bereich?.von ?? 0;
  return [...zeilen.map((z) => z.zeile), ...frei].sort(
    (a, b) => anfang(a) - anfang(b),
  );
}

/** Die Zeilen eines Ausgangs: je Stück eine, auch wenn mehrere Drähte abgehen. */
function ausgangsZeilen(teil: Teil, pin: Pin): PinZeile[] {
  const stuecke = new Map<string, PinZeile>();
  for (const d of teil.draehte) {
    if (d.pin !== pin.name || d.wert === null) continue;
    const bereich = bereichAus(d.teil);
    const schluessel = schluesselVon({ teil: teil.id, pin: pin.name, bereich });
    stuecke.set(schluessel, {
      schluessel,
      text: pin.name + busteilVon(bereich, pin.breite),
      breite: bereich ? weite(bereich) : pin.breite,
    });
  }
  const ganz = schluesselVon({ teil: teil.id, pin: pin.name });
  // Der ganze Pin bleibt greifbar, auch wenn erst ein Stück verdrahtet ist.
  return [
    stuecke.get(ganz) ?? {
      schluessel: ganz,
      text: pin.name,
      breite: pin.breite,
    },
    ...[...stuecke.values()].filter((z) => z.schluessel !== ganz),
  ];
}

/** Was wohin führt, oder was niemand kennt: Baustein oder sein Pin. */
export function verdrahte(
  hdl: Hdl,
  signaturen: Signaturen,
): Verdrahtung | { unbekannt: string; pin?: string } {
  const teile: Verdrahtung["teile"] = [];
  for (const teil of hdl.teile) {
    const signatur = signaturen.get(teil.name);
    if (!signatur) return { unbekannt: teil.name };
    const pins = [...signatur.ein, ...signatur.aus];
    const fremd = teil.draehte.find((d) => !pins.find(nameIst(d.pin)));
    if (fremd) return { unbekannt: teil.name, pin: fremd.pin };
    teile.push({
      id: teil.id,
      name: teil.name,
      getaktet: signatur.getaktet,
      ein: signatur.ein.flatMap((p) => eingangsZeilen(teil, p)),
      aus: signatur.aus.flatMap((p) => ausgangsZeilen(teil, p)),
    });
  }

  const netze: Verdrahtung["netze"] = hdl.eingaenge.map((p) => ({ ...p }));
  /** Signalname → Netz und der Anschluss, der es treibt. */
  const quellen = new Map(
    hdl.eingaenge.map((p, netz) => [
      p.name,
      { netz, von: schluesselVon({ teil: null, pin: p.name }) },
    ]),
  );
  const ausgaenge = new Set(hdl.ausgaenge.map((p) => p.name));
  const verbindungen: Verbindung[] = [];
  const zeileVon = (teil: Teil, d: Draht) =>
    schluesselVon({ teil: teil.id, pin: d.pin, bereich: bereichAus(d.teil) });
  const alle = hdl.teile.flatMap((teil, t) =>
    teil.draehte.flatMap((d, draht) =>
      d.wert === null ? [] : [{ teil, t, d, draht, wert: d.wert }],
    ),
  );
  for (const { teil, t, d, draht, wert } of alle) {
    if (!istAusgang(signaturen, teil, d.pin)) continue;
    const von = zeileVon(teil, d);
    const breite = teile[t].aus.find((z) => z.schluessel === von)?.breite ?? 1;
    if (ausgaenge.has(wert)) {
      verbindungen.push({
        netz: netze.push({ name: wert, breite }) - 1,
        von,
        nach: schluesselVon({ teil: null, pin: wert }),
        teil: teil.id,
        draht,
        busteil: d.busteil,
      });
    } else if (!quellen.has(wert)) {
      quellen.set(wert, { netz: netze.push({ name: wert, breite }) - 1, von });
    }
  }
  for (const { teil, t, d, draht, wert } of alle) {
    if (istAusgang(signaturen, teil, d.pin) || istKonstante(wert)) continue;
    const nach = zeileVon(teil, d);
    const quelle = quellen.get(wert);
    if (!quelle) {
      const zeile = teile[t].ein.find((z) => z.schluessel === nach);
      if (zeile) zeile.ohneQuelle = wert;
      continue;
    }
    verbindungen.push({
      ...quelle,
      nach,
      teil: teil.id,
      draht,
      busteil: d.busteil,
    });
  }
  return { teile, netze, verbindungen };
}

/**
 * Gibt es eine Schleife, die über keinen getakteten Baustein führt? Was aus
 * einem getakteten Baustein kommt, zählt nicht: Es trennt die Schleife auf.
 */
export function kombinatorischeSchleife(v: Verdrahtung): boolean {
  const getaktet = new Set(v.teile.filter((t) => t.getaktet).map((t) => t.id));
  const nach = new Map<string, string[]>();
  for (const { von, nach: ziel } of v.verbindungen) {
    const [a, b] = [stelleVon(von).teil, stelleVon(ziel).teil];
    if (!a || !b || getaktet.has(a)) continue;
    nach.set(a, [...(nach.get(a) ?? []), b]);
  }
  const zustand = new Map<string, "auf dem Pfad" | "fertig">();
  const besuche = (id: string): boolean => {
    const stand = zustand.get(id);
    if (stand) return stand === "auf dem Pfad";
    zustand.set(id, "auf dem Pfad");
    const schleife = (nach.get(id) ?? []).some(besuche);
    zustand.set(id, "fertig");
    return schleife;
  };
  return v.teile.some((t) => besuche(t.id));
}

const nameIst = (name: string) => (p: Pin) => p.name === name;

const teilVon = (hdl: Hdl, id: string | null) =>
  hdl.teile.find((t) => t.id === id);

/** Richtung und Breite eines Anschlusses. */
export function anschluss(
  hdl: Hdl,
  signaturen: Signaturen,
  stelle: Stelle,
): { quelle: boolean; breite: number } | undefined {
  const teil = teilVon(hdl, stelle.teil);
  const signatur = teil && signaturen.get(teil.name);
  const [quellen, ziele] =
    stelle.teil === null
      ? [hdl.eingaenge, hdl.ausgaenge]
      : [signatur?.aus ?? [], signatur?.ein ?? []];
  const quelle = quellen.find(nameIst(stelle.pin));
  const pin = quelle ?? ziele.find(nameIst(stelle.pin));
  return pin && { quelle: quelle !== undefined, breite: pin.breite };
}

/** Schreibt `wert` in eine Verbindung. */
function fuelle(text: string, d: Draht, wert: string): Ersatz {
  if (d.wert !== null) return { von: d.rhsVon, bis: d.rhsBis, neu: wert };
  // Aus `a= ,` wird `a=a,`; steht dort ein Kommentar, bleibt er.
  const luecke = /^\s*$/.test(text.slice(d.gleich, d.rhsVon));
  return { von: d.gleich, bis: luecke ? d.rhsVon : d.gleich, neu: wert };
}

/** Macht die rechte Seite leer: `a= `. */
const leere = (text: string, d: Draht): Ersatz => ({
  von: d.rhsVon,
  bis: d.rhsBis,
  neu: text[d.rhsVon - 1] === "=" ? " " : "",
});

/**
 * Nimmt Verbindungen heraus, jede mit genau einem Komma. Kommentare bleiben,
 * wo sie stehen. Mindestens eine Verbindung muss übrig bleiben.
 */
function streiche(
  text: string,
  { draehte }: Teil,
  weg: ReadonlySet<Draht>,
): Ersatz[] {
  const raus = (von: number, bis: number): Ersatz => ({ von, bis, neu: "" });
  const frei = (von: number, bis: number) => text.slice(von, bis).trim() === "";
  const letzte = draehte.map((d) => weg.has(d)).lastIndexOf(false);
  return draehte.flatMap((d, i) => {
    if (!weg.has(d)) return [];
    // In `a= /* später */ ,` steht der Kommentar vor der leeren Seite.
    const ende = frei(d.gleich, d.rhsVon) ? d.rhsBis : d.gleich;
    if (i < letzte) {
      const komma = weiter(text, d.rhsBis);
      const nach = draehte[i + 1].von;
      const bis = frei(komma + 1, nach) ? nach : komma + 1;
      return frei(ende, komma)
        ? [raus(d.von, bis)]
        : [raus(d.von, ende), raus(komma, bis)];
    }
    // Dahinter bleibt keine mehr: Das Komma davor geht mit.
    const davor = draehte[i - 1].rhsBis;
    const komma = weiter(text, davor);
    const von = frei(davor, komma) ? davor : komma;
    return frei(komma + 1, d.von)
      ? [raus(von, ende)]
      : [raus(von, komma + 1), raus(d.von, ende)];
  });
}

/** Löst Drähte eines Bausteins; der letzte an einem Pin lässt ihn leer da. */
function loese(text: string, teil: Teil, draehte: readonly Draht[]): Ersatz[] {
  const weg = new Set(draehte);
  const leeren: Ersatz[] = [];
  for (const pin of new Set(draehte.map((d) => d.pin))) {
    const alle = teil.draehte.filter((d) => d.pin === pin);
    if (!alle.every((d) => weg.has(d))) continue;
    weg.delete(alle[0]);
    leeren.push(leere(text, alle[0]));
  }
  return [...leeren, ...streiche(text, teil, weg)];
}

/** Schreibt eine ganze Verbindung neu; `pin` trägt seinen Busteil. */
function schreibeUm(text: string, d: Draht, pin: string, wert: string): Ersatz {
  const { bis } = fuelle(text, d, wert);
  return { von: d.von, bis, neu: `${pin}=${wert}` };
}

/**
 * Verbindet `pin` (mit `busteil`) mit `wert`: füllt die leere Seite oder hängt
 * an.
 */
function anhaengen(
  text: string,
  teil: Teil,
  name: string,
  busteil: string,
  wert: string,
): Ersatz {
  const pin = name + busteil;
  const offen = teil.draehte.find((d) => d.pin === name && d.wert === null);
  if (offen) {
    return offen.teil === busteil
      ? fuelle(text, offen, wert)
      : schreibeUm(text, offen, pin, wert);
  }
  const letzter = teil.draehte.at(-1);
  if (!letzter) {
    const zu = text.lastIndexOf(")", teil.bis);
    return { von: zu, bis: zu, neu: `${pin}=${wert}` };
  }
  const danach = weiter(text, letzter.rhsBis);
  if (text[danach] !== ",") {
    return {
      von: letzter.rhsBis,
      bis: letzter.rhsBis,
      neu: `, ${pin}=${wert}`,
    };
  }
  const zu = weiter(text, danach + 1);
  return { von: zu, bis: zu, neu: `${pin}=${wert}` };
}

/** Jedes Bit eines Eingangs bekommt genau ein Signal: Der alte Draht weicht. */
function setzeSenke(
  text: string,
  teil: Teil,
  pin: string,
  busteil: string,
  wert: string,
): Ersatz[] {
  const neu = bereichAus(busteil);
  const alte = teil.draehte.filter((d) => {
    if (d.pin !== pin) return false;
    const alt = bereichAus(d.teil);
    return d.wert === null || !alt || !neu || trifft(alt, neu);
  });
  const [erster, ...rest] = alte;
  if (!erster) return [anhaengen(text, teil, pin, busteil, wert)];
  return [
    erster.teil === busteil
      ? fuelle(text, erster, wert)
      : schreibeUm(text, erster, pin + busteil, wert),
    ...streiche(text, teil, new Set(rest)),
  ];
}

/** Alle Signalnamen, die schon vergeben sind. */
const vergeben = (hdl: Hdl) =>
  new Set([
    ...[...hdl.eingaenge, ...hdl.ausgaenge].map((p) => p.name),
    ...hdl.teile.flatMap((t) => t.draehte.map((d) => d.wert ?? "")),
  ]);

/** `w1`, `w2`, …: der nächste freie Name, wenn keiner genannt wird. */
export function freierName(hdl: Hdl): string {
  const da = vergeben(hdl);
  let n = 1;
  while (da.has(`w${n}`)) n++;
  return `w${n}`;
}

/** Bausteine, an denen noch kein einziger Draht hängt. */
export const unverdrahtet = (hdl: Hdl): Teil[] =>
  hdl.teile.filter((t) => t.draehte.every((d) => d.wert === null));

/**
 * Nimmt offene Pins (`b= `) aus dem Text. HDL kennt sie nicht: Ein Pin, an dem
 * nichts hängt, wird dort einfach nicht genannt.
 *
 * - `"leerraum"` überschreibt sie samt unverdrahteten Bausteinen mit
 *   Leerzeichen, für den Simulator: Alle Stellen im Text bleiben, wo sie sind.
 * - `"weg"` streicht sie für die Datei. Unverdrahtete Bausteine und Kommentare
 *   bleiben stehen.
 */
export function ohneOffene(hdl: Hdl, wie: "leerraum" | "weg"): string {
  const { text } = hdl;
  const leer = new Set(unverdrahtet(hdl));
  const stellen = hdl.teile.flatMap((teil) => {
    if (leer.has(teil)) {
      return wie === "weg" ? [] : [{ von: teil.von, bis: teil.bis, neu: "" }];
    }
    const offen = teil.draehte.filter((d) => d.wert === null);
    return streiche(text, teil, new Set(offen));
  });
  if (wie === "weg") return ersetze(text, stellen);
  return ersetze(
    text,
    stellen.map((s) => ({
      ...s,
      neu: text.slice(s.von, s.bis).replace(/[^\n]/g, " "),
    })),
  );
}

/** Der Text, mit dem auch eine halb fertige Schaltung schon rechnet. */
export function rechenbar(text: string): string {
  const gelesen = lies(text);
  return gelesen.ok ? ohneOffene(gelesen.hdl, "leerraum") : text;
}

/** Rechnete der Chip im Kreis? Über getaktete Teile darf er das. */
async function bildetSchleife(
  text: string,
  signaturen: Signaturen,
  { ordner, fs }: Umgebung,
): Promise<boolean> {
  const gelesen = lies(text);
  if (!gelesen.ok) return false;
  const v = verdrahte(gelesen.hdl, signaturen);
  if (!("unbekannt" in v) && kombinatorischeSchleife(v)) return true;
  // Der Simulator kennt den Takt je Pin und hat das letzte Wort.
  const gebaut = await parse(
    ohneOffene(gelesen.hdl, "leerraum"),
    ordner,
    undefined,
    fs,
  );
  if (isOk(gebaut)) {
    Ok(gebaut).remove();
    return false;
  }
  return /Circular pin dependency|Looping wire/.test(
    (gebaut as { err: { message: string } }).err.message,
  );
}

const nein = (grund: Grund): Verbunden => ({ art: "nein", grund });

/**
 * Verbindet zwei Anschlüsse, die die Person beide genannt hat, in beliebiger
 * Reihenfolge. Passen die Breiten nicht, fragt das Ergebnis nach den Bits. Ein
 * neuer Draht von Bauteil zu Bauteil heißt `w1`, `w2`, …; umbenennen geht
 * danach.
 */
export async function verbinde(
  hdl: Hdl,
  signaturen: Signaturen,
  a: Stelle,
  b: Stelle,
  umgebung: Umgebung,
  bits?: Bits,
): Promise<Verbunden> {
  const erst = anschluss(hdl, signaturen, a);
  const dann = anschluss(hdl, signaturen, b);
  if (!erst || !dann) return nein("nur-ueber-bauteil");
  if (erst.quelle === dann.quelle) {
    return nein(erst.quelle ? "zwei-quellen" : "zwei-senken");
  }
  const [von, nach] = erst.quelle ? [a, b] : [b, a];
  const [breiteVon, breiteNach] = erst.quelle
    ? [erst.breite, dann.breite]
    : [dann.breite, erst.breite];
  if (von.teil === null && nach.teil === null) {
    return nein("nur-ueber-bauteil");
  }
  const q = bits?.quelle ?? von.bereich ?? { von: 0, bis: breiteVon - 1 };
  const z = bits?.ziel ?? nach.bereich ?? { von: 0, bis: breiteNach - 1 };
  if (weite(q) !== weite(z)) {
    return bits
      ? nein("breite")
      : {
          art: "bits",
          quelle: von,
          ziel: nach,
          breiten: [breiteVon, breiteNach],
        };
  }
  const qTeil = busteilVon(q, breiteVon);
  const zTeil = busteilVon(z, breiteNach);

  const { text } = hdl;
  const quelle = teilVon(hdl, von.teil);
  const senke = teilVon(hdl, nach.teil);
  const stellen: Ersatz[] = [];
  if (!senke) {
    // Ziel ist ein Ausgang des Chips: Was diese Bits bisher trieb, verschwindet.
    if (!quelle) return nein("nur-ueber-bauteil");
    const bisher = treiber(hdl, signaturen, nach.pin).filter((t) => {
      const alt = bereichAus(t.draht.busteil);
      return !alt || trifft(alt, z);
    });
    const istDieser = (t: (typeof bisher)[number]) =>
      t.teil === quelle &&
      t.draht.pin === von.pin &&
      t.draht.teil === qTeil &&
      t.draht.busteil === zTeil;
    if (bisher.length === 1 && istDieser(bisher[0])) {
      return { art: "text", text };
    }
    const alte = bisher.filter((t) => !istDieser(t));
    if (alte.length === bisher.length) {
      // Trieb derselbe Pin diese Bits schon, wird seine Verbindung zur neuen.
      const i = alte.findIndex(
        (t) => t.teil === quelle && t.draht.pin === von.pin,
      );
      const [eigener] = i < 0 ? [] : alte.splice(i, 1);
      const wert = nach.pin + zTeil;
      stellen.push(
        eigener
          ? schreibeUm(text, eigener.draht, von.pin + qTeil, wert)
          : anhaengen(text, quelle, von.pin, qTeil, wert),
      );
    }
    for (const teil of new Set(alte.map((t) => t.teil))) {
      const draehte = alte.filter((t) => t.teil === teil).map((t) => t.draht);
      stellen.push(...loese(text, teil, draehte));
    }
  } else if (!quelle) {
    stellen.push(...setzeSenke(text, senke, nach.pin, zTeil, von.pin + qTeil));
  } else {
    const ausgaenge = new Set(hdl.ausgaenge.map((p) => p.name));
    const vorhanden = quelle.draehte.find(
      (d) =>
        d.pin === von.pin &&
        d.wert !== null &&
        busteilVon(bereichAus(d.teil), breiteVon) === qTeil &&
        !ausgaenge.has(d.wert),
    )?.wert;
    const draht = vorhanden ?? freierName(hdl);
    if (!vorhanden) {
      stellen.push(anhaengen(text, quelle, von.pin, qTeil, draht));
    }
    stellen.push(...setzeSenke(text, senke, nach.pin, zTeil, draht));
  }
  const neu = ersetze(text, stellen);
  if (await bildetSchleife(neu, signaturen, umgebung)) return nein("schleife");
  return { art: "text", text: neu };
}

/** Legt einen Eingang eines Bausteins fest auf `false` oder `true`. */
export function setzeKonstante(hdl: Hdl, senke: Stelle, wert: 0 | 1): string {
  const teil = teilVon(hdl, senke.teil);
  if (!teil) return hdl.text;
  const busteil = senke.bereich
    ? busteilVon(senke.bereich, Number.POSITIVE_INFINITY)
    : "";
  return ersetze(
    hdl.text,
    setzeSenke(hdl.text, teil, senke.pin, busteil, wert ? "true" : "false"),
  );
}

/** Gibt einem inneren Draht einen neuen Namen, überall wo er steht. */
export function benenneUm(
  hdl: Hdl,
  alt: string,
  neu: string,
): string | undefined {
  if (neu === alt) return hdl.text;
  if (
    !/^[A-Za-z][A-Za-z0-9]*$/.test(neu) ||
    istKonstante(neu) ||
    vergeben(hdl).has(neu)
  ) {
    return undefined;
  }
  return ersetze(
    hdl.text,
    hdl.teile.flatMap((t) =>
      t.draehte
        .filter((d) => d.wert === alt)
        .map((d) => ({ von: d.rhsVon, bis: d.rhsBis, neu: neu + d.busteil })),
    ),
  );
}

/** Entfernt genau einen Draht: Nummer `draht` am Baustein `id`. */
export function entferneDraht(
  hdl: Hdl,
  signaturen: Signaturen,
  id: string,
  draht: number,
): string {
  const teil = teilVon(hdl, id);
  const d = teil?.draehte[draht];
  if (!teil || !d || d.wert === null) return hdl.text;
  const ersatz =
    // Ein Stück eines Busses und ein zweiter Draht am Ausgang gehen ganz.
    d.teil !== "" || istAusgang(signaturen, teil, d.pin)
      ? loese(hdl.text, teil, [d])
      : [leere(hdl.text, d)];
  return ersetze(hdl.text, ersatz);
}

/** Die Zeile(n) eines Bausteins, samt Zeilenende, wenn er allein steht. */
function anweisung(text: string, teil: Teil): Ersatz {
  const zeile = text.lastIndexOf("\n", teil.von) + 1;
  const ende = text.indexOf("\n", teil.bis);
  const allein =
    text.slice(zeile, teil.von).trim() === "" &&
    ende >= 0 &&
    text.slice(teil.bis, ende).trim() === "";
  return allein
    ? { von: zeile, bis: ende + 1, neu: "" }
    : { von: teil.von, bis: teil.bis, neu: "" };
}

/** Entfernt einen Baustein und die Drähte, die an seinen Ausgängen hingen. */
export function entferneTeil(
  hdl: Hdl,
  signaturen: Signaturen,
  id: string,
): string {
  const teil = teilVon(hdl, id);
  if (!teil) return hdl.text;
  const { text } = hdl;
  const chipPins = new Set(
    [...hdl.eingaenge, ...hdl.ausgaenge].map((p) => p.name),
  );
  const verwaist = new Set(
    teil.draehte
      .filter((d) => d.wert !== null && istAusgang(signaturen, teil, d.pin))
      .map((d) => d.wert as string)
      .filter(
        (wert) =>
          !chipPins.has(wert) &&
          treiber(hdl, signaturen, wert).every((t) => t.teil === teil),
      ),
  );
  return ersetze(text, [
    anweisung(text, teil),
    ...hdl.teile
      .filter((t) => t !== teil)
      .flatMap((t) =>
        t.draehte
          .filter(
            (d) =>
              verwaist.has(d.wert ?? "") && !istAusgang(signaturen, t, d.pin),
          )
          .map((d) => leere(text, d)),
      ),
  ]);
}

/** Die Zeile, die die Vorlagen des Kurses für die Lösung frei halten. */
const PLATZHALTER = "//// Replace this comment with your code.";

/** Ein Baustein mit leeren Pins, wie ihn auch das Bauteile-Blatt einsetzt. */
export const leererBaustein = (name: string, signatur: Signatur) =>
  `${name}(${[...signatur.ein, ...signatur.aus]
    .map((p) => `${p.name}= `)
    .join(", ")});`;

/** Setzt einen Baustein ans Ende von PARTS. */
export function fuegeEin(hdl: Hdl, baustein: string): string {
  const { text } = hdl;
  const letzter = hdl.teile.at(-1);
  if (!letzter) {
    if (text.includes(PLATZHALTER)) {
      return text.replace(PLATZHALTER, () => baustein);
    }
    const parts = /PARTS:/.exec(text);
    if (!parts) return text;
    const nach = parts.index + parts[0].length;
    return ersetze(text, [{ von: nach, bis: nach, neu: `\n    ${baustein}` }]);
  }
  const zeile = text.lastIndexOf("\n", letzter.von) + 1;
  const einzug = /^[ \t]*/.exec(text.slice(zeile))?.[0] ?? "";
  // Ein Kommentar hinter dem letzten Baustein gehört zu ihm.
  const rest = /[ \t]*(\/\/[^\n]*)?/y;
  rest.lastIndex = letzter.bis;
  rest.exec(text);
  const nach = rest.lastIndex;
  return ersetze(text, [
    { von: nach, bis: nach, neu: `\n${einzug}${baustein}` },
  ]);
}

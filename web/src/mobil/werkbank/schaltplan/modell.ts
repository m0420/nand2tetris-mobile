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
import {
  kombinatorischeSchleife,
  type Netz,
  type Netzliste,
  type Pin,
} from "./netzliste";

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

/** Ein Anschluss: Pin eines Bausteins oder, mit `teil: null`, des Chips. */
export interface Stelle {
  teil: string | null;
  pin: string;
}

export type Grund =
  | "zwei-quellen"
  | "zwei-senken"
  | "nur-ueber-bauteil"
  | "breite"
  | "bus"
  | "schleife"
  | "name";

export type Verbunden =
  | { art: "text"; text: string }
  /** Ein Draht von Bauteil zu Bauteil braucht noch einen Namen. */
  | { art: "name" }
  | { art: "nein"; grund: Grund; breiten?: [number, number] };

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

/** Netze für die Führung, oder was niemand kennt: Baustein oder sein Pin. */
export function netzliste(
  hdl: Hdl,
  signaturen: Signaturen,
): { netzliste: Netzliste } | { unbekannt: string; pin?: string } {
  const netze: Netz[] = [];
  const nachName = new Map<string, Netz>();
  const neu = (netz: Netz) => {
    netze.push(netz);
    return netz;
  };
  const netz = (name: string) => {
    let da = nachName.get(name);
    if (!da) {
      const eingang = hdl.eingaenge.findIndex((p) => p.name === name);
      da = neu({
        name,
        treiber: eingang < 0 ? null : { baustein: null, pin: eingang },
        senken: [],
      });
      nachName.set(name, da);
    }
    return da;
  };
  const konstanten = new Map<string, Netz>();
  const eingang = new Set(hdl.eingaenge.map((p) => p.name));
  const ausgang = new Set(hdl.ausgaenge.map((p) => p.name));

  const senken: (() => void)[] = [];
  const bausteine: Netzliste["bausteine"] = [];
  for (const teil of hdl.teile) {
    const signatur = signaturen.get(teil.name);
    const pins = signatur && [...signatur.ein, ...signatur.aus];
    if (!signatur || !pins) return { unbekannt: teil.name };
    const fremd = teil.draehte.find((d) => !pins.find(nameIst(d.pin)));
    if (fremd) return { unbekannt: teil.name, pin: fremd.pin };
    const zeilen = (seite: Pin[], jeZeile: (d: Draht, i: number) => void) => {
      const ergebnis: Pin[] = [];
      for (const pin of seite) {
        const belegt = teil.draehte.filter(
          (d) => d.pin === pin.name && d.wert !== null,
        );
        for (const d of belegt) {
          jeZeile(d, ergebnis.length);
          const bus = d.busteil ? `=${d.wert}${d.busteil}` : "";
          ergebnis.push({ ...pin, teil: d.teil + bus || undefined });
        }
        if (belegt.length === 0) ergebnis.push({ ...pin });
      }
      return ergebnis;
    };
    bausteine.push({
      id: teil.id,
      name: teil.name,
      getaktet: signatur.getaktet,
      eingaenge: zeilen(signatur.ein, (d, i) => {
        const wert = d.wert as string;
        // Erst alle Treiber, dann die Senken.
        senken.push(() => {
          let ziel: Netz;
          if (istKonstante(wert)) {
            ziel =
              konstanten.get(wert) ??
              neu({
                name: wert,
                treiber: null,
                senken: [],
                konstante: wert === "true" ? 1 : 0,
              });
            konstanten.set(wert, ziel);
          } else {
            ziel = netz(wert);
          }
          ziel.senken.push({ baustein: teil.id, pin: i });
        });
      }),
      ausgaenge: zeilen(signatur.aus, (d, i) => {
        const wert = d.wert as string;
        const von = { baustein: teil.id, pin: i };
        // Teile eines Bus-Ausgangs und doppelte Treiber bekommen eine eigene
        // Fahne statt einer Leitung, die es so nicht gibt.
        const stueck =
          eingang.has(wert) ||
          (ausgang.has(wert) && treiber(hdl, signaturen, wert).length > 1) ||
          nachName.get(wert)?.treiber;
        if (stueck || d.busteil) {
          neu({ name: wert + d.busteil, treiber: von, senken: [] });
        } else {
          netz(wert).treiber = von;
        }
      }),
    });
  }
  for (const senke of senken) senke();
  hdl.ausgaenge.forEach((pin, i) => {
    const von = treiber(hdl, signaturen, pin.name);
    if (von.length === 1 && !von[0].draht.busteil) {
      netz(pin.name).senken.push({ baustein: null, pin: i });
    }
  });
  return {
    netzliste: {
      eingaenge: hdl.eingaenge,
      ausgaenge: hdl.ausgaenge,
      bausteine,
      netze,
    },
  };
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

/** Nimmt eine Verbindung samt Komma heraus. */
function streiche(text: string, teil: Teil, d: Draht): Ersatz {
  const i = teil.draehte.indexOf(d);
  if (i > 0) return { von: teil.draehte[i - 1].rhsBis, bis: d.rhsBis, neu: "" };
  return { von: d.von, bis: teil.draehte[1].von, neu: "" };
}

/** Löst, was ein Ausgang schreibt: leer, wenn es sein einziger Draht ist. */
const loese = (text: string, teil: Teil, d: Draht): Ersatz =>
  teil.draehte.filter((e) => e.pin === d.pin).length > 1
    ? streiche(text, teil, d)
    : leere(text, d);

/** Verbindet `pin` mit `wert`: füllt die leere Seite oder hängt an. */
function anhaengen(
  text: string,
  teil: Teil,
  pin: string,
  wert: string,
): Ersatz {
  const offen = teil.draehte.find((d) => d.pin === pin && d.wert === null);
  if (offen) return fuelle(text, offen, wert);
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

/** Ein Senken-Pin bekommt genau ein Signal. */
function setzeSenke(
  text: string,
  teil: Teil,
  pin: string,
  wert: string,
): Ersatz {
  const da = teil.draehte.find((d) => d.pin === pin);
  return da ? fuelle(text, da, wert) : anhaengen(text, teil, pin, wert);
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

/** Ohne die leeren Seiten: Das versteht der Simulator. */
const ohneLeere = (hdl: Hdl) =>
  ersetze(
    hdl.text,
    hdl.teile
      .filter((t) => t.draehte.some((d) => d.wert === null))
      .map((t) => {
        const voll = t.draehte
          .filter((d) => d.wert !== null)
          .map((d) => hdl.text.slice(d.von, d.rhsBis));
        return {
          von: t.von,
          bis: t.bis,
          neu: voll.length > 0 ? `${t.name}(${voll.join(", ")});` : "",
        };
      }),
  );

/** Rechnete der Chip im Kreis? Über getaktete Teile darf er das. */
async function bildetSchleife(
  text: string,
  signaturen: Signaturen,
  { ordner, fs }: Umgebung,
): Promise<boolean> {
  const gelesen = lies(text);
  if (!gelesen.ok) return false;
  const netze = netzliste(gelesen.hdl, signaturen);
  if ("netzliste" in netze && kombinatorischeSchleife(netze.netzliste)) {
    return true;
  }
  // Der Simulator kennt den Takt je Pin und hat das letzte Wort.
  const gebaut = await parse(ohneLeere(gelesen.hdl), ordner, undefined, fs);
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
 * Reihenfolge. `name` ist der Name eines neuen Drahts von Bauteil zu Bauteil;
 * leer heißt `w1`, `w2`, ….
 */
export async function verbinde(
  hdl: Hdl,
  signaturen: Signaturen,
  a: Stelle,
  b: Stelle,
  umgebung: Umgebung,
  name?: string,
): Promise<Verbunden> {
  const erst = anschluss(hdl, signaturen, a);
  const dann = anschluss(hdl, signaturen, b);
  if (!erst || !dann) return nein("nur-ueber-bauteil");
  if (erst.quelle === dann.quelle) {
    return nein(erst.quelle ? "zwei-quellen" : "zwei-senken");
  }
  const [von, nach] = erst.quelle ? [a, b] : [b, a];
  if (von.teil === null && nach.teil === null) {
    return nein("nur-ueber-bauteil");
  }
  if (erst.breite !== dann.breite) {
    const breiten: [number, number] = erst.quelle
      ? [erst.breite, dann.breite]
      : [dann.breite, erst.breite];
    return { art: "nein", grund: "breite", breiten };
  }
  if (erst.breite > 1) return nein("bus");

  const { text } = hdl;
  const quelle = teilVon(hdl, von.teil);
  const senke = teilVon(hdl, nach.teil);
  const stellen: Ersatz[] = [];
  if (!senke) {
    // Ziel ist ein Ausgang des Chips: Der alte Draht dorthin verschwindet.
    if (!quelle) return nein("nur-ueber-bauteil");
    const bisher = treiber(hdl, signaturen, nach.pin);
    const schon = bisher.some(
      (t) => t.teil === quelle && t.draht.pin === von.pin,
    );
    if (schon && bisher.length === 1) return { art: "text", text };
    for (const t of bisher) {
      if (t.teil !== quelle || t.draht.pin !== von.pin) {
        stellen.push(loese(text, t.teil, t.draht));
      }
    }
    if (!schon) stellen.push(anhaengen(text, quelle, von.pin, nach.pin));
  } else if (!quelle) {
    stellen.push(setzeSenke(text, senke, nach.pin, von.pin));
  } else {
    const ausgaenge = new Set(hdl.ausgaenge.map((p) => p.name));
    const vorhanden = quelle.draehte.find(
      (d) =>
        d.pin === von.pin &&
        d.wert !== null &&
        d.teil === "" &&
        !ausgaenge.has(d.wert),
    )?.wert;
    let draht = vorhanden;
    if (draht === undefined || draht === null) {
      if (name === undefined) return { art: "name" };
      draht = name.trim() || freierName(hdl);
      if (
        !/^[A-Za-z][A-Za-z0-9]*$/.test(draht) ||
        istKonstante(draht) ||
        vergeben(hdl).has(draht)
      ) {
        return nein("name");
      }
      stellen.push(anhaengen(text, quelle, von.pin, draht));
    }
    stellen.push(setzeSenke(text, senke, nach.pin, draht));
  }
  const neu = ersetze(text, stellen);
  if (await bildetSchleife(neu, signaturen, umgebung)) return nein("schleife");
  return { art: "text", text: neu };
}

/** Entfernt den Draht, der an dieser Senke endet. */
export function entferneDraht(
  hdl: Hdl,
  signaturen: Signaturen,
  senke: Stelle,
): string {
  const { text } = hdl;
  const teil = teilVon(hdl, senke.teil);
  if (!teil) {
    return ersetze(
      text,
      treiber(hdl, signaturen, senke.pin).map((t) =>
        loese(text, t.teil, t.draht),
      ),
    );
  }
  return ersetze(
    text,
    teil.draehte
      .filter((d) => d.pin === senke.pin && d.wert !== null)
      .map((d) => leere(text, d)),
  );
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

// Der Schaltplan der Werkbank (kapitel-1.md 2.4). Der Text ist die einzige
// Quelle: Diese Ansicht liest ihn und schreibt jede Änderung als Text zurück,
// durch den Editor, damit Rückgängig für beide gilt.
//
// Lernschutz: Ein Draht entsteht nur aus zwei Anschlüssen, die die Person
// nennt. Nichts wird vorgeschlagen oder als passend hervorgehoben.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { t } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import type { Span } from "@nand2tetris/simulator/languages/base.js";
import {
  Profiler,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { EditorGriff } from "../../../shell/editor";
import { signal } from "../../../shell/feedback";
import { allowedParts } from "../../../shell/part_picker";
import { dauer } from "../../theme/bewegung";
import { dauerMs, dynamik } from "../../theme/tokens.gen";
import { touch } from "../../theme/touch";
import { Aktionsring } from "../../ui/aktionsring";
import { Knopf } from "../../ui/knopf";
import { markiert } from "../../ui/markiert";
import {
  bausteinName,
  type Netzbild,
  pinSchluessel,
  Schaltbild,
  type SchaltbildGriff,
} from "../../ui/schaltbild";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../../ui/symbol";
import { Text } from "../../ui/text";
import { useBildschirmZustand } from "../../zustand/bildschirm_zustand";
import { BauteilBlatt } from "../bauteil_blatt";
import { layoutPfad } from "../eingaenge";
import { ListenBlatt, NameBlatt, TeilBlatt } from "./blaetter";
import {
  type Bereich,
  fuehre,
  rahmenSchluessel,
  raste,
  rasteRahmen,
  rechtsNeben,
  weiche,
} from "./fuehrung";
import type { Bild } from "./geometrie";
import {
  beiTipp,
  type Ereignis,
  einpassen,
  type Flaeche,
  fang,
  type Geste,
  geste,
  lupenOrt,
  RUHE,
  rahmenHoehe,
  rollen,
  rollSchritt,
  type Sicht,
  teilEcke,
  trefferPin,
  type Wirkung,
  type Ziel,
  zoomAn,
  zuBild,
  zurStrecke,
  zuWelt,
  zweiFinger,
} from "./gesten";
import {
  aendereLayout,
  entfernt,
  haltFest,
  lagenVon,
  liesPlaetze,
  liesRahmen,
  merke as merkeNummern,
  naechsteNr,
  neuerVerlauf,
  nummern,
  ordne,
  type Platz,
  schreibePlaetze,
  schreibeRahmen,
  sieh,
  trage,
  type Verlauf,
} from "./layout";
import {
  entferneDraht,
  entferneTeil,
  freierName,
  fuegeEin,
  type Hdl,
  ladeSignaturen,
  leererBaustein,
  lies,
  netzliste,
  type Signaturen,
  type Stelle,
  type Verbunden,
  verbinde,
} from "./modell";
import {
  kombinatorischeSchleife,
  type Lagen,
  type Netz,
  type Netzliste,
  type Punkt,
} from "./netzliste";

/** Ein Signal aus der laufenden Simulation. */
export interface Signal {
  wert: number;
  breite: number;
}

export interface SchaltplanGriff {
  oeffneBauteile: () => void;
  oeffneListe: () => void;
}

export interface SchaltplanProps {
  chip: string;
  /** Zweistellig; im freien Modus "eigene". */
  kapitel: string;
  ordner: string;
  fs: FileSystem;
  text: string;
  /** Der letzte lesbare Text; er bleibt bei einem Syntaxfehler sichtbar. */
  gueltig?: string;
  /** Nach Signalname; fehlt, wenn der Text nicht übersetzt ist. */
  signale?: ReadonlyMap<string, Signal>;
  /** Der eingebaute Chip läuft: Die Zeichnung ist nur zum Ansehen. */
  eingebaut?: boolean;
  eingaenge: {
    fest: Readonly<Record<string, number>>;
    wert: (pin: string) => number;
    druecke: (pin: string) => void;
    lasseLos: (pin: string) => void;
    brichAb: (pin: string) => void;
    kippe: (pin: string) => void;
    loeseAlle: () => void;
  };
  editor: RefObject<Pick<
    EditorGriff,
    "ersetze" | "rueckgaengig" | "wiederholen"
  > | null>;
  onZumFehler: () => void;
  onImText: (span: Span) => void;
  onBusEingang: () => void;
  teststaende?: () => ProgressData["files"];
  griff?: Ref<SchaltplanGriff>;
  /** Die Takt-Taste, nur bei getakteten Chips; sie steht rechts in der Leiste. */
  takt?: ReactNode;
}

interface Modell {
  hdl: Hdl;
  sigs: Signaturen;
  netze: Netzliste;
}

type Sperre =
  | { grund: "syntax"; zeile?: number }
  | { grund: "builtin" | "schleife" }
  | { grund: "unbekannt"; name: string; pin?: string };

/** Der zuletzt gezeichnete gültige Stand je Chip; er übersteht den Ansichtswechsel. */
const staende = new Map<string, Modell>();
/** Wer im Text wer ist, je Layout-Datei; Rückgängig und Wiederholen brauchen es. */
const verlaeufe = new Map<string, Verlauf>();
const verlaufVon = (pfad: string): Verlauf => {
  const verlauf = verlaeufe.get(pfad) ?? neuerVerlauf();
  verlaeufe.set(pfad, verlauf);
  return verlauf;
};

/** Nur die Anschlüsse des Chips, ohne seine Bausteine. */
function ohneBausteine(hdl: Hdl): Modell | undefined {
  const leer = { ...hdl, teile: [] };
  const netze = netzliste(leer, new Map());
  return "unbekannt" in netze
    ? undefined
    : { hdl: leer, sigs: new Map(), netze: netze.netzliste };
}

const istAx = () => document.documentElement.dataset.schrift === "ax";

/** Beschriftungen wachsen mit der Systemschrift, höchstens 1,35-fach. */
const schriftFaktor = () => {
  const wurzel = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return Math.max(
    1,
    Math.min(dynamik["bar-max-scale"], (wurzel || 17) / dynamik.base),
  );
};

const stelleVon = (schluessel: string): Stelle => {
  const i = schluessel.indexOf(":");
  return {
    teil: schluessel.slice(0, i) || null,
    pin: schluessel.slice(i + 1),
  };
};

const innen = (
  k: { x: number; y: number; breite: number; hoehe: number },
  p: Punkt,
) => p.x >= k.x && p.x <= k.x + k.breite && p.y >= k.y && p.y <= k.y + k.hoehe;

/** Alle Anschlüsse, die ein Finger treffen kann. */
function anschlussPunkte(bild: Bild) {
  return [
    ...bild.anschluesse.map((a) => ({
      schluessel: pinSchluessel(null, a.pin.name),
      x: a.pin.x,
      y: a.pin.y,
    })),
    // Die Blase eines Ausgangs gehört zu seinem Anschluss.
    ...bild.anschluesse
      .filter((a) => a.art === "ausgang")
      .map((a) => ({
        schluessel: pinSchluessel(null, a.pin.name),
        x: a.pin.x + touch["io-stub"],
        y: a.pin.y,
      })),
    ...bild.bausteine.flatMap((b) =>
      b.pins.map((p) => ({
        schluessel: pinSchluessel(b.id, p.name),
        x: p.x,
        y: p.y,
      })),
    ),
  ];
}

const kaesten = (bild: Bild) => [
  ...bild.bausteine,
  ...bild.anschluesse,
  ...[...bild.schilder, ...bild.fahnen, ...bild.konstanten].map(
    (s) => s.kasten,
  ),
];

/** Breite eines Netzes und seine Tiefe hinter den Eingängen. */
function netzMasse(netze: Netzliste) {
  const teil = new Map(netze.bausteine.map((b) => [b.id, b]));
  const eingangsNetze = new Map<string, number[]>();
  netze.netze.forEach((netz, n) => {
    for (const s of netz.senken) {
      if (s.baustein === null) continue;
      eingangsNetze.set(s.baustein, [
        ...(eingangsNetze.get(s.baustein) ?? []),
        n,
      ]);
    }
  });
  const tiefen = new Map<number, number>();
  const tiefe = (n: number): number => {
    const schon = tiefen.get(n);
    if (schon !== undefined) return schon;
    tiefen.set(n, 0);
    const von = netze.netze[n].treiber?.baustein;
    const ergebnis =
      !von || teil.get(von)?.getaktet
        ? 0
        : 1 + Math.max(0, ...(eingangsNetze.get(von) ?? []).map(tiefe));
    tiefen.set(n, ergebnis);
    return ergebnis;
  };
  const bus = (netz: Netz) =>
    [
      netz.treiber &&
        (netz.treiber.baustein === null
          ? netze.eingaenge[netz.treiber.pin]
          : teil.get(netz.treiber.baustein)?.ausgaenge[netz.treiber.pin]),
      ...netz.senken.map((s) =>
        s.baustein === null
          ? netze.ausgaenge[s.pin]
          : teil.get(s.baustein)?.eingaenge[s.pin],
      ),
    ].some((pin) => (pin?.breite ?? 1) > 1);
  return netze.netze.map((netz, n) => ({ tiefe: tiefe(n), bus: bus(netz) }));
}

function notizText(nein: Extract<Verbunden, { art: "nein" }>): string {
  const [von = 0, nach = 0] = nein.breiten ?? [];
  switch (nein.grund) {
    case "zwei-quellen":
      return t`Both ends send a signal. A wire goes from a source to a target.`;
    case "zwei-senken":
      return t`Both ends receive a signal. A wire goes from a source to a target.`;
    case "nur-ueber-bauteil":
      return t`A *chip* input reaches a *chip* output only through a part.`;
    case "breite":
      return t`Widths differ: the source is ${von} bits, the target ${nach} bits.`;
    case "bus":
      return t`Connect a *bus* in the text.`;
    case "schleife":
      return t`This wire would form a loop without a \`DFF\`.`;
    case "name":
      return t`A new wire needs an unused name of letters and digits.`;
  }
}

export function Schaltplan({
  chip,
  kapitel,
  ordner,
  fs,
  text,
  gueltig,
  signale,
  eingebaut,
  eingaenge,
  editor,
  onZumFehler,
  onImText,
  onBusEingang,
  teststaende,
  griff,
  takt,
}: SchaltplanProps) {
  const { t } = useLingui();

  // --- Text → Modell -------------------------------------------------------
  const gelesen = useMemo(() => lies(text), [text]);
  const sichtbar = useMemo(
    () => (gelesen.ok || gueltig === undefined ? gelesen : lies(gueltig)),
    [gelesen, gueltig],
  );
  const namen = sichtbar.ok
    ? [...new Set(sichtbar.hdl.teile.map((teil) => teil.name))].sort().join()
    : undefined;
  const [geladen, setGeladen] = useState<{ namen: string; sigs: Signaturen }>();
  useEffect(() => {
    if (namen === undefined) return;
    let gilt = true;
    void ladeSignaturen(namen.split(",").filter(Boolean), chip, {
      ordner,
      fs,
    }).then((sigs) => {
      if (gilt) setGeladen({ namen, sigs });
    });
    return () => {
      gilt = false;
    };
  }, [namen, chip, ordner, fs]);

  const stand = useMemo((): { modell?: Modell; sperre?: Sperre } => {
    const sperre: Sperre | undefined = gelesen.ok
      ? undefined
      : { grund: gelesen.grund, zeile: gelesen.zeile };
    if (!sichtbar.ok || !geladen || geladen.namen !== namen) return { sperre };
    const netze = netzliste(sichtbar.hdl, geladen.sigs);
    if ("unbekannt" in netze) {
      const { unbekannt: name, pin } = netze;
      return { sperre: sperre ?? { grund: "unbekannt", name, pin } };
    }
    if (kombinatorischeSchleife(netze.netzliste)) {
      return { sperre: sperre ?? { grund: "schleife" } };
    }
    return {
      sperre,
      modell: {
        hdl: sichtbar.hdl,
        sigs: geladen.sigs,
        netze: netze.netzliste,
      },
    };
  }, [gelesen, sichtbar, geladen, namen]);
  // Solange der Text nicht gilt, bleibt der letzte gültige Stand stehen. Gab
  // es noch keinen, stehen wenigstens die Anschlüsse des Chips da.
  const pfad = layoutPfad(kapitel, chip);
  const letzter = useRef<Modell>(undefined);
  if (stand.modell) {
    letzter.current = stand.modell;
    staende.set(pfad, stand.modell);
  } else if (stand.sperre) {
    letzter.current ??= staende.get(pfad);
  }
  const rahmen = useMemo(
    () => (sichtbar.ok ? ohneBausteine(sichtbar.hdl) : undefined),
    [sichtbar],
  );
  const hatStand = letzter.current !== undefined;
  const gezeigt = letzter.current ?? (stand.sperre ? rahmen : undefined);
  const sperre: Sperre | undefined = eingebaut
    ? { grund: "builtin" }
    : stand.sperre;
  /** Nur hierauf wird geschrieben. */
  const aktuell = sperre ? undefined : stand.modell;

  // --- Lagen ---------------------------------------------------------------
  // Bausteine und Rahmenpins liegen fest, sobald sie einmal gezeichnet sind.
  // Neu geschichtet wird nur das allererste Bild und auf „Aufräumen“.
  const [plaetze, setPlaetze] = useState<Platz[]>();
  const [rahmenLagen, setRahmenLagen] = useState<Lagen>({});
  useEffect(() => {
    let gilt = true;
    fs.readFile(pfad).then(
      (inhalt) => {
        if (!gilt) return;
        setRahmenLagen(liesRahmen(inhalt));
        setPlaetze(liesPlaetze(inhalt));
      },
      () => gilt && setPlaetze([]),
    );
    return () => {
      gilt = false;
    };
  }, [fs, pfad]);
  /** `rahmen`: auch die Rahmenpins; ohne bleiben sie, wie sie gespeichert sind. */
  const speichere = (neu: Platz[], rahmen?: Lagen) => {
    setPlaetze(neu);
    if (rahmen) setRahmenLagen(rahmen);
    void aendereLayout(fs, pfad, (alt) =>
      rahmen
        ? schreibeRahmen(schreibePlaetze(alt, neu), rahmen)
        : schreibePlaetze(alt, neu),
    );
  };
  // Verschieben macht „Rückgängig“ wie eine Textänderung rückgängig. Ein
  // Schritt gilt nur für den Text, unter dem er geschah; sonst ist der Editor
  // dran.
  const layoutVerlauf = useRef<{
    zurueck: LayoutSchritt[];
    vor: LayoutSchritt[];
  }>({ zurueck: [], vor: [] });
  useEffect(() => {
    layoutVerlauf.current = { zurueck: [], vor: [] };
  }, [pfad]);
  /** Ein Zug ist fertig: Er liegt und lässt sich zurücknehmen. */
  const legeAb = (neu: Platz[], rahmen?: Lagen) => {
    if (!plaetze || !aktuell) return;
    const vorher = { plaetze, rahmen: rahmenLagen };
    const nachher = { plaetze: neu, rahmen: { ...rahmenLagen, ...rahmen } };
    if (JSON.stringify(vorher) === JSON.stringify(nachher)) return;
    const v = layoutVerlauf.current;
    v.zurueck.push({ text: aktuell.hdl.text, vorher, nachher });
    v.vor = [];
    speichere(nachher.plaetze, nachher.rahmen);
  };
  /** Ein eben hinzugefügter Baustein: seine Platznummer und wohin er soll. */
  const frisch = useRef<{ nr: number; nahe: Punkt; bereich: Bereich }>(
    undefined,
  );
  /** Wer im Text an welcher Stelle steht, gleich ob gespeichert oder nicht. */
  const frischerIndex = (m: Modell, p: readonly Platz[]) => {
    const f = frisch.current;
    if (!f) return -1;
    return ordne(p, m.hdl.teile, sieh(verlaufVon(pfad), m.hdl.text)).findIndex(
      (platz) => platz?.nr === f.nr,
    );
  };
  const lagen = useMemo(() => {
    if (!gezeigt || !plaetze) return undefined;
    const alle = lagenVon(
      plaetze,
      gezeigt.hdl.teile,
      sieh(verlaufVon(pfad), gezeigt.hdl.text),
    );
    // Der neue Baustein sucht sich seinen Platz erst in der Führung.
    const i = frischerIndex(gezeigt, plaetze);
    const id = gezeigt.hdl.teile[i]?.id;
    return id === undefined
      ? alle
      : Object.fromEntries(Object.entries(alle).filter(([k]) => k !== id));
  }, [gezeigt, plaetze, pfad]);
  // Was ein Finger gerade zieht, und wohin es und die ausgewichenen
  // Rahmenpins rasten. Es ändert sich nur, wenn eine neue Zelle erreicht ist.
  const [schwebe, setSchwebe] = useState<Schwebe>();
  const schwebeRef = useRef(schwebe);
  const wirkLagen = useMemo(
    () =>
      lagen && schwebe?.lage ? { ...lagen, [schwebe.id]: schwebe.lage } : lagen,
    [lagen, schwebe],
  );
  const wirkRahmen = useMemo(
    () => (schwebe ? { ...rahmenLagen, ...schwebe.rahmen } : rahmenLagen),
    [rahmenLagen, schwebe],
  );
  const faktor = schriftFaktor();
  /** Das Bild vor dem jetzigen; während eines Zugs das vor dem Zug. */
  const vorherBild = useRef<Bild | null>(null);
  const bild = useMemo(
    () =>
      gezeigt && wirkLagen
        ? (fuehre(gezeigt.netze, wirkLagen, faktor, {
            rahmen: wirkRahmen,
            vorher: vorherBild.current,
            neu: frisch.current && {
              nahe: frisch.current.nahe,
              bereich: frisch.current.bereich,
            },
          }) ?? undefined)
        : undefined,
    [gezeigt, wirkLagen, faktor, wirkRahmen],
  );
  if (bild && !schwebe) vorherBild.current = bild;
  // Was einmal liegt, bleibt liegen.
  useEffect(() => {
    if (!bild || !plaetze || !aktuell || schwebeRef.current) return;
    const verlauf = verlaufVon(pfad);
    const bekannt = sieh(verlauf, aktuell.hdl.text);
    const i = frischerIndex(aktuell, plaetze);
    const neu = haltFest(plaetze, aktuell.hdl.teile, bild.lagen, bekannt);
    merkeNummern(verlauf, nummern(neu, aktuell.hdl.teile, bekannt));
    const rahmenGeaendert =
      JSON.stringify(bild.rahmen) !== JSON.stringify(rahmenLagen);
    if (i >= 0) {
      frisch.current = undefined;
      zeigeNeu(bild, aktuell.hdl.teile[i].id);
    }
    if (JSON.stringify(neu) !== JSON.stringify(plaetze) || rahmenGeaendert) {
      speichere(neu, rahmenGeaendert ? bild.rahmen : undefined);
    }
  }, [bild]);

  // --- Sicht ---------------------------------------------------------------
  const [gemerkt, merke] = useBildschirmZustand<Sicht | null>(
    `werkbank/${chip}/sicht`,
    null,
  );
  const [eigene, setSicht] = useState(gemerkt);
  const [flaeche, setFlaeche] = useState<Flaeche>();
  const passend = () =>
    bild && flaeche
      ? einpassen(kaesten(bild), flaeche)
      : { zoom: 1, x: 0, y: 0 };
  // Während einer Geste gilt die Sicht im Ref und am DOM; `eigene` bekommt
  // sie erst an ihrem Ende. So rendert Schwenken und Zoomen nichts.
  const sichtRef = useRef<Sicht>(gemerkt ?? { zoom: 1, x: 0, y: 0 });
  if (eigene === null) sichtRef.current = passend();
  const sicht = sichtRef.current;
  const schaltbild = useRef<SchaltbildGriff>(null);
  /** Zeigt `neu` sofort, ohne Render. */
  const zeigeSicht = (neu: Sicht) => {
    sichtRef.current = neu;
    schaltbild.current?.sicht(neu);
  };
  /** Zeigt `neu` und merkt sie sich: für Knöpfe und das Ende einer Geste. */
  const setzeSicht = (neu: Sicht) => {
    sichtRef.current = neu;
    setSicht(neu);
  };
  const maxZoom = () => (istAx() ? touch["zoom-max-ax"] : touch["zoom-max"]);
  // Nach dem Drehen des Telefons läge die Zeichnung sonst daneben.
  const breite = useRef<number>(undefined);
  useEffect(() => {
    if (!flaeche?.breite) return;
    if (breite.current !== undefined && breite.current !== flaeche.breite) {
      setSicht(null);
    }
    breite.current = flaeche.breite;
  }, [flaeche]);
  // Eingepasst wird beim Öffnen, nach dem Drehen und auf Knopf. Bis zur ersten
  // Berührung folgt die Sicht dem Bild (Laden, Größe der Fläche); danach steht
  // sie, auch nach einem Zug, Hinzufügen oder Löschen.
  const halteSicht = () => setzeSicht(sichtRef.current);
  // Sanft dorthin, wo etwas Neues liegt; bei reduzierter Bewegung sofort.
  const gleitet = useRef(0);
  const gleite = (ziel: Sicht) => {
    cancelAnimationFrame(gleitet.current);
    const von = sichtRef.current;
    const lang = dauer("ui");
    if (lang <= 0) {
      setzeSicht(ziel);
      return;
    }
    const anfang = performance.now();
    gleitet.current = requestAnimationFrame(function schritt(jetzt) {
      const anteil = Math.min(1, (jetzt - anfang) / lang);
      const k = 1 - (1 - anteil) ** 3;
      zeigeSicht({
        zoom: von.zoom,
        x: von.x + (ziel.x - von.x) * k,
        y: von.y + (ziel.y - von.y) * k,
      });
      if (anteil < 1) gleitet.current = requestAnimationFrame(schritt);
      else setzeSicht(ziel);
    });
  };
  useEffect(() => () => cancelAnimationFrame(gleitet.current), []);
  /** Rückt die Sicht so wenig wie nötig, bis `k` ganz auf der Fläche liegt. */
  const zeigeGanz = (k: Bereich) => {
    if (!flaeche) return;
    const s = sichtRef.current;
    const rand = touch["part-gap"];
    const rueck = (lo: number, hi: number, platz: number) =>
      lo < rand ? rand - lo : hi > platz - rand ? platz - rand - hi : 0;
    const dx = rueck(
      k.x * s.zoom + s.x,
      (k.x + k.breite) * s.zoom + s.x,
      flaeche.breite,
    );
    const dy = rueck(
      k.y * s.zoom + s.y,
      (k.y + k.hoehe) * s.zoom + s.y,
      flaeche.hoehe,
    );
    if (dx !== 0 || dy !== 0) gleite({ ...s, x: s.x + dx, y: s.y + dy });
  };
  /** Der sichtbare Ausschnitt in Weltkoordinaten, mit etwas Rand. */
  const sichtbarerBereich = (): Bereich => {
    const s = sichtRef.current;
    const rand = touch["part-gap"];
    const a = zuWelt(s, { x: rand, y: rand });
    const b = zuWelt(s, {
      x: (flaeche?.breite ?? 0) - rand,
      y: (flaeche?.hoehe ?? 0) - rand,
    });
    return {
      x: a.x,
      y: a.y,
      breite: Math.max(0, b.x - a.x),
      hoehe: Math.max(0, b.y - a.y),
    };
  };

  // --- Auswahl und Blätter -------------------------------------------------
  const [gewaehlt, setGewaehlt] = useState<string>();
  const [netzWahl, setNetzWahl] = useState<{ netz: number; bei: Punkt }>();
  const [notiz, setNotiz] = useState<string>();
  const [frage, setFrage] = useState<{ a: string; b: string }>();
  const [name, setName] = useState("");
  const [teilMenue, setTeilMenue] = useState<string>();
  /** Der getippte Baustein; die Leiste zeigt, was mit ihm geht. */
  const [teilWahl, setTeilWahl] = useState<string>();
  /** Eben hinzugefügt, kurz hervorgehoben. */
  const [neuTeil, setNeuTeil] = useState<string>();
  /** Neben den zuletzt gewählten oder hinzugefügten Baustein kommt der nächste. */
  const letzterKasten = useRef<Bereich>(undefined);
  const [bauteile, setBauteile] = useState(false);
  const [liste, setListe] = useState(false);
  const [gelesenHinweis, setGelesenHinweis] = useBildschirmZustand(
    "schaltplan/hinweis",
    false,
  );
  // Netznummern und Anschlüsse gelten nur für den Text, der sie nannte.
  const textRef = useRef(text);
  textRef.current = text;
  useEffect(() => {
    setGewaehlt(undefined);
    setNetzWahl(undefined);
    setFrage(undefined);
    setTeilMenue(undefined);
    setTeilWahl(undefined);
  }, [text]);
  const zeigeNeu = (b: Bild, id: string) => {
    const k = b.bausteine.find((x) => x.id === id);
    if (k) {
      letzterKasten.current = k;
      zeigeGanz(k);
    }
    setNeuTeil(id);
  };
  useEffect(() => {
    if (neuTeil === undefined) return;
    // Kein Bewegen, nur ein Hervorheben: Es bleibt auch bei reduzierter Bewegung.
    const uhr = setTimeout(() => setNeuTeil(undefined), dauerMs.celebrate);
    return () => clearTimeout(uhr);
  }, [neuTeil]);

  useImperativeHandle(griff, () => ({
    oeffneBauteile: () => setBauteile(true),
    oeffneListe: () => {
      setNotiz(undefined);
      setListe(true);
    },
  }));

  /** Die Nummern der Bausteine im heutigen Text. */
  const jetzigeNummern = () =>
    aktuell && plaetze
      ? nummern(
          plaetze,
          aktuell.hdl.teile,
          sieh(verlaufVon(pfad), aktuell.hdl.text),
        )
      : undefined;
  /** `nrs`: wer im neuen Text wer ist; ohne Angabe bleibt die Reihenfolge. */
  const schreibe = (neu: string, nrs = jetzigeNummern()) => {
    trage(verlaufVon(pfad), neu, nrs);
    // Die Sicht bleibt stehen, auch wenn die Zeichnung wächst.
    halteSicht();
    setNetzWahl(undefined);
    editor.current?.ersetze(neu);
    signal({ type: "press" });
  };

  const verbindeStellen = async (a: string, b: string, wie?: string) => {
    const m = aktuell;
    if (!m) return;
    const ergebnis = await verbinde(
      m.hdl,
      m.sigs,
      stelleVon(a),
      stelleVon(b),
      { ordner, fs },
      wie,
    );
    // Der Text hat sich inzwischen geändert.
    if (textRef.current !== m.hdl.text) return;
    setGewaehlt(undefined);
    if (ergebnis.art === "text") {
      setFrage(undefined);
      schreibe(ergebnis.text);
    } else if (ergebnis.art === "name") {
      setListe(false);
      setName("");
      setFrage({ a, b });
    } else {
      setFrage(undefined);
      setNotiz(notizText(ergebnis));
      signal({ type: "compileError" });
    }
  };

  const tippePin = (schluessel: string) => {
    if (!aktuell) return;
    setNetzWahl(undefined);
    setNotiz(undefined);
    setTeilWahl(undefined);
    if (!gewaehlt) {
      setGewaehlt(schluessel);
      signal({ type: "key" });
    } else if (schluessel === gewaehlt) {
      setGewaehlt(undefined);
    } else {
      void verbindeStellen(gewaehlt, schluessel);
    }
  };

  // --- Gesten --------------------------------------------------------------
  const punkte = bild ? anschlussPunkte(bild) : [];
  const zielBei = (p: Punkt): Ziel => {
    if (!bild || !aktuell) return { art: "leer" };
    const s = sichtRef.current;
    const welt = zuWelt(s, p);
    const pin = trefferPin(punkte, welt, s.zoom);
    if (pin) return { art: "pin", schluessel: pin.schluessel };
    const rahmen = bild.anschluesse.find((a) => innen(a, welt));
    if (rahmen)
      return rahmenZiel(rahmenSchluessel(rahmen.art, rahmen.pin.name));
    const teil = bild.bausteine.find((b) => innen(b, welt));
    if (teil) {
      return { art: "teil", id: teil.id, ecke: { x: teil.x, y: teil.y } };
    }
    const weit = touch["wire-hit"] / 2 / s.zoom;
    const netz =
      bild.segmente.find((l) => zurStrecke(welt, l.von, l.bis) <= weit)?.netz ??
      [...bild.schilder, ...bild.fahnen, ...bild.konstanten].find((l) =>
        innen(l.kasten, welt),
      )?.netz;
    return netz === undefined
      ? { art: "leer" }
      : { art: "netz", netz, bei: welt };
  };

  /** Ein Rahmenpin unter dem Finger; die Taster melden ihn selbst. */
  const rahmenZiel = (schluessel: string): Ziel => {
    const lage = bild?.rahmen[schluessel];
    return lage && aktuell
      ? { art: "rahmen", schluessel, lage }
      : { art: "leer" };
  };

  const gesteRef = useRef<Geste>(RUHE);
  const [, neuZeichnen] = useReducer((n: number) => n + 1, 0);

  const tipp = (ziel: Ziel, p: Punkt) => {
    const s = sichtRef.current;
    if (ziel.art === "pin" && beiTipp(s.zoom) !== "waehlen") {
      setzeSicht(zoomAn(s, p, 1, maxZoom()));
      return;
    }
    if (ziel.art === "pin") {
      tippePin(ziel.schluessel);
      return;
    }
    setGewaehlt(undefined);
    setNotiz(undefined);
    setNetzWahl(ziel.art === "netz" ? ziel : undefined);
    // Ein Tipp wählt einen Baustein, ein zweiter oder einer daneben hebt auf.
    const wahl =
      ziel.art === "teil" && ziel.id !== teilWahl ? ziel.id : undefined;
    setTeilWahl(wahl);
    const k = bild?.bausteine.find((b) => b.id === wahl);
    if (k) {
      letzterKasten.current = k;
      signal({ type: "key" });
    }
  };

  const wirke = (w: Wirkung) => {
    const s = sichtRef.current;
    switch (w.art) {
      case "schwenk":
        zeigeSicht({ ...s, x: s.x + w.dx, y: s.y + w.dy });
        break;
      case "zwei":
        zeigeSicht(zweiFinger(s, w.vorher, w.nachher, maxZoom()));
        break;
      case "doppeltipp":
        setzeSicht(passend());
        break;
      case "tipp":
        tipp(w.ziel, w.bild);
        break;
      case "draht-los": {
        // Ohne Ziel im Fangradius passiert nichts.
        const ziel = fang(
          punkte.filter((p) => p.schluessel !== w.von),
          zuWelt(s, w.bild),
          s.zoom,
        );
        if (ziel) {
          setNotiz(undefined);
          void verbindeStellen(w.von, ziel.schluessel);
        }
        break;
      }
      case "teil-los": {
        const zug = schwebeRef.current;
        const lage =
          zug?.id === w.id && zug.lage
            ? zug.lage
            : aktuell &&
              lagen &&
              raste(aktuell.netze, lagen, w.id, w.ecke, faktor);
        if (aktuell && lagen && plaetze && lage) {
          legeAb(
            haltFest(plaetze, aktuell.hdl.teile, { ...lagen, [w.id]: lage }),
            zug?.rahmen,
          );
          signal({ type: "press" });
        }
        break;
      }
      case "rahmen-los": {
        const zug = schwebeRef.current;
        if (plaetze && zug?.id === w.schluessel) {
          legeAb(plaetze, zug.rahmen);
          signal({ type: "press" });
        }
        break;
      }
      case "menue":
        setTeilWahl(undefined);
        setTeilMenue(w.id);
        break;
    }
  };

  // Ziehen rendert nicht je `pointermove` (f-feinschliff.md F1): Was der
  // Finger hält, folgt ihm über `transform` am DOM. Gerechnet wird höchstens
  // einmal je Bild, gerendert nur, wenn es in eine neue Zelle rastet.
  /** Das zuletzt gezeichnete Bild; daran misst sich der Versatz. */
  const gezeichnet = useRef<Bild>(undefined);
  /** Hält das Gezogene genau unter dem Finger. */
  const zeigeZug = () => {
    const g = gesteRef.current;
    const b = gezeichnet.current;
    const zoom = sichtRef.current.zoom;
    if (!b) return;
    if (g.art === "teil") {
      const k = b.bausteine.find((x) => x.id === g.id);
      const ecke = teilEcke(g, zoom);
      if (k) {
        schaltbild.current?.versatz(g.id, { x: ecke.x - k.x, y: ecke.y - k.y });
      }
    } else if (g.art === "rahmen") {
      const p = b.rahmen[g.schluessel];
      if (p) {
        schaltbild.current?.versatz(g.schluessel, {
          x: 0,
          y: rahmenHoehe(g, zoom) - p.y,
        });
      }
    }
  };
  /** Rastet das Gezogene ein; Rahmenpins im Weg weichen entlang ihres Rands. */
  const folge = () => {
    const g = gesteRef.current;
    if (g.art === "draht") {
      neuZeichnen();
      return;
    }
    if ((g.art !== "teil" && g.art !== "rahmen") || !aktuell || !lagen) return;
    const zoom = sichtRef.current.zoom;
    const alt = schwebeRef.current;
    // Wer ausgewichen ist, bleibt, wo er hin ist, bis der Zug endet.
    const anschluesse = (vorherBild.current?.anschluesse ?? []).map((a) => {
      const p = alt?.rahmen[rahmenSchluessel(a.art, a.pin.name)];
      return p ? { ...a, pin: { ...a.pin, ...p } } : a;
    });
    let neu: Schwebe;
    if (g.art === "teil") {
      const lage = raste(aktuell.netze, lagen, g.id, teilEcke(g, zoom), faktor);
      if (alt?.lage && gleich(alt.lage, lage)) {
        zeigeZug();
        return;
      }
      const weicht = weiche(
        aktuell.netze,
        { ...lagen, [g.id]: lage },
        faktor,
        anschluesse,
      );
      neu = { id: g.id, lage, rahmen: { ...alt?.rahmen, ...weicht } };
    } else {
      const ziel = rasteRahmen(
        aktuell.netze,
        lagen,
        g.schluessel,
        rahmenHoehe(g, zoom),
        faktor,
        anschluesse,
      );
      const jetzt = alt?.rahmen[g.schluessel];
      if (!ziel || (alt && jetzt && gleich(jetzt, ziel))) {
        zeigeZug();
        return;
      }
      neu = {
        id: g.schluessel,
        rahmen: { ...alt?.rahmen, [g.schluessel]: ziel },
      };
    }
    // Anheben fühlt sich an wie ein Druck, jede neue Zelle wie ein Tick.
    signal({ type: alt ? "key" : "press" });
    schwebeRef.current = neu;
    setSchwebe(neu);
  };
  const folgeRef = useRef(folge);
  folgeRef.current = folge;
  const bildAnfrage = useRef(0);
  const plane = () => {
    if (bildAnfrage.current) return;
    bildAnfrage.current = requestAnimationFrame(() => {
      bildAnfrage.current = 0;
      folgeRef.current();
    });
  };
  useEffect(() => () => cancelAnimationFrame(bildAnfrage.current), []);
  /** Nach „Rückgängig“ gleitet alles, was sich bewegt, an seinen Platz. */
  const gleiteAlles = useRef(false);
  // Vor dem Malen: Versatz des Gezogenen neu, und was ausgewichen ist, gleitet
  // von seinem alten Ort an den neuen.
  useLayoutEffect(() => {
    const alt = gezeichnet.current;
    gezeichnet.current = bild;
    if (!bild) return;
    zeigeZug();
    const g = gesteRef.current;
    const gezogen =
      g.art === "teil" ? g.id : g.art === "rahmen" ? g.schluessel : undefined;
    const alles = gleiteAlles.current;
    gleiteAlles.current = false;
    if (!alt || (!alles && gezogen === undefined)) return;
    const griff = schaltbild.current;
    const gleite = (schluessel: string, von: Punkt, nach: Punkt) => {
      if (schluessel !== gezogen && !gleich(von, nach)) {
        griff?.setze(schluessel, { x: von.x - nach.x, y: von.y - nach.y });
      }
    };
    for (const [k, p] of Object.entries(bild.rahmen)) {
      const q = alt.rahmen[k];
      if (q) gleite(k, q, p);
    }
    if (!alles) return;
    for (const k of bild.bausteine) {
      const q = alt.bausteine.find((x) => x.id === k.id);
      if (q) gleite(k.id, q, k);
    }
  }, [bild]);

  const sende = (e: Ereignis) => {
    if (e.art === "ab" && eigene === null) halteSicht();
    // Losgelassen vor dem nächsten Bild: erst rasten, dann ablegen.
    if (e.art !== "zug" && bildAnfrage.current) {
      cancelAnimationFrame(bildAnfrage.current);
      bildAnfrage.current = 0;
      folge();
    }
    const alt = gesteRef.current;
    const [neu, wirkung] = geste(alt, e, sichtRef.current.zoom);
    gesteRef.current = neu;
    if (neu.art !== "ruhe") cancelAnimationFrame(gleitet.current);
    // Ziehen, Schwenken und Zoomen schließen den Ring.
    if (neu.art !== alt.art && neu.art !== "gedrueckt" && neu.art !== "ruhe") {
      setTeilWahl(undefined);
    }
    if (wirkung) wirke(wirkung);
    const zug = schwebeRef.current;
    if (zug && neu.art !== "teil" && neu.art !== "rahmen") {
      // Losgelassen gleitet es auf seinen Platz, abgebrochen zurück.
      schwebeRef.current = undefined;
      setSchwebe(undefined);
      schaltbild.current?.setze(zug.id);
    }
    if (neu.art === "teil" || neu.art === "rahmen" || neu.art === "draht") {
      plane();
    }
    if (neu.art !== alt.art) {
      if (neu.art === "ruhe" && sichtRef.current !== eigene) {
        setSicht(sichtRef.current);
      }
      neuZeichnen();
    }
  };

  const zug = gesteRef.current;
  const zieht =
    zug.art === "draht" || zug.art === "teil" || zug.art === "rahmen";
  // Am Rand rollt die Fläche mit.
  useEffect(() => {
    if (!zieht || !flaeche) return;
    let letzte = performance.now();
    let bildfolge = requestAnimationFrame(function weiter(jetzt) {
      const g = gesteRef.current;
      if (g.art !== "draht" && g.art !== "teil" && g.art !== "rahmen") return;
      const weg = rollSchritt(rollen(g.bild, flaeche), jetzt - letzte);
      letzte = jetzt;
      if (weg.x !== 0 || weg.y !== 0) {
        const s = sichtRef.current;
        zeigeSicht({ ...s, x: s.x - weg.x, y: s.y - weg.y });
        // Was der Finger hält, bleibt unter ihm.
        if (g.art === "teil" || g.art === "rahmen") {
          gesteRef.current = {
            ...g,
            start: { x: g.start.x - weg.x, y: g.start.y - weg.y },
          };
        }
        folgeRef.current();
      }
      bildfolge = requestAnimationFrame(weiter);
    });
    return () => cancelAnimationFrame(bildfolge);
  }, [zieht, flaeche]);

  const ruht = zug.art === "ruhe";
  useEffect(() => {
    if (ruht && eigene) merke(eigene);
  }, [ruht, eigene, merke]);

  const quelle =
    zug.art === "draht"
      ? punkte.find((p) => p.schluessel === zug.von)
      : undefined;
  const gefangen =
    zug.art === "draht"
      ? fang(
          punkte.filter((p) => p.schluessel !== zug.von),
          zuWelt(sicht, zug.bild),
          sicht.zoom,
        )
      : undefined;
  useEffect(() => {
    if (gefangen) signal({ type: "key" });
  }, [gefangen?.schluessel]);

  // --- Signale -------------------------------------------------------------
  const masse = useMemo(
    () => (gezeigt ? netzMasse(gezeigt.netze) : []),
    [gezeigt],
  );
  const wertVon = (netz: Netz): 0 | 1 | null => {
    if (!signale || sperre) return null;
    if (netz.konstante !== undefined) return netz.konstante;
    const s = signale.get(netz.name);
    return s && s.breite === 1 ? (s.wert ? 1 : 0) : null;
  };
  const netze: Netzbild[] = (gezeigt?.netze.netze ?? []).map((netz, n) => ({
    wert: wertVon(netz),
    ...masse[n],
  }));
  const ausgaenge = new Map(
    (gezeigt?.hdl.ausgaenge ?? []).flatMap((p) => {
      const s = !sperre && signale?.get(p.name);
      return s ? [[p.name, s.wert] as const] : [];
    }),
  );

  // --- Gewählter Draht -----------------------------------------------------
  const gewaehltesNetz =
    netzWahl && gezeigt?.netze.netze[netzWahl.netz]
      ? gezeigt.netze.netze[netzWahl.netz]
      : undefined;
  const innererWert =
    gewaehltesNetz?.treiber?.baustein && !sperre
      ? signale?.get(gewaehltesNetz.name)?.wert
      : undefined;
  const beschriftung = (s: Stelle) =>
    s.teil === null || !bild
      ? s.pin
      : `${bausteinName(bild.bausteine, s.teil)}.${s.pin}`;
  const gewaehlterName = gewaehlt ? beschriftung(stelleVon(gewaehlt)) : "";
  /** Die Senke am gewählten Netz, die dem Finger am nächsten ist. */
  const senke = (() => {
    if (!netzWahl || !bild || !aktuell) return undefined;
    const senken = [
      ...bild.bausteine.flatMap((b) =>
        b.pins
          .filter((p) => p.seite === "links" && p.netz === netzWahl.netz)
          .map((p) => ({ teil: b.id as string | null, p })),
      ),
      ...bild.anschluesse
        .filter((a) => a.art === "ausgang" && a.pin.netz === netzWahl.netz)
        .map((a) => ({ teil: null, p: a.pin })),
    ];
    const weite = (p: Punkt) =>
      Math.hypot(p.x - netzWahl.bei.x, p.y - netzWahl.bei.y);
    const beste = senken.sort((a, b) => weite(a.p) - weite(b.p))[0];
    return beste && { teil: beste.teil, pin: beste.p.name };
  })();

  const listenZeilen =
    liste && bild && gezeigt
      ? [
          ...bild.anschluesse.map((a) => ({
            schluessel: pinSchluessel(null, a.pin.name),
            titel:
              a.art === "eingang"
                ? t`Input ${a.pin.name}`
                : t`Output ${a.pin.name}`,
            netz: a.pin.netz,
          })),
          ...bild.bausteine.flatMap((b) =>
            b.pins.map((p) => ({
              schluessel: pinSchluessel(b.id, p.name),
              titel: beschriftung({ teil: b.id, pin: p.name }),
              netz: p.netz,
            })),
          ),
        ].map(({ netz, ...z }) => ({
          ...z,
          draht: netz === null ? undefined : gezeigt.netze.netze[netz]?.name,
          gewaehlt: z.schluessel === gewaehlt,
        }))
      : [];

  // --- Bausteine -----------------------------------------------------------
  /** Merkt den Platz eines Bausteins, der gleich in den Text kommt. */
  /**
   * Merkt einen Baustein, der gleich in den Text kommt. Seinen Platz sucht die
   * Führung: frei, im sichtbaren Ausschnitt, möglichst nahe `nahe`.
   */
  const lege = (art: string, nahe: Punkt): number[] | undefined => {
    if (!plaetze) return;
    const nr = naechsteNr(plaetze);
    frisch.current = { nr, nahe, bereich: sichtbarerBereich() };
    speichere([...plaetze, { nr, name: art, draehte: [], ...nahe }]);
    const nrs = jetzigeNummern();
    return nrs && [...nrs, nr];
  };
  const setzeEin = (signatur: string) => {
    setBauteile(false);
    if (!aktuell) return;
    const s = sichtRef.current;
    const mitte = zuWelt(s, {
      x: (flaeche?.breite ?? 0) / 2,
      y: (flaeche?.hoehe ?? 0) / 2,
    });
    // Rechts neben den zuletzt gewählten oder hinzugefügten, sonst in die Mitte.
    const neben = letzterKasten.current;
    const nrs = lege(
      signatur.slice(0, signatur.indexOf("(")),
      neben
        ? rechtsNeben(neben)
        : {
            x: mitte.x - touch["part-width"] / 2,
            y: mitte.y - touch["pin-pitch"] / 2,
          },
    );
    schreibe(fuegeEin(aktuell.hdl, signatur), nrs);
  };
  type Teil = Hdl["teile"][number];
  const teilMit = (id: string | undefined) =>
    aktuell?.hdl.teile.find((x) => x.id === id);
  const menueTeil = teilMit(teilMenue);
  const wahlTeil = teilMit(teilWahl);
  const schliesse = () => {
    setTeilMenue(undefined);
    setTeilWahl(undefined);
  };
  const verdopple = (teil: Teil) => {
    schliesse();
    const signatur = aktuell?.sigs.get(teil.name);
    if (!aktuell || !signatur) return;
    const vorbild = bild?.bausteine.find((b) => b.id === teil.id);
    const nrs =
      vorbild &&
      lege(teil.name, {
        x: vorbild.x,
        y: vorbild.y + vorbild.hoehe + touch["part-gap"],
      });
    schreibe(fuegeEin(aktuell.hdl, leererBaustein(teil.name, signatur)), nrs);
  };
  const entferne = (teil: Teil) => {
    schliesse();
    if (!aktuell || !plaetze) return;
    const index = aktuell.hdl.teile.indexOf(teil);
    const platz = ordne(plaetze, aktuell.hdl.teile)[index];
    speichere(entfernt(plaetze, platz));
    const nrs = jetzigeNummern();
    schreibe(
      entferneTeil(aktuell.hdl, aktuell.sigs, teil.id),
      nrs?.filter((_, k) => k !== index),
    );
  };
  const imText = (teil: Teil) => {
    schliesse();
    onImText({
      start: teil.von,
      end: teil.bis,
      line: text.slice(0, teil.von).split("\n").length,
    });
  };
  /** Schichtet alles neu, wie beim allerersten Bild, und passt die Sicht ein. */
  const raeumeAuf = () => {
    if (!aktuell || !plaetze || !flaeche) return;
    const neu = fuehre(aktuell.netze, {}, faktor);
    if (!neu) return;
    frisch.current = undefined;
    vorherBild.current = null;
    const bekannt = sieh(verlaufVon(pfad), aktuell.hdl.text);
    legeAb(
      haltFest(plaetze, aktuell.hdl.teile, neu.lagen, bekannt),
      neu.rahmen,
    );
    setzeSicht(einpassen(kaesten(neu), flaeche));
    signal({ type: "press" });
  };

  const teile = useMemo(() => allowedParts(kapitel, chip), [kapitel, chip]);
  const fortschritt = useMemo(
    () => (bauteile ? teststaende?.() : undefined),
    [bauteile],
  );

  // --- Zeilen über und unter der Fläche ------------------------------------
  const festZahl = Object.keys(eingaenge.fest).length;
  const zeile = sperre?.grund === "syntax" ? sperre.zeile : undefined;
  // Die Zeile kennt dieser Leser; der Übersetzer stört sich schon an leeren
  // Pins weiter oben.
  const geheZumFehler = () => {
    if (zeile === undefined) {
      onZumFehler();
      return;
    }
    const zeilen = text.split("\n");
    const start = zeilen.slice(0, zeile - 1).join("\n").length + 1;
    onImText({
      start: zeile === 1 ? 0 : start,
      end: (zeile === 1 ? 0 : start) + zeilen[zeile - 1].length,
      line: zeile,
    });
  };
  const zumFehler = (
    <Knopf variante="still" onDruck={geheZumFehler}>
      {t`Go to error`}
    </Knopf>
  );
  const nummer = zeile ?? "?";
  const sperrText = (s: Sperre): string => {
    switch (s.grund) {
      case "syntax":
        return t`The text has an error in line ${nummer}.`;
      case "schleife":
        return t`The wires form a loop without a \`DFF\`.`;
      case "unbekannt": {
        const { name: teil, pin } = s;
        return pin === undefined
          ? t`There is no part called \`${teil}\`.`
          : t`\`${pin}\` is not a *pin* of \`${teil}\`.`;
      }
      case "builtin":
        return t`The built-in *chip* is running. The drawing is locked.`;
    }
  };
  const hinweis = sperre ? (
    <>
      <Text als="p" art="footnote">
        {markiert(sperrText(sperre))}
        {hatStand &&
          sperre.grund !== "builtin" &&
          ` ${t`The drawing shows the last valid state.`}`}
      </Text>
      {sperre.grund !== "builtin" && zumFehler}
    </>
  ) : notiz ? (
    <>
      <Text als="p" art="footnote">
        {markiert(notiz)}
      </Text>
      <Knopf variante="still" onDruck={() => setNotiz(undefined)}>
        {t`OK`}
      </Knopf>
    </>
  ) : gezeigt && gezeigt.hdl.teile.length === 0 ? (
    <Text als="p" art="footnote" farbe="ink-2">
      {t`Nothing connects itself. Add a part, then connect it.`}
    </Text>
  ) : !gelesenHinweis ? (
    <>
      <Text als="p" art="footnote" farbe="ink-2">
        {markiert(t`Hold = \`1\` · Double-tap = latch`)}
      </Text>
      <Knopf variante="still" onDruck={() => setGelesenHinweis(true)}>
        {t`Got it`}
      </Knopf>
    </>
  ) : undefined;

  const symbol = (
    art: "undo" | "redo" | "fit" | "graph",
    label: string,
    onDruck: () => void,
  ) => (
    <Knopf
      variante="still"
      nurSymbol
      symbol={<Symbol name={art} />}
      label={label}
      onDruck={onDruck}
    />
  );
  const leiste = gewaehlt ? (
    <>
      <Text art="footnote">{t`Tap the target`}</Text>
      <Knopf variante="still" onDruck={() => setGewaehlt(undefined)}>
        {t`Cancel`}
      </Knopf>
    </>
  ) : senke ? (
    <>
      <Knopf
        variante="zerstoerend"
        onDruck={() => {
          if (aktuell) {
            schreibe(entferneDraht(aktuell.hdl, aktuell.sigs, senke));
          }
        }}
      >
        {t`Remove wire to ${beschriftung(senke)}`}
      </Knopf>
      <Knopf variante="still" onDruck={() => setNetzWahl(undefined)}>
        {t`Cancel`}
      </Knopf>
    </>
  ) : (
    <>
      {istAx() ? (
        <Knopf
          nurSymbol
          symbol={<Symbol name="plus" />}
          label={t`Add part`}
          deaktiviert={!aktuell}
          onDruck={() => setBauteile(true)}
        />
      ) : (
        <Knopf
          symbol={<Symbol name="plus" />}
          label={t`Add part`}
          deaktiviert={!aktuell}
          onDruck={() => setBauteile(true)}
        >
          {t`Part`}
        </Knopf>
      )}
      {symbol("undo", t`Undo`, () => blaettere(-1))}
      {symbol("redo", t`Redo`, () => blaettere(1))}
      {symbol("fit", t`Fit`, () => setzeSicht(passend()))}
      {symbol("graph", t`Tidy up`, raeumeAuf)}
      {festZahl > 0 && (
        <Knopf
          variante="still"
          symbol={<Symbol name="lock" />}
          label={t`Release latched inputs (${festZahl})`}
          onDruck={eingaenge.loeseAlle}
        >
          {festZahl}
        </Knopf>
      )}
      {takt}
    </>
  );

  /** Rückgängig (-1) oder wiederholen (1): erst ein Zug, dann der Text. */
  const blaettere = (richtung: -1 | 1) => {
    halteSicht();
    const v = layoutVerlauf.current;
    const [von, nach] = richtung < 0 ? [v.zurueck, v.vor] : [v.vor, v.zurueck];
    const schritt = von.at(-1);
    if (schritt && schritt.text === aktuell?.hdl.text) {
      von.pop();
      nach.push(schritt);
      const ziel = richtung < 0 ? schritt.vorher : schritt.nachher;
      gleiteAlles.current = true;
      speichere(ziel.plaetze, ziel.rahmen);
      signal({ type: "press" });
      return;
    }
    verlaufVon(pfad).richtung = richtung;
    if (richtung < 0) editor.current?.rueckgaengig();
    else editor.current?.wiederholen();
  };

  // Ein Tipp auf einen Baustein: Seine Aktionen legen sich um ihn.
  const ringKasten =
    wahlTeil && bild?.bausteine.find((b) => b.id === wahlTeil.id);
  const ring = wahlTeil && ringKasten && bild && flaeche && (
    <Aktionsring
      key={ringKasten.id}
      label={t`Actions for ${bausteinName(bild.bausteine, ringKasten.id)}`}
      mitte={zuBild(sicht, {
        x: ringKasten.x + ringKasten.breite / 2,
        y: ringKasten.y + ringKasten.hoehe / 2,
      })}
      radius={
        (Math.hypot(ringKasten.breite, ringKasten.hoehe) / 2) * sicht.zoom +
        touch["target-min"] * 0.75
      }
      flaeche={flaeche}
      aktionen={[
        {
          symbol: "trash",
          label: t`Delete`,
          zerstoerend: true,
          onDruck: () => entferne(wahlTeil),
        },
        {
          symbol: "copy",
          label: t`Duplicate`,
          onDruck: () => verdopple(wahlTeil),
        },
        {
          symbol: "text",
          label: t`Show in text`,
          onDruck: () => imText(wahlTeil),
        },
        {
          symbol: "more",
          label: t`Details`,
          onDruck: () => {
            setTeilWahl(undefined);
            setTeilMenue(wahlTeil.id);
          },
        },
      ]}
    />
  );

  return (
    <Profiler id="schaltplan" onRender={zaehleCommit}>
      <Schaltbild
        griff={schaltbild}
        zeichnung={bild ?? LEER}
        sicht={sicht}
        netze={netze}
        ausgaenge={ausgaenge}
        taster={(gezeigt?.hdl.eingaenge ?? []).map((p) => ({
          name: p.name,
          breite: p.breite,
          wert: eingaenge.wert(p.name),
          fest: !!eingaenge.fest[p.name],
          onDruecke: () => eingaenge.druecke(p.name),
          onLasseLos: () => eingaenge.lasseLos(p.name),
          onAbbruch: () => eingaenge.brichAb(p.name),
          onKippe: () => eingaenge.kippe(p.name),
          onBus: onBusEingang,
        }))}
        schrift={13 * faktor}
        gewaehlt={gewaehlt ?? quelle?.schluessel}
        gefangen={gefangen?.schluessel}
        netz={netzWahl?.netz}
        wertMarke={
          netzWahl && innererWert !== undefined
            ? { ...netzWahl.bei, text: String(innererWert) }
            : undefined
        }
        gummi={
          quelle && zug.art === "draht"
            ? { von: quelle, nach: gefangen ?? zuWelt(sicht, zug.bild) }
            : undefined
        }
        teil={teilWahl}
        gehoben={schwebe?.id}
        neu={neuTeil}
        lupe={
          zug.art === "draht" && flaeche
            ? { finger: zug.bild, ort: lupenOrt(zug.bild, flaeche) }
            : undefined
        }
        gesperrt={sperre !== undefined}
        hinweis={hinweis}
        leiste={leiste}
        ueber={ring || undefined}
        onGroesse={(breite, hoehe) => setFlaeche({ breite, hoehe })}
        onAb={(finger, p, rahmen) =>
          sende({
            art: "ab",
            finger,
            bild: p,
            ziel: rahmen ? rahmenZiel(rahmen) : zielBei(p),
          })
        }
        onZug={(finger, p) => sende({ art: "zug", finger, bild: p })}
        onAuf={(finger, p, zeit) =>
          sende({ art: "auf", finger, bild: p, zeit })
        }
        onAbbruch={(finger) => sende({ art: "abbruch", finger })}
        onLang={() => {
          // Ein Ziehen, das schon läuft, ist kein langer Druck mehr. Das Menü
          // öffnet beim Loslassen; wer weiterzieht, zieht.
          if (!aktuell || gesteRef.current.art !== "gedrueckt") return;
          sende({ art: "lang" });
          signal({ type: "key" });
        }}
        onBausteinMenue={(id) => {
          if (aktuell) setTeilMenue(id);
        }}
        onPin={(schluessel) => {
          if (beiTipp(sicht.zoom) === "waehlen") tippePin(schluessel);
          else setzeSicht({ ...sicht, zoom: 1 });
        }}
      />
      <BauteilBlatt
        offen={bauteile}
        teile={teile}
        onWahl={setzeEin}
        onSchliessen={() => setBauteile(false)}
        fortschritt={fortschritt}
      />
      <NameBlatt
        offen={frage !== undefined}
        platzhalter={gezeigt ? freierName(gezeigt.hdl) : undefined}
        wert={name}
        onAenderung={setName}
        onVerbinde={() => {
          if (frage) void verbindeStellen(frage.a, frage.b, name);
        }}
        onSchliessen={() => setFrage(undefined)}
      />
      <TeilBlatt
        offen={menueTeil !== undefined}
        titel={
          menueTeil && bild
            ? bausteinName(bild.bausteine, menueTeil.id)
            : t`Part`
        }
        onVerdopple={() => menueTeil && verdopple(menueTeil)}
        onEntferne={() => menueTeil && entferne(menueTeil)}
        onImText={() => menueTeil && imText(menueTeil)}
        onSchliessen={() => setTeilMenue(undefined)}
      />
      <ListenBlatt
        offen={liste}
        zeilen={listenZeilen}
        gewaehlt={gewaehlt ? gewaehlterName : undefined}
        meldung={notiz}
        onWahl={tippePin}
        onSchliessen={() => setListe(false)}
      />
    </Profiler>
  );
}

/**
 * Testhaken (f-feinschliff.md F1): zählt die React-Commits des Schaltplans,
 * damit E2E prüft, dass Ziehen keinen Commit je Schritt auslöst. Nur im
 * Entwicklungsbau; dort ruft React `onRender` auf.
 */
function zaehleCommit() {
  if (!import.meta.env.DEV) return;
  const haken = window as { __n2tSchaltplanCommits?: number };
  haken.__n2tSchaltplanCommits = (haken.__n2tSchaltplanCommits ?? 0) + 1;
}

/** Was ein Finger zieht: ein Baustein auf `lage` oder ein Rahmenpin. */
interface Schwebe {
  id: string;
  lage?: Punkt;
  /** Rahmenpins an ihrem neuen Ort, der gezogene eingeschlossen. */
  rahmen: Lagen;
}

/** Ein Zug, den „Rückgängig“ zurücknimmt; gilt nur unter `text`. */
interface LayoutSchritt {
  text: string;
  vorher: { plaetze: Platz[]; rahmen: Lagen };
  nachher: { plaetze: Platz[]; rahmen: Lagen };
}

const gleich = (a: Punkt, b: Punkt) => a.x === b.x && a.y === b.y;

/** Vor dem ersten Bild: eine leere Fläche. */
const LEER = {
  bausteine: [],
  anschluesse: [],
  segmente: [],
  punkte: [],
  farben: [],
  schilder: [],
  fahnen: [],
  konstanten: [],
  marken: [],
};

// Der Schaltplan der Werkbank (kapitel-1.md 2.4). Der Text ist die einzige
// Quelle: Diese Ansicht liest ihn und schreibt jede Änderung als Text zurück,
// durch den Editor, damit Rückgängig für beide gilt.
//
// Lernschutz: Ein Draht entsteht nur aus zwei Anschlüssen, die die Person
// nennt. Nichts wird vorgeschlagen oder als passend hervorgehoben.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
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
import {
  type Flaeche,
  type Kachel,
  type Kasten,
  masse,
  ortsplan,
  type Punkt,
  type Sicht,
  type Stand,
  schiene,
  zuWelt,
} from "../../ui/leitung";
import { markiert } from "../../ui/markiert";
import {
  bausteinName,
  Schaltbild,
  type SchaltbildGriff,
} from "../../ui/schaltbild";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../../ui/symbol";
import { Text } from "../../ui/text";
import { fuehre, type Strecke } from "../../ui/wege";
import { type Format, Zahlenblock } from "../../ui/zahlenblock";
import { useBildschirmZustand } from "../../zustand/bildschirm_zustand";
import { BauteilBlatt } from "../bauteil_blatt";
import { layoutPfad } from "../eingaenge";
import { formatiere, lies as liesZahl } from "../zahlen";
import { freierPlatz, ordneAn, richteAus } from "./anordnung";
import {
  BitsBlatt,
  type BitsEnde,
  BusBlatt,
  ListenBlatt,
  type Listenzeile,
  NameBlatt,
  TeilBlatt,
} from "./blaetter";
import {
  type Ereignis,
  einpassen,
  fang,
  type Geste,
  geste,
  haltImBild,
  imFeld,
  insBild,
  kachelBei,
  mitte,
  RUHE,
  type Wirkung,
  type Ziel,
  zielBei,
  zweiFinger,
} from "./gesten";
import {
  aendereLayout,
  entfernt,
  haltFest,
  inReihe,
  KEINE_REIHEN,
  type Lagen,
  lagenVon,
  liesPlaetze,
  liesReihen,
  merke as merkeNummern,
  naechsteNr,
  neuerVerlauf,
  nummern,
  ordne,
  type Platz,
  type Reihen,
  schreibeLayout,
  sieh,
  trage,
  type Verlauf,
} from "./layout";
import {
  anschluss,
  type Bits,
  benenneUm,
  bereichAus,
  entferneDraht,
  entferneTeil,
  fuegeEin,
  type Hdl,
  leererBaustein,
  lies,
  type Stelle,
  setzeKonstante,
  stelleVon,
  type Verbunden,
  verbinde,
} from "./modell";
import {
  davorVon,
  graph,
  kachelSchluessel,
  leitungenVon,
  leitungsId,
  type Signal,
  type Signale,
  signalAuf,
  teileVon,
} from "./szene";
import { type Modell, type Sperre, useModell } from "./use_modell";

export type { Signal };

export interface SchaltplanGriff {
  oeffneBauteile: () => void;
  oeffneListe: () => void;
  /** Sagt etwas über der Zeichnung, bis zur nächsten Berührung. */
  melde: (satz: string) => void;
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
  signale?: Signale;
  /** Der eingebaute Chip läuft: Die Zeichnung ist nur zum Ansehen. */
  eingebaut?: boolean;
  eingaenge: {
    fest: Readonly<Record<string, number>>;
    wert: (pin: string) => number;
    kippe: (pin: string) => void;
    kippeBit: (pin: string, bit: number) => void;
    setze: (pin: string, wert: number) => void;
    alleAufNull: () => void;
    format: Format;
  };
  editor: RefObject<Pick<
    EditorGriff,
    "ersetze" | "rueckgaengig" | "wiederholen"
  > | null>;
  onZumFehler: () => void;
  onImText: (span: Span) => void;
  teststaende?: () => ProgressData["files"];
  griff?: Ref<SchaltplanGriff>;
  /** Die Takt-Taste, nur bei getakteten Chips; sie steht rechts in der Leiste. */
  takt?: ReactNode;
}

/** Was gewählt ist; die Leiste zeigt, was damit geht. */
type Wahl =
  | { art: "pin"; schluessel: string }
  | { art: "leitung"; id: string }
  | { art: "teil"; id: string };

/** Welches Blatt offen ist; es gibt immer höchstens eins. */
type Offen =
  | { art: "bauteile" }
  | { art: "liste" }
  | { art: "details"; id: string }
  | { art: "name"; netz: string }
  | { art: "bits"; quelle: Stelle; ziel: Stelle; ersetzt?: string }
  | { art: "bus" | "zahl"; name: string };

/** Ein Zug, den „Rückgängig“ zurücknimmt; gilt nur unter `text`. */
interface LayoutSchritt {
  text: string;
  vorher: { plaetze: Platz[]; reihen: Reihen };
  nachher: { plaetze: Platz[]; reihen: Reihen };
}

/** Wer im Text wer ist, je Layout-Datei; Rückgängig und Wiederholen brauchen es. */
const verlaeufe = new Map<string, Verlauf>();
const verlaufVon = (pfad: string): Verlauf => {
  const verlauf = verlaeufe.get(pfad) ?? neuerVerlauf();
  verlaeufe.set(pfad, verlauf);
  return verlauf;
};

const istAx = () => document.documentElement.dataset.schrift === "ax";

/** Beschriftungen wachsen mit der Systemschrift, höchstens 1,35-fach. */
export const schriftFaktor = () => {
  const wurzel = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return Math.max(
    1,
    Math.min(dynamik["bar-max-scale"], (wurzel || dynamik.base) / dynamik.base),
  );
};

const gleich = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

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
  teststaende,
  griff,
  takt,
}: SchaltplanProps) {
  const { t } = useLingui();
  const pfad = layoutPfad(kapitel, chip);
  const { gezeigt, hatStand, sperre, aktuell } = useModell({
    chip,
    ordner,
    fs,
    pfad,
    text,
    gueltig,
    eingebaut,
  });
  const faktor = schriftFaktor();
  const [flaeche, setFlaeche] = useState<Flaeche>();
  const bild = useRef<SchaltbildGriff>(null);

  // --- Plätze --------------------------------------------------------------
  // Bausteine liegen fest, sobald sie einmal gezeichnet sind. Neu geordnet
  // wird nur das allererste Bild und auf „Aufräumen“.
  const [ort, setOrt] = useState<{ plaetze: Platz[]; reihen: Reihen }>();
  useEffect(() => {
    let gilt = true;
    fs.readFile(pfad).then(
      (inhalt) =>
        gilt &&
        setOrt({ plaetze: liesPlaetze(inhalt), reihen: liesReihen(inhalt) }),
      () => gilt && setOrt({ plaetze: [], reihen: KEINE_REIHEN }),
    );
    return () => {
      gilt = false;
    };
  }, [fs, pfad]);
  const speichere = (neu: { plaetze: Platz[]; reihen: Reihen }) => {
    setOrt(neu);
    void aendereLayout(fs, pfad, (alt) =>
      schreibeLayout(alt, neu.plaetze, neu.reihen),
    );
  };
  // Verschieben macht „Rückgängig“ wie eine Textänderung rückgängig. Ein
  // Schritt gilt nur für den Text, unter dem er geschah; sonst ist der Editor
  // dran.
  const layoutVerlauf = useRef<{
    zurueck: LayoutSchritt[];
    vor: LayoutSchritt[];
  }>({ zurueck: [], vor: [] });
  /** Ein Zug ist fertig: Er liegt und lässt sich zurücknehmen. */
  const legeAb = (neu: Partial<{ plaetze: Platz[]; reihen: Reihen }>) => {
    if (!ort || !aktuell) return;
    const nachher = { ...ort, ...neu };
    if (gleich(ort, nachher)) return;
    const v = layoutVerlauf.current;
    v.zurueck.push({ text: aktuell.hdl.text, vorher: ort, nachher });
    v.vor = [];
    speichere(nachher);
  };

  // --- Was zu sehen ist ----------------------------------------------------
  const teile = useMemo(
    () => (gezeigt ? teileVon(gezeigt.verdrahtung) : []),
    [gezeigt],
  );
  /** Während eine Kachel gezogen wird: die Folge, in der sie gerade stehen. */
  const [schwebeReihen, setSchwebeReihen] = useState<Reihen>();
  const reihen = schwebeReihen ?? ort?.reihen ?? KEINE_REIHEN;
  const zahl = (wert: number, breite: number) =>
    formatiere(
      wert,
      breite,
      // 16 Stellen passen auf keine Kachel.
      eingaenge.format === "bin" && breite > 5 ? "hex" : eingaenge.format,
    );
  const kachel = (
    p: { name: string; breite: number },
    wert: number | undefined,
  ): Kachel => ({
    schluessel: kachelSchluessel(p.name),
    name: p.name,
    breite: p.breite,
    wert,
    text: wert === undefined ? undefined : zahl(wert, p.breite),
  });
  const ein = inReihe(gezeigt?.hdl.eingaenge ?? [], reihen.ein).map((p) =>
    kachel(p, eingaenge.wert(p.name)),
  );
  const aus = inReihe(gezeigt?.hdl.ausgaenge ?? [], reihen.aus).map((p) =>
    kachel(p, sperre ? undefined : signale?.get(p.name)?.wert),
  );
  const leitungen = useMemo(
    () =>
      gezeigt
        ? leitungenVon(gezeigt.verdrahtung, sperre ? undefined : signale)
        : [],
    [gezeigt, sperre, signale],
  );

  /** Ein eben hinzugefügter Baustein: seine Platznummer und wohin er soll. */
  const frisch = useRef<{ nr: number; nahe: Punkt }>(undefined);
  const groesse = (id: string) => {
    const teil = teile.find((x) => x.id === id);
    return teil ? masse(teil, faktor) : { breite: 0, hoehe: 0 };
  };
  /** Die Kästen mit allem, was links vor ihnen steht. */
  const kaestenVon = (l: Lagen): Kasten[] =>
    teile.flatMap((x) => {
      const lage = l[x.id];
      if (!lage || !gezeigt) return [];
      const davor = davorVon(gezeigt.verdrahtung, x);
      const { breite, hoehe } = masse(x, faktor);
      return [{ x: lage.x - davor, y: lage.y, breite: breite + davor, hoehe }];
    });
  /**
   * Alles neu angeordnet. Die Kacheln zoomen nicht mit: Damit Leitungen zu
   * ihnen gerade werden, zählt ihr Abstand bei dem Zoom, der am Ende gilt.
   */
  const ordneFuer = (platz: Flaeche): Lagen => {
    if (!gezeigt) return {};
    const { schritt } = schiene(Math.max(ein.length, aus.length), platz.hoehe);
    const mit = (zoom: number) => {
      const { knoten, kanten } = graph(
        gezeigt.verdrahtung,
        teile,
        { ein, aus },
        faktor,
        schritt / zoom,
      );
      return ordneAn(knoten, kanten);
    };
    return mit(einpassen(kaestenVon(mit(1)), platz).zoom);
  };
  /** Wo jeder Baustein hingehört, gespeichert oder eben erst gefunden. */
  const lagen = useMemo((): Lagen | undefined => {
    if (!gezeigt || !ort) return undefined;
    const { hdl, verdrahtung } = gezeigt;
    const bekannt = sieh(verlaufVon(pfad), hdl.text);
    const alle = lagenVon(ort.plaetze, hdl.teile, bekannt);
    const f = frisch.current;
    const neu =
      f &&
      hdl.teile[
        ordne(ort.plaetze, hdl.teile, bekannt).findIndex((p) => p?.nr === f.nr)
      ];
    if (neu) delete alle[neu.id];
    const fehlt = hdl.teile.filter((teil) => !alle[teil.id]);
    if (fehlt.length === 0) return alle;
    if (fehlt.length === hdl.teile.length && !neu) {
      return flaeche && ordneFuer(flaeche);
    }
    const { kanten } = graph(verdrahtung, teile, { ein, aus }, faktor);
    for (const teil of fehlt) {
      const kaesten = Object.entries(alle).map(
        ([id, p]): Kasten => ({ ...p, ...groesse(id) }),
      );
      // Von Hand getippt: rechts neben den, von dem er etwas bekommt.
      const davor = kanten.find((k) => k.nach === teil.id && alle[k.von ?? ""]);
      const neben = kaesten[Object.keys(alle).indexOf(davor?.von ?? "")];
      const nahe =
        teil === neu && f
          ? f.nahe
          : neben
            ? rechtsNeben(neben)
            : {
                x: 0,
                y: Math.max(0, ...kaesten.map((k) => k.y + k.hoehe)),
              };
      alle[teil.id] = freierPlatz({ ...nahe, ...groesse(teil.id) }, kaesten);
    }
    return alle;
  }, [gezeigt, ort, pfad, teile, faktor, flaeche !== undefined]);

  // --- Der Stand: Was sich ohne Render bewegt ------------------------------
  const [gemerkt, merke] = useBildschirmZustand<Sicht | null>(
    `werkbank/${chip}/plan`,
    null,
  );
  const stand = useRef<Stand>({
    sicht: gemerkt ?? { zoom: 1, x: 0, y: 0 },
    lagen: {},
    roll: { ein: 0, aus: 0 },
  });
  /**
   * Die Kamera gehört der Person. Von selbst passt sich die Sicht nur ein, wenn
   * es noch keine gibt: beim ersten Bild und nach dem Drehen des Telefons.
   */
  const offeneSicht = useRef(gemerkt === null);
  const setzeStand = (neu: Partial<Stand>) => {
    stand.current = { ...stand.current, ...neu };
  };
  const zeige = (neu: Partial<Stand>) => {
    setzeStand(neu);
    bild.current?.male();
  };
  /**
   * Alles im Bild, und in der Höhe so, dass möglichst viele Leitungen zu den
   * Kacheln gerade laufen.
   */
  const passend = (l = lagen) => {
    if (!flaeche || !l) return stand.current.sicht;
    // Auch die Leitungen, die außen herum laufen, gehören ins Bild.
    const welt = ortsplan(
      { teile, ein, aus, faktor },
      { ...stand.current, sicht: { zoom: 1, x: 0, y: 0 }, lagen: l },
      flaeche,
    );
    const innen = leitungen.flatMap((v): Strecke[] => {
      const [von, nach] = [v.von, v.nach].map((k) => stelleVon(k).teil);
      const [a, b] = [welt.orte.get(v.von), welt.orte.get(v.nach)];
      return a && b && von && nach
        ? [{ id: v.id, netz: v.netz, a, b, von, nach }]
        : [];
    });
    const kaesten = [
      ...kaestenVon(l),
      ...[...fuehre(innen, welt.kaesten).values()].flatMap((w) =>
        w.punkte.map((p) => ({ ...p, breite: 0, hoehe: 0 })),
      ),
    ];
    const sicht = einpassen(kaesten, flaeche);
    const { orte } = ortsplan(
      { teile, ein, aus, faktor },
      { ...stand.current, sicht, lagen: l },
      flaeche,
    );
    const schraeg = leitungen.flatMap(({ von, nach }) => {
      const [a, b] = [orte.get(von), orte.get(nach)];
      const [anEin, anAus] = [von, nach].map((k) => stelleVon(k).teil === null);
      if (!a || !b || anEin === anAus) return [];
      return [Math.round(anEin ? a.y - b.y : b.y - a.y)];
    });
    const gerade = (d: number) => schraeg.filter((s) => s === d).length;
    const bestes = schraeg.reduce(
      (beste, d) =>
        gerade(d) > gerade(beste) ||
        (gerade(d) === gerade(beste) && Math.abs(d) < Math.abs(beste))
          ? d
          : beste,
      schraeg[0] ?? 0,
    );
    const verschoben = { ...sicht, y: sicht.y + bestes };
    // Nur, wenn dabei alles im Bild bleibt.
    return gleich(haltImBild(verschoben, kaesten, flaeche), verschoben)
      ? verschoben
      : sicht;
  };
  /**
   * Schiebt die Sicht, aber nie so weit, dass nichts mehr zu sehen ist. Malt
   * nicht: Das tut `folge`, einmal je Bild.
   */
  const schiebe = (sicht: Sicht) => {
    const kaesten = Object.entries(stand.current.lagen).map(([id, p]) => ({
      ...p,
      ...groesse(id),
    }));
    setzeStand({
      sicht: flaeche ? haltImBild(sicht, kaesten, flaeche) : sicht,
    });
  };
  const merkeSicht = () => {
    offeneSicht.current = false;
    merke(stand.current.sicht);
  };

  // Eine Bewegung gleitet; eine neue löst sie ab, und jede Berührung hält an.
  const laeuft = useRef(0);
  const halteAn = () => cancelAnimationFrame(laeuft.current);
  useEffect(() => () => cancelAnimationFrame(laeuft.current), []);
  const gleite = (ziel: { sicht?: Sicht; lagen?: Lagen }) => {
    halteAn();
    const von = stand.current;
    const lang = dauer("ui");
    const zwischen = (a: Punkt, b: Punkt, k: number) => ({
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
    });
    const anfang = performance.now();
    const schritt = (jetzt: number) => {
      const anteil = lang > 0 ? Math.min(1, (jetzt - anfang) / lang) : 1;
      const k = 1 - (1 - anteil) ** 3;
      const nach = ziel.sicht;
      zeige({
        ...(nach && {
          sicht: {
            zoom: von.sicht.zoom + (nach.zoom - von.sicht.zoom) * k,
            ...zwischen(von.sicht, nach, k),
          },
        }),
        ...(ziel.lagen && {
          lagen: Object.fromEntries(
            Object.entries(ziel.lagen).map(([id, p]) => [
              id,
              zwischen(von.lagen[id] ?? p, p, k),
            ]),
          ),
        }),
      });
      if (anteil < 1) laeuft.current = requestAnimationFrame(schritt);
      else if (nach) merkeSicht();
    };
    if (lang > 0) laeuft.current = requestAnimationFrame(schritt);
    else schritt(anfang);
  };

  const richteEin = () => {
    if (!offeneSicht.current || !flaeche?.breite || !lagen) return;
    zeige({ lagen, sicht: passend() });
    offeneSicht.current = false;
  };

  /** Der nächste Satz Lagen gleitet an seinen Ort, statt zu springen. */
  const sanft = useRef(false);
  // Vor dem Malen: Neue Lagen gelten, und wer folgt, passt die Sicht ein.
  useLayoutEffect(() => {
    if (!lagen) return;
    if (sanft.current) {
      sanft.current = false;
      gleite({ lagen });
      return;
    }
    if (gesteRef.current.art === "teil") return;
    halteAn();
    zeige({ lagen });
    richteEin();
  }, [lagen]);
  const vorher = useRef<typeof flaeche>(undefined);
  useLayoutEffect(() => {
    if (!flaeche?.breite) return;
    const alt = vorher.current;
    vorher.current = flaeche;
    // Nach dem Drehen des Telefons läge die Zeichnung sonst daneben.
    if (alt && alt.breite !== flaeche.breite) offeneSicht.current = true;
    if (offeneSicht.current) richteEin();
    // Geht das Blatt auf oder zu, rücken die Kacheln um die halbe Höhe; die
    // Bausteine gehen mit, sonst lägen sie unter dem Blatt.
    else if (alt && alt.hoehe !== flaeche.hoehe) {
      const { sicht } = stand.current;
      zeige({
        sicht: { ...sicht, y: sicht.y + (flaeche.hoehe - alt.hoehe) / 2 },
      });
    }
  }, [flaeche]);
  // Was einmal liegt, bleibt liegen.
  useEffect(() => {
    if (!lagen || !ort || !aktuell) return;
    const verlauf = verlaufVon(pfad);
    const bekannt = sieh(verlauf, aktuell.hdl.text);
    const f = frisch.current;
    const plaetze = haltFest(ort.plaetze, aktuell.hdl.teile, lagen, bekannt);
    merkeNummern(verlauf, nummern(plaetze, aktuell.hdl.teile, bekannt));
    if (f) {
      const i = ordne(plaetze, aktuell.hdl.teile, bekannt).findIndex(
        (p) => p?.nr === f.nr,
      );
      const id = aktuell.hdl.teile[i]?.id;
      if (id) {
        frisch.current = undefined;
        zeigeNeu(id, lagen[id]);
      }
    }
    if (!gleich(plaetze, ort.plaetze)) speichere({ ...ort, plaetze });
  }, [lagen]);

  // --- Auswahl und Blätter -------------------------------------------------
  const [wahl, setWahl] = useState<Wahl>();
  const [meldung, setMeldung] = useState<string>();
  const [offen, setOffen] = useState<Offen>();
  /** Eben hinzugefügt, kurz hervorgehoben. */
  const [neuTeil, setNeuTeil] = useState<string>();
  /** Neben den zuletzt gewählten oder hinzugefügten Baustein kommt der nächste. */
  const letzterKasten = useRef<Kasten>(undefined);
  const [eingefuehrt, setEingefuehrt] = useBildschirmZustand(
    "schaltplan/einfuehrung",
    false,
  );
  const zu = () => setOffen(undefined);
  // Leitungen und Bausteine heißen nach ihrer Stelle im Text: Ein neuer Text
  // hebt die Wahl auf. Nur ein Pin bleibt gewählt, wenn ein Baustein dazukam.
  const textRef = useRef(text);
  textRef.current = text;
  const behalte = useRef(false);
  useEffect(() => {
    if (!behalte.current) setWahl(undefined);
    behalte.current = false;
    layoutVerlauf.current = {
      zurueck: layoutVerlauf.current.zurueck.filter((s) => s.text === text),
      vor: layoutVerlauf.current.vor.filter((s) => s.text === text),
    };
    setOffen((o) =>
      o?.art === "bauteile" || o?.art === "liste" ? o : undefined,
    );
  }, [text]);
  const zeigeNeu = (id: string, ecke: Punkt) => {
    const k = { ...ecke, ...groesse(id) };
    letzterKasten.current = k;
    setNeuTeil(id);
    if (!flaeche) return;
    // Der Hinweis unten darf den neuen Baustein nicht verdecken.
    const verdeckt = eingefuehrt ? 0 : touch["io-pitch"] * 2.5;
    const ziel = insBild(stand.current.sicht, k, {
      ...flaeche,
      hoehe: flaeche.hoehe - verdeckt,
    });
    if (!gleich(ziel, stand.current.sicht)) gleite({ sicht: ziel });
  };
  useEffect(() => {
    if (neuTeil === undefined) return;
    const uhr = setTimeout(() => setNeuTeil(undefined), dauerMs.celebrate);
    return () => clearTimeout(uhr);
  }, [neuTeil]);

  useImperativeHandle(griff, () => ({
    oeffneBauteile: () => setOffen({ art: "bauteile" }),
    oeffneListe: () => {
      setMeldung(undefined);
      setOffen({ art: "liste" });
    },
    melde: setMeldung,
  }));

  const gewaehlterPin = wahl?.art === "pin" ? wahl.schluessel : undefined;
  const beschriftung = (schluessel: string) => {
    const s = stelleVon(schluessel);
    if (s.teil === null) return s.pin;
    const zeile = teile
      .find((x) => x.id === s.teil)
      ?.ein.concat(teile.find((x) => x.id === s.teil)?.aus ?? [])
      .find((p) => p.schluessel === schluessel);
    return `${bausteinName(teile, s.teil)}.${zeile?.text ?? s.pin}`;
  };

  // --- Text schreiben ------------------------------------------------------
  /** Die Nummern der Bausteine im heutigen Text. */
  const jetzigeNummern = () =>
    aktuell && ort
      ? nummern(
          ort.plaetze,
          aktuell.hdl.teile,
          sieh(verlaufVon(pfad), aktuell.hdl.text),
        )
      : undefined;
  /** `nrs`: wer im neuen Text wer ist; ohne Angabe bleibt die Reihenfolge. */
  const schreibe = (neu: string, nrs = jetzigeNummern()) => {
    trage(verlaufVon(pfad), neu, nrs);
    // Die Sicht bleibt stehen, auch wenn die Zeichnung wächst.
    merkeSicht();
    editor.current?.ersetze(neu);
    signal({ type: "press" });
  };

  const notizText = (nein: Extract<Verbunden, { art: "nein" }>): string => {
    switch (nein.grund) {
      case "zwei-quellen":
        return t`Both ends send a signal. A wire goes from a source to a target.`;
      case "zwei-senken":
        return t`Both ends receive a signal. A wire goes from a source to a target.`;
      case "nur-ueber-bauteil":
        return t`A *chip* input reaches a *chip* output only through a part.`;
      case "breite":
        return t`Both ends need the same number of bits.`;
      case "schleife":
        return t`This wire would form a loop without a \`DFF\`.`;
    }
  };

  /** `ersetzt`: eine Leitung, die dafür weicht (andere Bits). */
  const verbindeStellen = async (
    a: Stelle,
    b: Stelle,
    bits?: Bits,
    ersetzt?: string,
  ) => {
    const m = aktuell;
    if (!m) return;
    const alt = m.verdrahtung.verbindungen.find(
      (v) => leitungsId(v) === ersetzt,
    );
    const ohne = alt && lies(entferneDraht(m.hdl, m.sigs, alt.teil, alt.draht));
    const hdl = ohne?.ok ? ohne.hdl : m.hdl;
    const ergebnis = await verbinde(hdl, m.sigs, a, b, { ordner, fs }, bits);
    // Der Text hat sich inzwischen geändert.
    if (textRef.current !== m.hdl.text) return;
    setWahl(undefined);
    // Die Liste bleibt offen: Dort nennt man den nächsten Draht.
    setOffen((o) => (o?.art === "liste" ? o : undefined));
    if (ergebnis.art === "text") {
      // Wer verbunden hat, braucht den Hinweis nicht mehr.
      setEingefuehrt(true);
      schreibe(ergebnis.text);
    } else if (ergebnis.art === "bits") {
      setOffen(ergebnis);
      signal({ type: "key" });
    } else {
      setMeldung(notizText(ergebnis));
      signal({ type: "compileError" });
    }
  };

  /** Ein Anschluss ist genannt: der erste wird gewählt, der zweite verbunden. */
  const nennePin = (schluessel: string) => {
    if (!aktuell) return;
    setMeldung(undefined);
    if (gewaehlterPin === undefined) {
      setWahl({ art: "pin", schluessel });
      signal({ type: "key" });
    } else if (schluessel === gewaehlterPin) {
      setWahl(undefined);
    } else {
      void verbindeStellen(stelleVon(gewaehlterPin), stelleVon(schluessel));
    }
  };

  const betaetige = (name: string) => {
    const pin = gezeigt?.hdl.eingaenge.find((p) => p.name === name);
    if (!pin) return;
    // Wer schaltet, braucht den Hinweis nicht mehr.
    setEingefuehrt(true);
    if (pin.breite > 1) setOffen({ art: "bus", name });
    else eingaenge.kippe(name);
  };

  // --- Gesten --------------------------------------------------------------
  const gesteRef = useRef<Geste>(RUHE);
  /** Was ein Finger trägt, für den Schatten. */
  const [gehoben, setGehoben] = useState<string>();
  /** Der Draht am Finger: woher, und auf welchem Pin er einrasten würde. */
  const [zug, setZug] = useState<{ von: string; gefangen?: string }>();

  const zielUnter = (p: Punkt): Ziel => {
    const plan = bild.current?.plan();
    return plan
      ? zielBei(plan, p, (q) => bild.current?.leitungBei(q))
      : { art: "leer" };
  };
  /** Der Pin, auf dem ein Draht an diesem Punkt landet. */
  const landung = (p: Punkt, von: string) => {
    const plan = bild.current?.plan();
    if (!plan) return undefined;
    const kachel = kachelBei(plan, plan.orte, p);
    return kachel && kachel !== von ? kachel : fang(plan.orte, p, von);
  };

  const tipp = (ziel: Ziel, p: Punkt) => {
    if (gewaehlterPin !== undefined) {
      // Solange ein Draht wartet, ist jeder Pin in der Nähe gemeint.
      const pin =
        ziel.art === "pin" || ziel.art === "kachel"
          ? ziel.schluessel
          : landung(p, gewaehlterPin);
      if (pin) nennePin(pin);
      else setWahl(undefined);
      return;
    }
    // Zwischen zwei Nachbarn liegen überall Trefferkreise von Pins: Wer dort
    // die Leitung selbst trifft und nicht den Punkt, meint die Leitung.
    const o =
      ziel.art === "pin" && bild.current?.plan()?.orte.get(ziel.schluessel);
    const id = o && bild.current?.leitungBei(p);
    if (
      id &&
      Math.hypot(o.x - p.x, o.y - p.y) > touch["pin-dot-active"] * 0.75
    ) {
      ziel = { art: "leitung", id };
    }
    switch (ziel.art) {
      case "kachel": {
        const { pin } = stelleVon(ziel.schluessel);
        if (gezeigt?.hdl.eingaenge.some((e) => e.name === pin)) betaetige(pin);
        else nennePin(ziel.schluessel);
        return;
      }
      case "pin":
        nennePin(ziel.schluessel);
        return;
      case "leer":
        setWahl(undefined);
        return;
      default:
        if (!aktuell || (wahl?.art === ziel.art && wahl.id === ziel.id)) {
          setWahl(undefined);
          return;
        }
        setWahl(ziel);
        signal({ type: "key" });
        if (ziel.art === "teil") {
          letzterKasten.current = lagen && {
            ...lagen[ziel.id],
            ...groesse(ziel.id),
          };
        }
    }
  };

  /** Wie weit jede Leitung an diesem Baustein davon weg ist, gerade zu sein. */
  const versatzAn = (id: string): number[] => {
    const plan = bild.current?.plan();
    return leitungen.flatMap((l) => {
      const [von, nach] = [plan?.orte.get(l.von), plan?.orte.get(l.nach)];
      const [vonHier, nachHier] = [l.von, l.nach].map(
        (k) => stelleVon(k).teil === id,
      );
      if (!von || !nach || vonHier === nachHier) return [];
      const dy = (nach.y - von.y) / stand.current.sicht.zoom;
      return [vonHier ? dy : -dy];
    });
  };
  const zoomMax = () => touch[istAx() ? "zoom-max-ax" : "zoom-max"];
  const wirke = (w: Wirkung) => {
    const { sicht, roll } = stand.current;
    switch (w.art) {
      case "schwenk":
        schiebe({ ...sicht, x: sicht.x + w.dx, y: sicht.y + w.dy });
        break;
      case "zwei":
        schiebe(zweiFinger(sicht, w.vorher, w.nachher, zoomMax()));
        break;
      case "rollen": {
        const seite = ein.some((k) => k.schluessel === w.schluessel)
          ? "ein"
          : "aus";
        const { weg } = schiene(
          (seite === "ein" ? ein : aus).length,
          flaeche?.hoehe ?? 0,
        );
        setzeStand({
          roll: {
            ...roll,
            [seite]: Math.max(0, Math.min(weg, roll[seite] - w.dy)),
          },
        });
        break;
      }
      case "tipp":
        tipp(w.ziel, w.bild);
        break;
      case "draht-los": {
        const ziel = landung(w.bild, w.von);
        setMeldung(undefined);
        if (ziel) void verbindeStellen(stelleVon(w.von), stelleVon(ziel));
        // Daneben losgelassen: Der Anfang bleibt gewählt, das Ziel darf noch
        // getippt werden.
        else setWahl({ art: "pin", schluessel: w.von });
        break;
      }
      case "teil-los": {
        if (!ort || !aktuell || !lagen) break;
        const kaesten = Object.entries(lagen)
          .filter(([id]) => id !== w.id)
          .map(([id, p]) => ({ ...p, ...groesse(id) }));
        const lage = stand.current.lagen[w.id];
        const platz = freierPlatz(
          {
            ...lage,
            y: lage.y + richteAus(versatzAn(w.id), touch["drag-slop"]),
            ...groesse(w.id),
          },
          kaesten,
        );
        letzterKasten.current = { ...platz, ...groesse(w.id) };
        const neu = { ...lagen, [w.id]: platz };
        sanft.current = true;
        legeAb({
          plaetze: haltFest(
            ort.plaetze,
            aktuell.hdl.teile,
            neu,
            sieh(verlaufVon(pfad), aktuell.hdl.text),
          ),
        });
        // Fast nicht bewegt: Es liegt schon da, gleitet aber noch zurück.
        if (gleich(lagen[w.id], platz)) {
          sanft.current = false;
          gleite({ lagen });
        }
        signal({ type: "press" });
        break;
      }
      case "geordnet":
        if (schwebeReihen) legeAb({ reihen: schwebeReihen });
        signal({ type: "press" });
        break;
      case "details":
        setWahl(undefined);
        if (aktuell) setOffen({ art: "details", id: w.id });
        break;
    }
  };
  // Kein Zug rendert je `pointermove`: Was der Finger hält oder schiebt, folgt
  // ihm direkt im DOM, höchstens einmal je Bild. Zwei Finger melden sich je Bild
  // mindestens zweimal, und Messen nach dem Malen erzwänge jedes Mal ein Layout.
  /** Wo der gezogene Baustein lag, als der Finger ihn griff (Welt). */
  const griffEcke = useRef<Punkt>(undefined);
  const folge = () => {
    const g = gesteRef.current;
    const { sicht } = stand.current;
    if (g.art === "teil" && griffEcke.current) {
      const ecke = {
        x: griffEcke.current.x + (g.bild.x - g.start.x) / sicht.zoom,
        y: griffEcke.current.y + (g.bild.y - g.start.y) / sicht.zoom,
      };
      zeige({
        lagen: {
          ...stand.current.lagen,
          [g.id]: flaeche
            ? imFeld({ ...ecke, ...groesse(g.id) }, sicht, flaeche)
            : ecke,
        },
      });
    } else if (g.art === "draht") {
      const gefangen = landung(g.bild, g.von);
      const o = gefangen && bild.current?.plan()?.orte.get(gefangen);
      zeige({ gummi: { von: g.von, nach: o || g.bild } });
      setZug((alt) => {
        if (alt?.von === g.von && alt.gefangen === gefangen) return alt;
        return { von: g.von, gefangen };
      });
    } else if (g.art === "ordnen") {
      const seite = ein.some((k) => k.schluessel === g.schluessel)
        ? "ein"
        : "aus";
      const liste = (seite === "ein" ? ein : aus).map((k) => k.name);
      const { schritt, oben } = schiene(liste.length, flaeche?.hoehe ?? 0);
      const platz = Math.max(
        0,
        Math.min(
          liste.length - 1,
          Math.floor((g.bild.y - oben + stand.current.roll[seite]) / schritt),
        ),
      );
      const { pin } = stelleVon(g.schluessel);
      if (liste.indexOf(pin) === platz) return;
      const folgeNeu = liste.filter((n) => n !== pin);
      folgeNeu.splice(platz, 0, pin);
      setSchwebeReihen({ ...reihen, [seite]: folgeNeu });
      signal({ type: "key" });
    } else {
      // Schieben, zoomen, rollen: Den Stand hat `wirke` schon gesetzt.
      bild.current?.male();
    }
  };
  const folgeRef = useRef(folge);
  folgeRef.current = folge;
  const anfrage = useRef(0);
  const plane = () => {
    anfrage.current ||= requestAnimationFrame(() => {
      anfrage.current = 0;
      folgeRef.current();
    });
  };
  useEffect(() => () => cancelAnimationFrame(anfrage.current), []);
  useEffect(() => {
    if (zug?.gefangen) signal({ type: "key" });
  }, [zug?.gefangen]);

  const sende = (e: Ereignis) => {
    // Losgelassen vor dem nächsten Bild: erst folgen, dann ablegen.
    if (e.art !== "zug" && anfrage.current) {
      cancelAnimationFrame(anfrage.current);
      anfrage.current = 0;
      folge();
    }
    if (e.art === "ab") {
      halteAn();
      // Was eben noch glitt, liegt jetzt.
      if (lagen && gesteRef.current.art === "ruhe") zeige({ lagen });
      setMeldung(undefined);
    }
    const alt = gesteRef.current;
    const kachelRollt =
      alt.art === "gedrueckt" &&
      alt.ziel.art === "kachel" &&
      schiene(
        (alt.start.x < (flaeche?.breite ?? 0) / 2 ? ein : aus).length,
        flaeche?.hoehe ?? 0,
      ).weg > 0;
    let [neu, wirkung] = geste(alt, e, kachelRollt);
    // Gesperrt lässt sich nur schieben, zoomen und ein Eingang umlegen.
    if (
      !aktuell &&
      (neu.art === "teil" || neu.art === "draht" || neu.art === "ordnen")
    ) {
      neu = { art: "verbraucht", finger: neu.finger };
    }
    gesteRef.current = neu;
    if (neu.art !== alt.art) {
      if (neu.art === "teil") {
        griffEcke.current = stand.current.lagen[neu.id];
        setGehoben(neu.id);
        setWahl(undefined);
        signal({ type: "press" });
      } else if (neu.art === "draht") {
        setWahl(undefined);
        signal({ type: "press" });
      } else if (neu.art === "schwenk" || neu.art === "zwei") {
        // Der Ring steht über seinem Baustein und ginge nicht mit.
        if (wahl?.art === "teil") setWahl(undefined);
      }
    }
    if (wirkung) wirke(wirkung);
    // Vorbei, abgelegt oder vom zweiten Finger abgebrochen.
    if (alt.art !== neu.art) {
      if (alt.art === "teil") {
        setGehoben(undefined);
        if (wirkung?.art !== "teil-los" && lagen) gleite({ lagen });
      }
      if (alt.art === "ordnen") setSchwebeReihen(undefined);
      if (alt.art === "draht") {
        setZug(undefined);
        zeige({ gummi: undefined });
      }
      if (neu.art === "ruhe") setGehoben(undefined);
      if (neu.art === "ruhe" && (alt.art === "schwenk" || alt.art === "zwei")) {
        merkeSicht();
      }
    }
    switch (neu.art) {
      case "teil":
      case "draht":
      case "ordnen":
      case "schwenk":
      case "zwei":
      case "rollen":
        plane();
    }
  };

  // --- Bausteine -----------------------------------------------------------
  /**
   * Merkt einen Baustein, der gleich in den Text kommt. Sein Platz ist der
   * freie, der `nahe` am nächsten liegt; er findet sich mit dem neuen Text.
   */
  const lege = (art: string, nahe: Punkt): number[] | undefined => {
    if (!ort) return;
    const nr = naechsteNr(ort.plaetze);
    const nrs = jetzigeNummern();
    frisch.current = { nr, nahe };
    speichere({
      ...ort,
      plaetze: [...ort.plaetze, { nr, name: art, draehte: [], ...nahe }],
    });
    return nrs && [...nrs, nr];
  };
  const setzeEin = (signatur: string) => {
    zu();
    if (!aktuell || !flaeche) return;
    const { sicht } = stand.current;
    const platz = mitte(flaeche);
    const links = zuWelt(sicht, {
      x: platz.x,
      y: platz.y + platz.hoehe / 2,
    });
    // Rechts neben den zuletzt gewählten oder hinzugefügten. Ist die Zeile voll,
    // beginnt darunter die nächste, wie bei Text; der erste steht darum links.
    const neben = letzterKasten.current;
    const anfang = links.x + touch["part-gap"] / 4;
    const rechts = zuWelt(sicht, { x: platz.x + platz.breite, y: 0 }).x;
    let nahe = neben && rechtsNeben(neben);
    if (neben && nahe && nahe.x + touch["part-width"] > rechts) {
      nahe = {
        x: anfang,
        y: neben.y + neben.hoehe + touch["part-gap"] / 2,
      };
    }
    behalte.current = true;
    const nrs = lege(
      signatur.slice(0, signatur.indexOf("(")),
      nahe ?? {
        x: anfang,
        y: links.y - touch["pin-pitch"] * 1.5,
      },
    );
    schreibe(fuegeEin(aktuell.hdl, signatur), nrs);
  };
  type Teil = Hdl["teile"][number];
  const teilMit = (id: string | undefined) =>
    aktuell?.hdl.teile.find((x) => x.id === id);
  const wahlTeil = teilMit(wahl?.art === "teil" ? wahl.id : undefined);
  const detailTeil = teilMit(offen?.art === "details" ? offen.id : undefined);
  const schliesse = () => {
    zu();
    setWahl(undefined);
  };
  const verdopple = (teil: Teil) => {
    schliesse();
    const signatur = aktuell?.sigs.get(teil.name);
    const vorbild = lagen?.[teil.id];
    if (!aktuell || !signatur || !vorbild) return;
    const nrs = lege(teil.name, {
      x: vorbild.x,
      y: vorbild.y + groesse(teil.id).hoehe + touch["part-gap"] / 2,
    });
    schreibe(fuegeEin(aktuell.hdl, leererBaustein(teil.name, signatur)), nrs);
  };
  const entferne = (teil: Teil) => {
    schliesse();
    if (!aktuell || !ort) return;
    const index = aktuell.hdl.teile.indexOf(teil);
    const nrs = jetzigeNummern();
    const platz = ordne(
      ort.plaetze,
      aktuell.hdl.teile,
      sieh(verlaufVon(pfad), aktuell.hdl.text),
    )[index];
    letzterKasten.current = undefined;
    speichere({ ...ort, plaetze: entfernt(ort.plaetze, platz) });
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
  /** Ordnet alles neu, wie beim allerersten Bild, und passt die Sicht ein. */
  const raeumeAuf = () => {
    if (!aktuell || !ort || !lagen || !flaeche) return;
    const neu = ordneFuer(flaeche);
    letzterKasten.current = undefined;
    legeAb({
      plaetze: haltFest(
        ort.plaetze,
        aktuell.hdl.teile,
        neu,
        sieh(verlaufVon(pfad), aktuell.hdl.text),
      ),
    });
    // Beides in einer Bewegung; die Lagen, die gleich kommen, sind dieselben.
    stand.current = { ...stand.current, sicht: passend(neu) };
    sanft.current = true;
    if (gleich(neu, lagen)) {
      sanft.current = false;
      bild.current?.male();
    }
    merkeSicht();
  };

  const bauteile = useMemo(() => allowedParts(kapitel, chip), [kapitel, chip]);
  const fortschritt = useMemo(
    () => (offen?.art === "bauteile" ? teststaende?.() : undefined),
    [offen?.art],
  );

  /** Rückgängig (-1) oder wiederholen (1): erst ein Zug, dann der Text. */
  const blaettere = (richtung: -1 | 1) => {
    merkeSicht();
    setWahl(undefined);
    const v = layoutVerlauf.current;
    const [von, nach] = richtung < 0 ? [v.zurueck, v.vor] : [v.vor, v.zurueck];
    const schritt = von.at(-1);
    if (schritt && schritt.text === aktuell?.hdl.text) {
      von.pop();
      nach.push(schritt);
      sanft.current = true;
      speichere(richtung < 0 ? schritt.vorher : schritt.nachher);
      return;
    }
    verlaufVon(pfad).richtung = richtung;
    if (richtung < 0) editor.current?.rueckgaengig();
    else editor.current?.wiederholen();
  };

  // --- Leiste --------------------------------------------------------------
  const symbol = (
    art: "undo" | "redo" | "fit" | "graph" | "close",
    label: string,
    onDruck: () => void,
    geht = true,
  ) => (
    <Knopf
      variante="still"
      nurSymbol
      symbol={<Symbol name={art} />}
      label={label}
      deaktiviert={!geht}
      onDruck={onDruck}
    />
  );
  // Mit dem Takt daneben oder bei sehr großer Schrift bleibt nur das Zeichen.
  const nurZeichen = istAx() || takt !== undefined;
  const bauteilKnopf = (
    <Knopf
      symbol={<Symbol name="plus" />}
      label={t`Add part`}
      deaktiviert={!aktuell}
      onDruck={() => setOffen({ art: "bauteile" })}
      {...(nurZeichen ? { nurSymbol: true } : { children: t`Part` })}
    />
  );
  const abbrechen = symbol("close", t`Cancel`, () => setWahl(undefined));

  /** Ein Pin wartet auf sein Gegenstück; ein Eingang kann auch fest sein. */
  const pinLeiste = (m: Modell, schluessel: string) => {
    const stelle = stelleVon(schluessel);
    const istQuelle = anschluss(m.hdl, m.sigs, stelle)?.quelle ?? true;
    const zeile = m.verdrahtung.teile
      .find((x) => x.id === stelle.teil)
      ?.ein.find((z) => z.schluessel === schluessel);
    const teil = stelle.teil;
    return (
      <>
        <Text art="footnote">{t`Tap the target`}</Text>
        {!istQuelle && teil !== null && zeile && (
          <>
            {([0, 1] as const).map((wert) => (
              <Knopf
                key={wert}
                label={t`Set to constant ${wert}`}
                deaktiviert={zeile.konstante === wert}
                onDruck={() => schreibe(setzeKonstante(m.hdl, stelle, wert))}
              >
                {String(wert)}
              </Knopf>
            ))}
            {zeile.draht !== undefined && (
              <Knopf
                variante="zerstoerend"
                onDruck={() =>
                  schreibe(entferneDraht(m.hdl, m.sigs, teil, zeile.draht ?? 0))
                }
              >
                {t`Disconnect`}
              </Knopf>
            )}
          </>
        )}
        {istQuelle && bauteilKnopf}
        {abbrechen}
      </>
    );
  };

  const gewaehlteLeitung =
    wahl?.art === "leitung"
      ? aktuell?.verdrahtung.verbindungen.find((v) => leitungsId(v) === wahl.id)
      : undefined;
  const leitungsLeiste = (
    m: Modell,
    v: NonNullable<typeof gewaehlteLeitung>,
  ) => {
    const { name } = m.verdrahtung.netze[v.netz];
    const s = signalAuf(m.verdrahtung, v, signale);
    const wert = s ? formatiere(s.wert, s.breite, eingaenge.format) : undefined;
    const vonBauteil = stelleVon(v.von).teil !== null;
    const zuBauteil = stelleVon(v.nach).teil !== null;
    const [q, z] = [v.von, v.nach].map((k) => {
      const stelle = stelleVon(k);
      return { ...stelle, bereich: undefined };
    });
    const busse =
      (anschluss(m.hdl, m.sigs, q)?.breite ?? 1) > 1 ||
      (anschluss(m.hdl, m.sigs, z)?.breite ?? 1) > 1;
    return (
      <>
        <Text art="footnote" als="p">
          {markiert(
            wert === undefined ? `\`${name}\`` : `\`${name}\` = \`${wert}\``,
          )}
        </Text>
        {busse && (
          <Knopf
            variante="still"
            onDruck={() =>
              setOffen({
                art: "bits",
                quelle: q,
                ziel: z,
                ersetzt: wahl?.art === "leitung" ? wahl.id : undefined,
              })
            }
          >
            {t`Bits`}
          </Knopf>
        )}
        {vonBauteil && zuBauteil && (
          <Knopf
            variante="still"
            onDruck={() => setOffen({ art: "name", netz: name })}
          >
            {t`Rename`}
          </Knopf>
        )}
        <Knopf
          variante="zerstoerend"
          label={t`Remove wire to ${beschriftung(v.nach)}`}
          onDruck={() =>
            schreibe(entferneDraht(m.hdl, m.sigs, v.teil, v.draht))
          }
        >
          {t`Remove`}
        </Knopf>
        {abbrechen}
      </>
    );
  };

  const leiste =
    aktuell && gewaehlterPin !== undefined ? (
      pinLeiste(aktuell, gewaehlterPin)
    ) : aktuell && gewaehlteLeitung ? (
      leitungsLeiste(aktuell, gewaehlteLeitung)
    ) : (
      <>
        {bauteilKnopf}
        {symbol("undo", t`Undo`, () => blaettere(-1))}
        {symbol("redo", t`Redo`, () => blaettere(1))}
        {symbol("fit", t`Fit`, () => gleite({ sicht: passend() }))}
        {symbol("graph", t`Tidy up`, raeumeAuf, !!aktuell && teile.length > 0)}
        {!nurZeichen && (
          <Knopf
            variante="still"
            deaktiviert={Object.keys(eingaenge.fest).length === 0}
            label={t`Set all inputs to 0`}
            onDruck={eingaenge.alleAufNull}
          >
            {t`All 0`}
          </Knopf>
        )}
        {takt}
      </>
    );

  // --- Zeilen über der Fläche ----------------------------------------------
  const zeile = sperre?.grund === "syntax" ? sperre.zeile : undefined;
  // Die Zeile kennt dieser Leser genauer als der Übersetzer.
  const geheZumFehler = () => {
    if (zeile === undefined) {
      onZumFehler();
      return;
    }
    const zeilen = text.split("\n");
    const start = zeilen
      .slice(0, zeile - 1)
      .reduce((n, z) => n + z.length + 1, 0);
    onImText({ start, end: start + zeilen[zeile - 1].length, line: zeile });
  };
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
  const hinweis = sperre && (
    <>
      <Text als="p" art="footnote">
        {markiert(sperrText(sperre))}
        {hatStand &&
          sperre.grund !== "builtin" &&
          ` ${t`The drawing shows the last valid state.`}`}
      </Text>
      {sperre.grund !== "builtin" && (
        <Knopf variante="still" onDruck={geheZumFehler}>
          {t`Go to error`}
        </Knopf>
      )}
    </>
  );
  const schwebend = meldung ? (
    <Text als="p" art="footnote">
      {markiert(meldung)}
    </Text>
  ) : !eingefuehrt && !sperre && teile.length > 0 ? (
    <>
      <Text als="p" art="footnote" farbe="ink-2">
        {markiert(
          t`Tap an input to switch between \`0\` and \`1\`. Drag from *pin* to *pin* to connect.`,
        )}
      </Text>
      <Knopf variante="still" onDruck={() => setEingefuehrt(true)}>
        {t`Got it`}
      </Knopf>
    </>
  ) : undefined;

  // --- Ring und Blätter ----------------------------------------------------
  const ringKasten = wahlTeil && bild.current?.plan()?.kaesten.get(wahlTeil.id);
  const ring = wahlTeil && ringKasten && flaeche && (
    <Aktionsring
      key={wahlTeil.id}
      label={t`Actions for ${bausteinName(teile, wahlTeil.id)}`}
      mitte={{
        x: ringKasten.x + ringKasten.breite / 2,
        y: ringKasten.y + ringKasten.hoehe / 2,
      }}
      radius={Math.max(
        // So weit draußen, dass auch die Wörter den Baustein frei lassen.
        Math.hypot(ringKasten.breite, ringKasten.hoehe) / 2 +
          touch["target-min"],
        // Klein gezoomt lägen die Namen der Aktionen sonst übereinander.
        touch["target-min"] * 2,
      )}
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
            setWahl(undefined);
            setOffen({ art: "details", id: wahlTeil.id });
          },
        },
      ]}
    />
  );

  const listenzeile = (
    schluessel: string,
    titel = beschriftung(schluessel),
  ): Listenzeile => {
    const v = gezeigt?.verdrahtung;
    const zeile = v?.teile
      .flatMap((x) => x.ein)
      .find((z) => z.schluessel === schluessel);
    const namen = v?.verbindungen
      .filter((k) => k.von === schluessel || k.nach === schluessel)
      .map((k) => v.netze[k.netz].name + k.busteil);
    return {
      schluessel,
      titel,
      draht:
        zeile?.konstante !== undefined
          ? String(zeile.konstante)
          : (zeile?.ohneQuelle ??
            ([...new Set(namen)].join(", ") || undefined)),
      gewaehlt: schluessel === gewaehlterPin,
    };
  };
  const listenZeilen =
    offen?.art === "liste"
      ? [
          ...ein.map((k) => listenzeile(k.schluessel, t`Input ${k.name}`)),
          ...aus.map((k) => listenzeile(k.schluessel, t`Output ${k.name}`)),
          ...teile.flatMap((b) =>
            [...b.ein, ...b.aus].map((p) => listenzeile(p.schluessel)),
          ),
        ]
      : [];
  const detailBild = teile.find((b) => b.id === detailTeil?.id);

  const bitsEnde = (stelle: Stelle, bereich = stelle.bereich): BitsEnde => {
    const weit =
      (aktuell && anschluss(aktuell.hdl, aktuell.sigs, stelle)?.breite) ?? 1;
    return {
      name: beschriftung(
        stelle.teil === null
          ? kachelSchluessel(stelle.pin)
          : `${stelle.teil}:${stelle.pin}`,
      ),
      breite: weit,
      wahl: bereich ?? { von: 0, bis: weit - 1 },
    };
  };
  const bitsVon = () => {
    if (offen?.art !== "bits" || !aktuell) return undefined;
    // Wer die Bits einer Leitung ändert, beginnt bei denen, die sie hat.
    const alt = aktuell.verdrahtung.verbindungen.find(
      (v) => leitungsId(v) === offen.ersetzt,
    );
    const teilBits = (k: string | undefined) => k && stelleVon(k).bereich;
    const chipBits = alt && bereichAus(alt.busteil);
    return {
      quelle: bitsEnde(
        offen.quelle,
        offen.quelle.bereich ??
          (offen.quelle.teil === null
            ? chipBits
            : teilBits(alt?.von) || undefined),
      ),
      ziel: bitsEnde(
        offen.ziel,
        offen.ziel.bereich ??
          (offen.ziel.teil === null
            ? chipBits
            : teilBits(alt?.nach) || undefined),
      ),
    };
  };
  const busName =
    offen?.art === "bus" || offen?.art === "zahl" ? offen.name : undefined;
  const bus = ein.find((k) => k.name === busName);
  const busText = (k: Kachel) =>
    formatiere(k.wert ?? 0, k.breite, eingaenge.format);

  return (
    <Profiler id="schaltplan" onRender={zaehleCommit}>
      <Schaltbild
        griff={bild}
        stand={stand}
        teile={teile}
        ein={ein}
        aus={aus}
        faktor={faktor}
        leitungen={leitungen}
        gewaehlt={zug?.von ?? gewaehlterPin}
        gefangen={zug?.gefangen}
        netz={gewaehlteLeitung?.netz}
        leitung={wahl?.art === "leitung" ? wahl.id : undefined}
        teil={wahlTeil?.id}
        gehoben={gehoben}
        neu={neuTeil}
        sprechblase={
          zug &&
          (zug.gefangen
            ? `${beschriftung(zug.von)} – ${beschriftung(zug.gefangen)}`
            : beschriftung(zug.von))
        }
        gesperrt={sperre !== undefined}
        hinweis={hinweis}
        leiste={leiste}
        leer={
          gezeigt && teile.length === 0 && !sperre ? (
            <Text als="p" art="callout" farbe="ink-2">
              {t`Nothing connects itself. Add a part, then connect it.`}
            </Text>
          ) : undefined
        }
        meldung={schwebend}
        ueber={ring || undefined}
        onGroesse={setFlaeche}
        onAb={(finger, p) =>
          sende({ art: "ab", finger, bild: p, ziel: zielUnter(p) })
        }
        onZug={(finger, p) => sende({ art: "zug", finger, bild: p })}
        onAuf={(finger, p) => sende({ art: "auf", finger, bild: p })}
        onAbbruch={(finger) => sende({ art: "abbruch", finger })}
        onLang={() => {
          const g = gesteRef.current;
          if (!aktuell || g.art !== "gedrueckt") return;
          if (g.ziel.art !== "teil" && g.ziel.art !== "kachel") return;
          sende({ art: "lang" });
          if (g.ziel.art === "kachel") setGehoben(g.ziel.schluessel);
          signal({ type: "press" });
        }}
        onEingang={betaetige}
        onBaustein={(id) => aktuell && setOffen({ art: "details", id })}
        onPin={nennePin}
      />
      <BauteilBlatt
        offen={offen?.art === "bauteile"}
        teile={bauteile}
        onWahl={setzeEin}
        onSchliessen={zu}
        fortschritt={fortschritt}
      />
      <NameBlatt
        name={offen?.art === "name" ? offen.netz : undefined}
        pruefe={(neu) =>
          offen?.art === "name" &&
          !!aktuell &&
          benenneUm(aktuell.hdl, offen.netz, neu) !== undefined
        }
        onFertig={(neu) => {
          const umbenannt =
            aktuell &&
            offen?.art === "name" &&
            benenneUm(aktuell.hdl, offen.netz, neu);
          zu();
          if (umbenannt && umbenannt !== text) schreibe(umbenannt);
        }}
        onSchliessen={zu}
      />
      <BitsBlatt
        enden={bitsVon()}
        onVerbinde={(bits) => {
          if (offen?.art !== "bits") return;
          void verbindeStellen(offen.quelle, offen.ziel, bits, offen.ersetzt);
        }}
        onSchliessen={zu}
      />
      <TeilBlatt
        offen={detailBild !== undefined}
        titel={detailBild ? bausteinName(teile, detailBild.id) : t`Part`}
        pins={[...(detailBild?.ein ?? []), ...(detailBild?.aus ?? [])].map(
          (p) => listenzeile(p.schluessel, p.text),
        )}
        onPin={(schluessel) => {
          zu();
          nennePin(schluessel);
        }}
        onVerdopple={() => detailTeil && verdopple(detailTeil)}
        onEntferne={() => detailTeil && entferne(detailTeil)}
        onImText={() => detailTeil && imText(detailTeil)}
        onSchliessen={zu}
      />
      <ListenBlatt
        offen={offen?.art === "liste"}
        zeilen={listenZeilen}
        gewaehlt={gewaehlterPin && beschriftung(gewaehlterPin)}
        meldung={meldung}
        onWahl={nennePin}
        onSchliessen={zu}
      />
      <BusBlatt
        bus={
          offen?.art === "bus" && bus
            ? {
                name: bus.name,
                breite: bus.breite,
                wert: bus.wert ?? 0,
                text: busText(bus),
              }
            : undefined
        }
        onBit={(bit) => bus && eingaenge.kippeBit(bus.name, bit)}
        onZahl={() => bus && setOffen({ art: "zahl", name: bus.name })}
        onSchliessen={zu}
      />
      <Zahlenblock
        offen={offen?.art === "zahl" && bus !== undefined}
        titel={`${bus?.name ?? ""}[${bus?.breite ?? 16}]`}
        format={eingaenge.format}
        alt={bus ? busText(bus) : ""}
        lies={(eingabe) =>
          liesZahl(eingabe, bus?.breite ?? 16, eingaenge.format)
        }
        onFertig={(wert) => {
          if (bus) eingaenge.setze(bus.name, wert);
          zu();
        }}
        onSchliessen={zu}
      />
    </Profiler>
  );
}

/** Der Platz rechts neben einem Baustein. */
const rechtsNeben = (k: Kasten): Punkt => ({
  x: k.x + k.breite + touch["part-gap"],
  y: k.y,
});

/**
 * Testhaken: zählt die React-Commits des Schaltplans, damit E2E prüft, dass
 * Ziehen keinen Commit je Schritt auslöst. Nur im Entwicklungsbau; dort ruft
 * React `onRender` auf.
 */
function zaehleCommit() {
  if (!import.meta.env.DEV) return;
  const haken = window as { __n2tSchaltplanCommits?: number };
  haken.__n2tSchaltplanCommits = (haken.__n2tSchaltplanCommits ?? 0) + 1;
}

// Die Werkbank eines HDL-Chips: schreiben, testen, Pins ausprobieren
// (docs/design/kapitel-1.md 2 und 3).
import { useLingui } from "@lingui/react/macro";
import { useClockface } from "@nand2tetris/components/clockface.js";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  type TestRun,
  testsOf,
  useChipPageStore,
} from "@nand2tetris/components/stores/chip.store.js";
import {
  type ProgressData,
  progressStore,
} from "@nand2tetris/components/stores/progress.store.js";
import { REGISTRY } from "@nand2tetris/simulator/chip/builtins/index.js";
import type { Chip as SimChip } from "@nand2tetris/simulator/chip/chip.js";
import type { Span } from "@nand2tetris/simulator/languages/base.js";
import type { Breakpoint } from "@nand2tetris/simulator/test/tst.js";
import {
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { pickFiles, share } from "../../platform";
import { Editor, type EditorGriff } from "../../shell/editor";
import { signal } from "../../shell/feedback";
import { ebenen } from "../ebenen/speicher";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { EIGENE } from "../kapitel/werkzeuge";
import { Bildschirm } from "../ui/bildschirm";
import { Leerzustand } from "../ui/leerzustand";
import { markiert } from "../ui/markiert";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { useBildschirmZustand } from "../zustand/bildschirm_zustand";
import { type Ansicht, WerkbankAnsicht } from "./ansicht";
import { Auftrag, anschluesse, vorlage } from "./auftrag";
import { Bauteile, bauteileVon, stelleImText } from "./bauteile";
import { befundVon } from "./befund";
import type { Reiter } from "./blatt";
import { layoutPfad, vorgabeFormat } from "./eingaenge";
import { RUHE_MS, RuhigeUebersetzung } from "./fehler_ruhe";
import { stelle as fehlerStelle } from "./fehlertexte";
import { Ersetzen } from "./frei/ersetzen";
import { schreibeEin } from "./frei/importieren";
import {
  planeSkripte,
  SKRIPT_AKZEPTIERT,
  type Skripte,
} from "./frei/testskript";
import { findeGeraete } from "./geraete/finden";
import { Geraete } from "./geraete/geraete";
import { Haltepunkte, variablenVon } from "./haltepunkte";
import { type Auswahl, WerkbankMenue } from "./menue";
import { type Anschluss, Pins } from "./pins";
import {
  lies as liesHdl,
  ohneOffene,
  rechenbar,
  unverdrahtet,
} from "./schaltplan/modell";
import { Schaltplan, type SchaltplanGriff } from "./schaltplan/schaltplan";
import { Takt, TaktTaste } from "./takt";
import { Testansicht, type Testteil, zeilenEingaenge } from "./testansicht";
import { bewerte, ergebnisVon, gezeigt, TEMPO } from "./testlauf";
import { useEingaenge } from "./use_eingaenge";
import { useTestlauf } from "./use_testlauf";

interface Props {
  chip: string;
  /** Zweistellige Kapitelnummer der Platine darunter. */
  kapitel: string | undefined;
  onZurueck: () => void;
}

type ImmPin = ReturnType<
  typeof useChipPageStore
>["state"]["sim"]["inPins"][number];

const anschluss = ({ pin, bits }: ImmPin): Anschluss => ({
  name: pin.name,
  breite: pin.width,
  wert: bits.reduce((wert, [bit, v]) => wert | (v << bit), 0),
});

export function Werkbank({ chip, kapitel, onZurueck }: Props) {
  const { t } = useLingui();
  if (!kapitel) {
    return (
      <Bildschirm
        schluessel={`werkbank/${chip}`}
        kopf={<Navigationsleiste titel={chip} onZurueck={onZurueck} />}
      >
        <Leerzustand
          symbol={<Symbol name="chip" />}
          satz={markiert(t`There is no file for this *chip*.`)}
        />
      </Bildschirm>
    );
  }
  return <HdlWerkbank chip={chip} kapitel={kapitel} onZurueck={onZurueck} />;
}

function HdlWerkbank({
  chip,
  kapitel,
  onZurueck,
}: Props & { kapitel: string }) {
  const { t } = useLingui();
  const { fs, localFsRoot } = useContext(BaseContext);
  const { state, actions } = useChipPageStore();
  const ordner = `${localFsRoot ? "" : "/projects"}/${kapitel}`;
  const pfad = `${ordner}/${chip}.hdl`;
  const nummer = Number(kapitel);
  const manifest = KAPITEL_MANIFESTE.find((k) => k.nummer === nummer);

  const [datei, setDatei] = useState<"laedt" | "da" | "fehlt">("laedt");
  const [skript, setSkript] = useState("");
  // Die Vergleichsdatei als Tabelle, solange kein Lauf eine hat. Sie zu lesen
  // dauert länger als alles andere hier: nur, wenn sich die Datei ändert.
  const [vergleich, setVergleich] = useState("");
  const vorgabe = useMemo(() => bewerte(vergleich, vergleich), [vergleich]);
  // Zählt hoch, wenn eine Datei des Tests ersetzt wurde.
  const [skriptStand, setSkriptStand] = useState(0);
  // Die Dateien, die ein geladenes Testskript ersetzen würde.
  const [skriptFrage, setSkriptFrage] = useState<Skripte>();
  // Übersetzen läuft nacheinander; der Wert sagt, ob es gelang.
  const uebersetzt = useRef(Promise.resolve(true));
  // Der Text ändert sich bei jedem Tastendruck, übersetzt wird erst nach Ruhe.
  // Solange es wartet, gehört ein Fehler im Store zu einem älteren Text.
  const [wartet, setWartet] = useState(false);

  const [ansicht, setAnsicht] = useBildschirmZustand<Ansicht>(
    `werkbank/${chip}/ansicht`,
    "text",
  );
  const [wahl, setWahl] = useBildschirmZustand<Reiter>(
    `werkbank/${chip}/reiter`,
    "auftrag",
  );
  const [fokus, setFokus] = useState(false);
  const [tastatur, setTastatur] = useState(false);
  const [menue, setMenue] = useState<Auswahl>();
  const [festAus, setFestAus] = useState<number>();
  // Das Bauteil, das „Im Text zeigen“ markiert.
  const [markierteStelle, setMarkierteStelle] = useState<Span>();

  // Testskripte, die der Lernende für diesen Chip geladen hat.
  const [geladeneTests, setGeladeneTests] = useBildschirmZustand<string[]>(
    `werkbank/${chip}/geladene-tests`,
    [],
  );
  const tests = [...new Set([...testsOf(chip), ...geladeneTests])];
  const [testWahl, setTestWahl] = useBildschirmZustand(
    `werkbank/${chip}/test`,
    chip,
  );
  const testName = tests.includes(testWahl) ? testWahl : tests[0];
  // Ein Chip außerhalb des Kurses hat keinen Auftrag, und einen Test nur, wenn
  // ein Skript da ist: Ein Reiter ohne Inhalt erscheint nicht.
  const grundReiter: readonly Reiter[] =
    manifest?.blattReiter[chip] ??
    (manifest
      ? ["auftrag", "test", "pins"]
      : skript === ""
        ? ["pins"]
        : ["test", "pins"]);
  // Geräte hat jeder Chip, der eines enthält, und nur er.
  const geraete = useMemo(
    () => (state.sim.chip[0] ? findeGeraete(state.sim.chip[0]) : []),
    [state.sim.chip[0]],
  );
  const ohneGeraete = grundReiter.filter((r) => r !== "geraete");
  const reiter: readonly Reiter[] =
    geraete.length > 0 ? [...ohneGeraete, "geraete"] : ohneGeraete;
  const aktiverReiter = reiter.includes(wahl) ? wahl : reiter[0];
  const [testteil, setTestteil] = useBildschirmZustand<Testteil>(
    `werkbank/${chip}/testteil`,
    "tabelle",
  );
  const [tempo, setTempo] = useBildschirmZustand<number>(
    `werkbank/${chip}/tempo`,
    TEMPO.length - 1,
  );
  const [haltepunkte, setHaltepunkte] = useBildschirmZustand<Breakpoint[]>(
    `werkbank/${chip}/haltepunkte`,
    [],
  );
  const [halteOffen, setHalteOffen] = useState(false);
  // Ob der Chip getaktet ist, sagt der eingebaute: In einer leeren Vorlage
  // zählt der Kern jeden unverdrahteten Pin als getaktet.
  const vorlageGetaktet = useMemo(() => {
    const muster = REGISTRY.get(chip)?.();
    const getaktet = muster?.clocked ?? false;
    muster?.remove();
    return getaktet;
  }, [chip]);
  const text = vorlage(chip);
  // Die Spalten der Tabelle kommen aus der Vorlage, nicht aus dem Text: Der
  // kann gerade kaputt sein.
  const vorlageEingaenge = useMemo(
    () =>
      (text && anschluesse(text)?.[0])
        ?.replace(/^IN |\[\d+\]/g, "")
        .split(", "),
    [text],
  );
  const uhr = useClockface();

  const breiten = Object.fromEntries(
    [...state.sim.inPins, ...state.sim.outPins].map(({ pin }) => [
      pin.name,
      pin.width,
    ]),
  );
  const eingaenge = useEingaenge(
    fs,
    kapitel,
    chip,
    vorgabeFormat(skript, breiten),
  );
  // Der Chip, den ein laufender Test treibt: Eine Taste muss auch ihn erreichen.
  const [testChip, setTestChip] = useState<SimChip>();
  const griff = useRef<EditorGriff>(null);
  const schaltplanGriff = useRef<SchaltplanGriff>(null);
  // Der letzte lesbare Text: Ihn zeigt der Schaltplan bei einem Syntaxfehler.
  const lesbar = useRef<{ pfad: string; text: string }>(undefined);
  const istLesbar = useMemo(
    () => datei === "da" && liesHdl(state.files.hdl).ok,
    [datei, state.files.hdl],
  );
  if (istLesbar) lesbar.current = { pfad, text: state.files.hdl };
  const blattId = useId();
  const stufe = useSyncExternalStore(
    ebenen.abonniere,
    () => ebenen.zustand().stapel.find((e) => e.id === blattId)?.stufe,
  );
  const stelle = (neu: "klein" | "mittel" | "gross") =>
    ebenen.sende({ art: "stufe", id: blattId, stufe: neu });

  useEffect(() => {
    let gilt = true;
    const lies = (endung: string) =>
      fs.readFile(`${ordner}/${testName}.${endung}`).catch(() => "");
    void Promise.all([lies("tst"), lies("cmp")]).then(([tst, cmp]) => {
      if (!gilt) return;
      setSkript(tst);
      setVergleich(cmp);
    });
    return () => {
      gilt = false;
    };
  }, [fs, ordner, testName, skriptStand]);

  useEffect(() => {
    let gilt = true;
    const laden = actions.loadChip(pfad, false).then(
      () => {
        if (gilt) setDatei("da");
        return true;
      },
      () => {
        if (gilt) setDatei("fehlt");
        return false;
      },
    );
    uebersetzt.current = laden;
    return () => {
      gilt = false;
    };
  }, [actions, pfad]);

  // Die Eingänge des Bildschirms gelten für den Chip, auch nach dem
  // Übersetzen und nach einem Testlauf.
  const eingangsWerte = (): [string, number][] =>
    state.sim.inPins.map(({ pin }) => [pin.name, eingaenge.wert(pin.name)]);
  const gebaut = state.sim.chip[0];
  const stand = JSON.stringify(eingangsWerte());
  useEffect(() => {
    actions.setInputs(JSON.parse(stand) as [string, number][]);
  }, [actions, gebaut, stand]);
  const werte = useRef(eingangsWerte);
  werte.current = eingangsWerte;

  const roh = state.controls.error;
  const fehler = useMemo(
    () =>
      !wartet && roh
        ? { ...roh, span: fehlerStelle(roh, state.files.hdl) }
        : undefined,
    [wartet, roh, state.files.hdl],
  );
  const hdlText = useRef(state.files.hdl);
  hdlText.current = state.files.hdl;
  const aktuell = useRef({ actions, ordner, chip, ansicht });
  aktuell.current = { actions, ordner, chip, ansicht };
  const [uebersetzung] = useState(
    () =>
      new RuhigeUebersetzung<boolean>(
        (text) => {
          uebersetzt.current = uebersetzt.current
            .catch(() => false)
            .then(() =>
              aktuell.current.actions.compileChip(
                // Im Schaltplan rechnet auch, was erst halb verdrahtet ist.
                aktuell.current.ansicht === "schaltplan"
                  ? rechenbar(text)
                  : text,
                aktuell.current.ordner,
                aktuell.current.chip,
              ),
            );
          return uebersetzt.current;
        },
        (stand) => setWartet(stand.art === "wartet"),
      ),
  );
  // Offene Pins sind im Text ein Fehler und im Schaltplan keiner.
  const { usingBuiltin } = state.controls;
  useEffect(() => {
    if (datei !== "da" || usingBuiltin) return;
    if (rechenbar(hdlText.current) !== hdlText.current) {
      uebersetzung.plane(hdlText.current, 0);
    }
  }, [uebersetzung, datei, ansicht, usingBuiltin]);
  // Eine andere Datei: Was für die alte wartet, gilt nicht mehr.
  useEffect(
    () => () => {
      uebersetzung.verwirf();
      setWartet(false);
    },
    [uebersetzung, pfad],
  );
  const test = useTestlauf({
    rechne: async (zwischen) => {
      // Ein Test braucht den Chip zum Text, der jetzt gilt.
      uebersetzung.spuele();
      if (!(await uebersetzt.current)) throw new Error(t`Syntax error`);
      const tst = await fs.readFile(`${ordner}/${testName}.tst`).catch(() => {
        throw new Error(t`This *chip* has no test.`);
      });
      const auswerten = ({ cmp, out, run, steps }: TestRun) => {
        // `CPU-external.tst` nennt keine Vergleichsdatei: Verglichen wird mit
        // der gleichnamigen. Wie im Original ändert so ein Lauf keinen Stand.
        const ergebnis = bewerte(cmp || vergleich, out);
        return (
          ergebnis && {
            ergebnis,
            run: cmp ? run : { own: false },
            spur: steps,
          }
        );
      };
      const ende = auswerten(
        await actions.runTest(tst, {
          breakpoints: haltepunkte,
          onChip: setTestChip,
          progress: (bisher) => {
            const stand = auswerten(bisher);
            if (stand) zwischen(stand);
          },
        }),
      );
      if (!ende) throw new Error(t`This *chip* has no test.`);
      return ende;
    },
    stoppe: actions.abortTest,
    melde: actions.reportTest,
    tempo,
  });
  const { lauf } = test;

  const zeigeTest = () => {
    if (fokus) return;
    setWahl("test");
    if (stufe !== "gross") stelle("mittel");
  };
  /**
   * Getestet wird, was in der Datei steht, und dort sind offene Pins ein
   * Fehler: Sie fallen weg. Einen Baustein ohne jeden Draht wirft niemand
   * ungefragt hinaus.
   */
  const machFertig = (): boolean => {
    const gelesen = liesHdl(state.files.hdl);
    if (!gelesen.ok) return true;
    const [lose] = unverdrahtet(gelesen.hdl);
    if (lose) {
      const { name } = lose;
      stelle("klein");
      schaltplanGriff.current?.melde(
        t`\`${name}\` has no wires yet. Connect it or delete it, then test.`,
      );
      signal({ type: "compileError" });
      return false;
    }
    const ohne = ohneOffene(gelesen.hdl, "weg");
    if (ohne !== state.files.hdl) griff.current?.ersetze(ohne);
    return true;
  };
  const teste = (schritt: boolean) => {
    if (fehler) {
      stelle("klein");
      signal({ type: "compileError" });
      return;
    }
    if (ansicht === "schaltplan" && !machFertig()) return;
    if (schritt) test.schritt();
    else void test.teste();
    zeigeTest();
  };

  // Bei großer Schrift passt das Ergebnis erst in das große Blatt.
  useEffect(() => {
    if (lauf.art !== "fertig") return;
    if (document.documentElement.dataset.schrift !== "ax") return;
    stelle("gross");
  }, [lauf.art]);

  const schreibe = (hdl: string) => {
    if (lauf.art !== "bereit") test.verwerfen();
    setMarkierteStelle(undefined);
    void actions.saveChip(hdl);
    // Wer tippt, bekommt Ruhe; was nicht aus der Tastatur kommt (Schaltplan,
    // Zurücksetzen), gilt sofort.
    uebersetzung.plane(hdl, tastatur ? RUHE_MS : 0);
  };

  // Der Stand beim Aufruf; der Store gibt ihn sofort heraus.
  const teststaende = () => {
    let dateien: ProgressData["files"] = {};
    progressStore(fs)
      .data.subscribe(({ files }) => {
        dateien = files;
      })
      .unsubscribe();
    return dateien;
  };

  const zumFehler = () => {
    setAnsicht("text");
    requestAnimationFrame(() => griff.current?.zumFehler());
  };

  const markiere = (span: Span | undefined) => {
    setAnsicht("text");
    stelle("klein");
    // Erst leeren, damit auch dieselbe Stelle wieder ins Bild rückt.
    setMarkierteStelle(undefined);
    requestAnimationFrame(() => setMarkierteStelle(span));
  };
  const zeigeImText = (nummer: number) =>
    markiere(stelleImText(state.files.hdl, nummer));
  // Ein eingebauter Chip verrät sein Inneres nicht.
  const bauteile =
    gebaut && !state.controls.usingBuiltin ? bauteileVon(gebaut) : [];

  const eingangsNamen = state.sim.inPins.map(({ pin }) => pin.name);
  const tabelle = ergebnisVon(lauf) ?? vorgabe;
  const tabellenEingaenge = vorlageEingaenge ?? eingangsNamen;

  const stelleZeile = (zeile: number) => {
    if (!tabelle) return;
    setFestAus(zeile);
    eingaenge.stelleZeile(zeilenEingaenge(tabelle, tabellenEingaenge, zeile));
  };
  const ausZeile =
    festAus !== undefined && tabelle
      ? zeilenEingaenge(tabelle, tabellenEingaenge, festAus)
      : undefined;
  const nochAusZeile =
    ausZeile &&
    tabellenEingaenge.every(
      (name) => (eingaenge.fest[name] ?? 0) === (ausZeile[name] ?? 0),
    );

  const teile = async () => {
    try {
      await share({
        name: `${chip}.hdl`,
        data: new Blob([state.files.hdl], { type: "text/plain" }),
      });
    } catch (e) {
      // Abgebrochen.
      console.info("Teilen nicht abgeschlossen", e);
    }
  };

  const loescheChip = async () => {
    await fs.rm(pfad).catch(() => undefined);
    // Sonst erbt ein neuer Chip gleichen Namens Lage, Format und Eingänge.
    await fs.rm(layoutPfad(kapitel, chip)).catch(() => undefined);
    onZurueck();
  };

  const schreibeSkripte = async ({ zuteilungen, tests: neue }: Skripte) => {
    setSkriptFrage(undefined);
    await schreibeEin(fs, zuteilungen);
    test.verwerfen();
    if (neue.length > 0) {
      setGeladeneTests([...new Set([...geladeneTests, ...neue])]);
      setTestWahl(neue[0]);
    }
    setSkriptStand((n) => n + 1);
  };
  const ladeSkript = async () => {
    // Muss das erste await bleiben, sonst zählt es nicht zum Tippen.
    const gewaehlt = await pickFiles(SKRIPT_AKZEPTIERT);
    if (gewaehlt.length === 0) return;
    const skripte = await planeSkripte(fs, ordner, gewaehlt);
    if (skripte.zuteilungen.length === 0) return;
    if (skripte.zuteilungen.some((z) => z.ersetzt)) setSkriptFrage(skripte);
    else await schreibeSkripte(skripte);
  };

  const zuruecksetzen = async () => {
    if (!text) return;
    if (state.controls.usingBuiltin) await actions.toggleBuiltin();
    eingaenge.alleAufNull();
    schreibe(text);
  };

  // Dazu getaktete Bauteile, die der Lernende selbst eingesetzt hat.
  const getaktet =
    vorlageGetaktet ||
    [...state.sim.chip[0].parts].some((teil) => teil.clocked);
  // Was ein laufender Test sagt, etwa welche Taste er erwartet.
  const laufBefund = befundVon(lauf, fehler, chip, getaktet ? uhr : undefined);
  const laufHinweis = laufBefund.art === "laeuft" ? laufBefund.text : undefined;
  const taktTaste = {
    zeit: uhr,
    // Solange das Skript rechnet, gehört ihm die Uhr.
    deaktiviert: lauf.art === "laeuft" && lauf.rechnet,
    onTakt: () => actions.clock(),
  };
  // Der Kern setzt beim Zurücksetzen auch die Eingänge auf 0.
  const taktZurueck = () => {
    actions.reset();
    actions.setInputs(werte.current());
  };
  const innere = state.sim.internalPins
    .filter(({ pin }) => pin.name !== "true" && pin.name !== "false")
    .map(anschluss);
  const eingangsPins = state.sim.inPins.map(anschluss);
  const ausgangsPins = state.sim.outPins.map(anschluss);

  if (datei === "fehlt") {
    return (
      <Bildschirm
        schluessel={`werkbank/${chip}`}
        kopf={<Navigationsleiste titel={chip} onZurueck={onZurueck} />}
      >
        <Leerzustand
          symbol={<Symbol name="chip" />}
          satz={markiert(t`There is no file for this *chip*.`)}
        />
      </Bildschirm>
    );
  }

  const inhalt = {
    auftrag: (
      <Auftrag
        chip={chip}
        kapitel={nummer}
        onZeile={ansicht === "schaltplan" ? stelleZeile : undefined}
      />
    ),
    test: (
      <Testansicht
        tests={tests}
        test={testName}
        onTest={(neu) => {
          test.verwerfen();
          setTestWahl(neu);
        }}
        teil={testteil}
        onTeil={setTestteil}
        skript={skript}
        vergleich={vergleich}
        tabelle={tabelle}
        eingaenge={tabellenEingaenge}
        format={eingaenge.format}
        breiten={breiten}
        lauf={lauf}
        onZeile={stelleZeile}
        onSpiele={() => (lauf.art === "laeuft" ? test.spiele() : teste(false))}
        onSchritt={() => teste(true)}
        onVonVorn={test.verwerfen}
        tempo={tempo}
        onTempo={setTempo}
        onHaltepunkte={() => setHalteOffen(true)}
        festAus={nochAusZeile ? festAus : undefined}
        onGrafik={() => {
          setAnsicht("schaltplan");
          stelle("klein");
        }}
      />
    ),
    pins: (
      <Pins
        eingaenge={eingangsPins}
        ausgaenge={ausgangsPins}
        innere={innere}
        fest={eingaenge.fest}
        veraltet={fehler !== undefined}
        format={eingaenge.format}
        onFormat={eingaenge.waehleFormat}
        onSetze={eingaenge.setze}
        onKippe={eingaenge.kippe}
        onKippeBit={eingaenge.kippeBit}
        onAlleAufNull={eingaenge.alleAufNull}
        takt={
          getaktet ? (
            <Takt {...taktTaste} onZuruecksetzen={taktZurueck} />
          ) : undefined
        }
      >
        {bauteile.length > 0 && (
          <Bauteile
            bauteile={bauteile}
            format={eingaenge.format}
            // Bei einem Fehler im Text stimmen die Stellen nicht mehr.
            onImText={fehler ? undefined : zeigeImText}
            onImSchaltplan={() => {
              setAnsicht("schaltplan");
              stelle("klein");
            }}
          />
        )}
      </Pins>
    ),
    geraete: (
      <Geraete
        geraete={geraete}
        format={eingaenge.format}
        onFormat={eingaenge.waehleFormat}
        kopie={testChip}
        hinweis={laufHinweis}
        onAenderung={actions.eval}
      />
    ),
  } satisfies Record<Reiter, unknown>;

  return (
    <>
      <WerkbankAnsicht
        chip={chip}
        kapitel={Number.isNaN(nummer) ? undefined : nummer}
        onZurueck={onZurueck}
        onTitel={() => {
          setWahl("auftrag");
          stelle("mittel");
        }}
        onMenue={() => setMenue("menue")}
        ansicht={ansicht}
        onAnsicht={setAnsicht}
        editor={
          datei === "da" && (
            <Editor
              value={state.files.hdl}
              path={pfad}
              language="hdl"
              error={fehler}
              highlight={markierteStelle}
              disabled={state.controls.usingBuiltin}
              onChange={schreibe}
              griff={griff}
              werkbank={{
                onTesten: () => teste(false),
                onBearbeiten: setTastatur,
                teststaende,
              }}
            />
          )
        }
        schaltplan={
          datei === "da" && (
            <Schaltplan
              key={pfad}
              griff={schaltplanGriff}
              chip={chip}
              kapitel={kapitel}
              ordner={ordner}
              fs={fs}
              text={state.files.hdl}
              gueltig={
                lesbar.current?.pfad === pfad ? lesbar.current.text : undefined
              }
              // Nach einem Fehler gehören die Werte zu einem älteren Text.
              signale={
                fehler
                  ? undefined
                  : new Map(
                      [...eingangsPins, ...ausgangsPins, ...innere].map((p) => [
                        p.name,
                        p,
                      ]),
                    )
              }
              eingebaut={state.controls.usingBuiltin}
              eingaenge={eingaenge}
              editor={griff}
              onZumFehler={zumFehler}
              onImText={markiere}
              teststaende={teststaende}
              takt={getaktet ? <TaktTaste {...taktTaste} /> : undefined}
            />
          )
        }
        tastatur={tastatur}
        fokus={fokus}
        onFokus={setFokus}
        onBlattImFokus={() => stelle("klein")}
        blattId={blattId}
        befund={laufBefund}
        takt={getaktet ? <TaktTaste {...taktTaste} /> : undefined}
        onTesten={() => teste(false)}
        onAbbrechen={test.abbrechen}
        onZumFehler={zumFehler}
        reiter={reiter}
        wahl={aktiverReiter}
        onWahl={(neu) => {
          setWahl(neu);
          if (stufe === "klein") stelle("mittel");
        }}
        inhalt={inhalt[aktiverReiter]}
      />
      <Haltepunkte
        offen={halteOffen}
        onSchliessen={() => setHalteOffen(false)}
        liste={haltepunkte}
        variablen={variablenVon(
          chip,
          [...eingangsPins, ...ausgangsPins, ...innere],
          (speicher) => gebaut?.get(speicher, 0) !== undefined,
        )}
        format={eingaenge.format}
        onAendern={setHaltepunkte}
      />
      <WerkbankMenue
        chip={chip}
        offen={menue}
        skript={skript}
        vergleich={vergleich}
        eingebaut={state.controls.usingBuiltin}
        hatEingebaut={REGISTRY.has(chip)}
        onWechsel={setMenue}
        onBauteile={() =>
          ansicht === "schaltplan"
            ? schaltplanGriff.current?.oeffneBauteile()
            : griff.current?.oeffneBauteile()
        }
        onAlsListe={
          ansicht === "schaltplan"
            ? () => schaltplanGriff.current?.oeffneListe()
            : undefined
        }
        onSuchen={() => {
          setAnsicht("text");
          griff.current?.oeffneSuche();
        }}
        onEingebaut={() => {
          // Ein Ergebnis gilt nur für den Chip, der es gerechnet hat.
          test.verwerfen();
          // Der Test wartet auf den Chip, der jetzt gezeigt wird.
          uebersetzung.spuele();
          uebersetzt.current = uebersetzt.current
            .catch(() => false)
            .then(() => actions.toggleBuiltin());
        }}
        onZuruecksetzen={() => void zuruecksetzen()}
        onTeilen={() => void teile()}
        onAndererTest={() => void ladeSkript().catch(console.error)}
        onLoeschen={kapitel === EIGENE ? () => void loescheChip() : undefined}
      />
      <Ersetzen
        zuteilungen={skriptFrage?.zuteilungen}
        onUeberschreiben={() => skriptFrage && schreibeSkripte(skriptFrage)}
        onSchliessen={() => setSkriptFrage(undefined)}
      />
    </>
  );
}

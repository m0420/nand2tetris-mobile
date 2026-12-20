// Die Werkbank eines HDL-Chips: schreiben, testen, Pins ausprobieren
// (docs/design/kapitel-1.md 2 und 3).

import { useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { useChipPageStore } from "@nand2tetris/components/stores/chip.store.js";
import {
  type ProgressData,
  progressStore,
} from "@nand2tetris/components/stores/progress.store.js";
import {
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { share } from "../../platform";
import { Editor, type EditorGriff } from "../../shell/editor";
import { signal } from "../../shell/feedback";
import { ebenen } from "../ebenen/speicher";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { Bildschirm } from "../ui/bildschirm";
import { Leerzustand } from "../ui/leerzustand";
import { markiert } from "../ui/markiert";
import { Navigationsleiste } from "../ui/navigationsleiste";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { useBildschirmZustand } from "../zustand/bildschirm_zustand";
import { type Ansicht, WerkbankAnsicht } from "./ansicht";
import { Auftrag, anschluesse, vorlage } from "./auftrag";
import { befundVon } from "./befund";
import type { Reiter } from "./blatt";
import { stelle as fehlerStelle } from "./fehlertexte";
import { type Auswahl, WerkbankMenue } from "./menue";
import { type Anschluss, Pins } from "./pins";
import {
  ergebnisVon,
  gezeigt,
  Testansicht,
  zeilenEingaenge,
} from "./testansicht";
import { bewerte } from "./testlauf";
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
  const reiter: readonly Reiter[] = manifest?.blattReiter[chip] ?? [
    "auftrag",
    "test",
    "pins",
  ];

  const [datei, setDatei] = useState<"laedt" | "da" | "fehlt">("laedt");
  const [skript, setSkript] = useState("");
  const [vergleich, setVergleich] = useState("");
  // Übersetzen läuft nacheinander; der Wert sagt, ob es gelang.
  const uebersetzt = useRef(Promise.resolve(true));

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

  const eingaenge = useEingaenge(fs, kapitel, chip);
  const griff = useRef<EditorGriff>(null);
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
      fs.readFile(`${ordner}/${chip}.${endung}`).catch(() => "");
    void Promise.all([lies("tst"), lies("cmp")]).then(([tst, cmp]) => {
      if (!gilt) return;
      setSkript(tst);
      setVergleich(cmp);
    });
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
  }, [actions, fs, ordner, pfad, chip]);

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
    () => roh && { ...roh, span: fehlerStelle(roh, state.files.hdl) },
    [roh, state.files.hdl],
  );
  const test = useTestlauf({
    rechne: async () => {
      if (!(await uebersetzt.current)) throw new Error(t`Syntax error`);
      const tst = await fs.readFile(`${ordner}/${chip}.tst`);
      const { cmp, out, run } = await actions.runTest(tst);
      actions.setInputs(werte.current());
      const ergebnis = bewerte(cmp, out);
      if (!ergebnis) throw new Error(t`This *chip* has no test.`);
      return { ergebnis, run };
    },
    melde: actions.reportTest,
  });
  const { lauf } = test;

  const zeigeTest = () => {
    if (fokus) return;
    setWahl("test");
    if (stufe !== "gross") stelle("mittel");
  };
  const teste = (schritt: boolean) => {
    if (fehler) {
      stelle("klein");
      signal({ type: "compileError" });
      return;
    }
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
    void actions.saveChip(hdl);
    uebersetzt.current = uebersetzt.current
      .catch(() => false)
      .then(() => actions.compileChip(hdl, ordner, chip));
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

  const text = vorlage(chip);
  const eingangsNamen = state.sim.inPins.map(({ pin }) => pin.name);
  const tabelle = ergebnisVon(lauf) ?? bewerte(vergleich, vergleich);
  // Die Spalten der Tabelle kommen aus der Vorlage, nicht aus dem Text: Der
  // kann gerade kaputt sein.
  const tabellenEingaenge =
    (text && anschluesse(text)?.[0])
      ?.replace(/^IN |\[\d+\]/g, "")
      .split(", ") ?? eingangsNamen;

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

  const zuruecksetzen = async () => {
    if (!text) return;
    if (state.controls.usingBuiltin) await actions.toggleBuiltin();
    eingaenge.loeseAlle();
    schreibe(text);
  };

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
        tabelle={tabelle}
        eingaenge={tabellenEingaenge}
        lauf={lauf}
        onZeile={stelleZeile}
        onAlle={() => teste(false)}
        onSchritt={() => teste(true)}
        onVonVorn={test.verwerfen}
        festAus={nochAusZeile ? festAus : undefined}
        onGrafik={() => {
          setAnsicht("schaltplan");
          stelle("klein");
        }}
      />
    ),
    pins: (
      <Pins
        eingaenge={state.sim.inPins.map(anschluss)}
        ausgaenge={state.sim.outPins.map(anschluss)}
        innere={state.sim.internalPins
          .filter(({ pin }) => pin.name !== "true" && pin.name !== "false")
          .map(anschluss)}
        fest={eingaenge.fest}
        veraltet={fehler !== undefined}
        onDruecke={eingaenge.druecke}
        onLasseLos={eingaenge.lasseLos}
        onAbbruch={eingaenge.brichAb}
        onKippe={eingaenge.kippe}
        onKippeBit={eingaenge.kippeBit}
        onLoesen={eingaenge.loeseAlle}
      />
    ),
    // Der Reiter Geräte hat noch keinen Inhalt; er kommt mit H5.
    geraete: null,
  } satisfies Record<Reiter, unknown>;

  return (
    <>
      <WerkbankAnsicht
        chip={chip}
        kapitel={nummer}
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
        tastatur={tastatur}
        fokus={fokus}
        onFokus={setFokus}
        onBlattImFokus={() => stelle("klein")}
        blattId={blattId}
        befund={befundVon(lauf, fehler, chip)}
        onTesten={() => teste(false)}
        onAbbrechen={test.abbrechen}
        onZumFehler={zumFehler}
        reiter={reiter}
        wahl={wahl}
        onWahl={(neu) => {
          setWahl(neu);
          if (stufe === "klein") stelle("mittel");
        }}
        inhalt={inhalt[wahl]}
      />
      <WerkbankMenue
        chip={chip}
        offen={menue}
        skript={skript}
        vergleich={vergleich}
        eingebaut={state.controls.usingBuiltin}
        onWechsel={setMenue}
        onBauteile={() => griff.current?.oeffneBauteile()}
        onSuchen={() => {
          setAnsicht("text");
          griff.current?.oeffneSuche();
        }}
        onEingebaut={() => {
          // Ein Ergebnis gilt nur für den Chip, der es gerechnet hat.
          test.verwerfen();
          // Der Test wartet auf den Chip, der jetzt gezeigt wird.
          uebersetzt.current = actions.toggleBuiltin();
        }}
        onZuruecksetzen={() => void zuruecksetzen()}
        onTeilen={() => void teile()}
      />
    </>
  );
}

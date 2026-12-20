// Das Blatt „Alle Chips testen“: die Läufe nacheinander, danach eine Übersicht
// (Chip, ✓ oder erste abweichende Zeile) wie `grade` der CLI.
import { useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  testsOf,
  useChipPageStore,
} from "@nand2tetris/components/stores/chip.store.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import { useContext, useEffect, useRef, useState } from "react";
import { Blatt } from "../ebenen/blatt";
import { Liste, Zeile as ListenZeile } from "../ui/liste";
import { markiert } from "../ui/markiert";
import { Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import { bewerte } from "../werkbank/testlauf";
import { type Auftrag, testeAlle, type Zeile } from "./alle_testen_lauf";

export interface AlleTestenAnsichtProps {
  zeilen: readonly Zeile[];
  /** So viele Chips hat das Kapitel. */
  gesamt: number;
  fertig: boolean;
}

export function AlleTestenAnsicht({
  zeilen,
  gesamt,
  fertig,
}: AlleTestenAnsichtProps) {
  const { t } = useLingui();
  const bestanden = zeilen.filter((z) => z.art === "gruen").length;
  const getestet = zeilen.length;
  return (
    <Stapel abstand="3">
      <Text als="p" art="footnote" farbe="ink-2">
        <span role="status">
          {fertig
            ? markiert(t`${bestanden} of ${gesamt} *chips* pass.`)
            : t`Testing … ${getestet} of ${gesamt}`}
        </span>
      </Text>
      <Liste>
        {zeilen.map((zeile) => (
          <ListenZeile
            key={zeile.chip}
            titel={zeile.chip}
            ende={
              zeile.art === "gruen" ? (
                <Symbol name="check" label={t`Passed`} />
              ) : zeile.art === "rot" ? (
                <Text>{t`Row ${zeile.zeile} differs`}</Text>
              ) : zeile.art === "fehler" ? (
                <Text>{zeile.text}</Text>
              ) : (
                <Text>{t`No test`}</Text>
              )
            }
          />
        ))}
      </Liste>
    </Stapel>
  );
}

/** Läuft, solange es eingehängt ist; Schließen bricht den Lauf ab. */
function Lauf({
  projekt,
  chips,
}: {
  projekt: string;
  chips: readonly string[];
}) {
  const { t } = useLingui();
  const { fs } = useContext(BaseContext);
  const { actions } = useChipPageStore();
  const kern = useRef(actions);
  kern.current = actions;
  const syntaxfehler = t`Syntax error`;
  const [zeilen, setZeilen] = useState<Zeile[]>([]);
  const [fertig, setFertig] = useState(false);

  // Die Liste wird bei jedem Rendern neu gebildet; nur ihr Inhalt zählt.
  const namen = chips.join("\n");
  useEffect(() => {
    const abbruch = new AbortController();
    const ordner = `/projects/${projekt}`;
    const rechne: Auftrag["rechne"] = async (chip) => {
      const a = kern.current;
      await a.loadChip(`${ordner}/${chip}.hdl`, false);
      // `loadChip` meldet einen Fehler im Text nur über den Store.
      const hdl = await fs.readFile(`${ordner}/${chip}.hdl`);
      if (!(await a.compileChip(hdl, ordner, chip))) {
        throw new Error(syntaxfehler);
      }
      const test = testsOf(chip)[0];
      const tst = await fs.readFile(`${ordner}/${test}.tst`).catch(() => "");
      if (tst === "") return undefined;
      const vergleich = await fs
        .readFile(`${ordner}/${test}.cmp`)
        .catch(() => "");
      // Wie im einzelnen Testlauf: Ohne eigene Vergleichsdatei zählt er nicht.
      const gerechnet = await a.runTest(tst);
      const ergebnis = bewerte(gerechnet.cmp || vergleich, gerechnet.out);
      return (
        ergebnis && {
          bestanden: ergebnis.bestanden,
          abweichend: ergebnis.abweichend,
          run: gerechnet.cmp ? gerechnet.run : { own: false },
        }
      );
    };
    void testeAlle({
      chips: namen.split("\n"),
      rechne,
      melde: (chip, passed, run) =>
        progressStore(fs).testRun({
          project: projekt,
          file: chip,
          passed,
          run,
        }),
      onZeile: (zeile) => setZeilen((bisher) => [...bisher, zeile]),
      signal: abbruch.signal,
    }).then(() => {
      if (!abbruch.signal.aborted) setFertig(true);
    });
    return () => {
      abbruch.abort();
      kern.current.abortTest();
    };
  }, [fs, projekt, namen, syntaxfehler]);

  return (
    <AlleTestenAnsicht zeilen={zeilen} gesamt={chips.length} fertig={fertig} />
  );
}

export function AlleTestenBlatt({
  projekt,
  chips,
  offen,
  onSchliessen,
}: {
  /** Zweistellige Kapitelnummer. */
  projekt: string;
  chips: readonly string[];
  offen: boolean;
  onSchliessen: () => void;
}) {
  const { t } = useLingui();
  return (
    <Blatt
      id={`platine/${projekt}/alle-testen`}
      offen={offen}
      titel={t`Test all chips`}
      onSchliessen={onSchliessen}
    >
      {offen && <Lauf projekt={projekt} chips={chips} />}
    </Blatt>
  );
}

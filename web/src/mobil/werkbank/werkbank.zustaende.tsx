// Katalog-Zustände der Werkbank (docs/architektur/welle-0.md 3, K3): ohne
// Stores und Dateisystem, der Editor ist ein Stück Text.
import { CHIPS } from "@nand2tetris/projects/project_01/index.js";
import type { ReactNode } from "react";
import type { Stufe } from "../ebenen/blatt_stufen";
import { Code } from "../ui/code";
import { WerkbankAnsicht } from "./ansicht";
import { Auftrag } from "./auftrag";
import { befundVon } from "./befund";
import type { Reiter } from "./blatt";
import { Pins } from "./pins";
import { HALB, PROBE, SchaltplanProbe } from "./schaltplan/probe";
import { Takt, TaktTaste } from "./takt";
import { Testansicht, type TestansichtProps } from "./testansicht";
import { bewerte, type Testlauf } from "./testlauf";

const tu = () => undefined;

const vergleich: string = CHIPS["Xor.cmp"];
const ergebnis = (ausgabe: string) => {
  const gelesen = bewerte(vergleich, ausgabe);
  if (!gelesen) throw new Error("Xor.cmp ist nicht lesbar");
  return gelesen;
};
const gruen = ergebnis(vergleich);
// Die erste Zeile soll 0 sein und ist hier 1.
const rot = ergebnis(vergleich.replace("| 0 | 0 | 0 |", "| 0 | 0 | 1 |"));

// Je Zeile ein Eintrag; Zeile 1 des Skripts bis zur ersten Ausgabe.
const spur = gruen.soll.map((_, i) => ({
  line: 8 + i,
  rows: i + 1,
  echo: "",
  count: 6 * (i + 1),
}));

const fertig = (stand: typeof gruen): Testlauf => ({
  art: "fertig",
  generation: 1,
  spur,
  ergebnis: stand,
});

const laeuft: Testlauf = {
  art: "laeuft",
  generation: 1,
  stand: 2,
  pause: false,
  rechnet: false,
  spur,
  ergebnis: gruen,
};

const angehalten: Testlauf = {
  ...laeuft,
  pause: true,
  spur: spur.map((s, i) =>
    i === 1 ? { ...s, halt: { variable: "b", value: 1 } } : s,
  ),
};

// Ein langer Lauf, bei dem sich das Tempo wählen lässt.
const lang = {
  spalten: ["time", "out"],
  soll: Array.from({ length: 70 }, (_, i) => [String(i), "0"]),
};

const fehler = {
  message: 'Line 15: expected ";"',
  span: { start: 0, end: 1, line: 14 },
};

function Zustand({
  lauf = { art: "bereit" },
  kaputt = false,
  wahl = "auftrag",
  stufe = "klein",
  test,
  zeit,
  schaltplan,
}: {
  /** Zeigt statt des Textes den Schaltplan. */
  schaltplan?: ReactNode;
  lauf?: Testlauf;
  kaputt?: boolean;
  wahl?: Reiter;
  stufe?: Stufe;
  /** Abweichungen der Testansicht. */
  test?: Partial<TestansichtProps>;
  /** Die Uhr eines getakteten Chips. */
  zeit?: string;
}) {
  const inhalt = {
    auftrag: <Auftrag chip="Xor" kapitel={1} />,
    test: (
      <Testansicht
        tests={["Xor"]}
        test="Xor"
        onTest={tu}
        teil="tabelle"
        onTeil={tu}
        skript={CHIPS["Xor.tst"]}
        vergleich={vergleich}
        tabelle={gruen}
        eingaenge={["a", "b"]}
        format="dez"
        breiten={{}}
        lauf={lauf}
        onZeile={tu}
        onSpiele={tu}
        onSchritt={tu}
        onVonVorn={tu}
        tempo={4}
        onTempo={tu}
        onHaltepunkte={tu}
        onGrafik={tu}
        {...test}
      />
    ),
    pins: (
      <>
        <Pins
          takt={
            zeit === undefined ? undefined : (
              <Takt zeit={zeit} onTakt={tu} onZuruecksetzen={tu} />
            )
          }
          eingaenge={[
            { name: "a", breite: 1, wert: 1 },
            { name: "b", breite: 1, wert: 0 },
          ]}
          ausgaenge={[{ name: "out", breite: 1, wert: 1 }]}
          innere={[{ name: "w1", breite: 1, wert: 0 }]}
          fest={{ a: 1 }}
          format="dez"
          onFormat={tu}
          onSetze={tu}
          onKippe={tu}
          onKippeBit={tu}
          onAlleAufNull={tu}
        />
      </>
    ),
    geraete: null,
  };
  return (
    <WerkbankAnsicht
      chip="Xor"
      kapitel={1}
      onZurueck={tu}
      onTitel={tu}
      onMenue={tu}
      ansicht={schaltplan ? "schaltplan" : "text"}
      schaltplan={schaltplan}
      onAnsicht={tu}
      editor={<Code>{CHIPS["Xor.hdl"]}</Code>}
      tastatur={false}
      fokus={false}
      onFokus={tu}
      onBlattImFokus={tu}
      blattId={`katalog-werkbank-${wahl}-${lauf.art}-${kaputt}`}
      befund={befundVon(lauf, kaputt ? fehler : undefined, "Xor", zeit)}
      takt={
        zeit === undefined ? undefined : <TaktTaste zeit={zeit} onTakt={tu} />
      }
      onTesten={tu}
      onAbbrechen={tu}
      onZumFehler={tu}
      reiter={["auftrag", "test", "pins"]}
      wahl={wahl}
      onWahl={tu}
      inhalt={inhalt[wahl]}
      stufe={stufe}
    />
  );
}

export const zustaende = [
  { id: "leer", darstellung: <Zustand /> },
  { id: "syntaxfehler", darstellung: <Zustand kaputt /> },
  {
    id: "schaltplan",
    darstellung: <Zustand schaltplan={<SchaltplanProbe text={PROBE} />} />,
  },
  {
    id: "schaltplan-halb",
    darstellung: <Zustand schaltplan={<SchaltplanProbe text={HALB} />} />,
  },
  {
    id: "schaltplan-getaktet",
    darstellung: (
      <Zustand
        schaltplan={
          <SchaltplanProbe
            text={PROBE}
            takt={<TaktTaste zeit="3+" onTakt={tu} />}
          />
        }
      />
    ),
  },
  {
    id: "schaltplan-leer",
    darstellung: (
      <Zustand schaltplan={<SchaltplanProbe text={CHIPS["Xor.hdl"]} />} />
    ),
  },
  {
    id: "schaltplan-fehler",
    darstellung: (
      <Zustand
        schaltplan={
          <SchaltplanProbe
            text={PROBE.replace("Or(", "Or((")}
            gueltig={PROBE}
          />
        }
      />
    ),
  },
  {
    id: "laeuft",
    darstellung: <Zustand wahl="test" stufe="mittel" lauf={laeuft} />,
  },
  {
    id: "haltepunkt",
    darstellung: <Zustand wahl="test" stufe="mittel" lauf={angehalten} />,
  },
  {
    id: "rot",
    darstellung: <Zustand wahl="test" stufe="mittel" lauf={fertig(rot)} />,
  },
  {
    id: "gruen",
    darstellung: <Zustand wahl="test" stufe="mittel" lauf={fertig(gruen)} />,
  },
  { id: "auftrag", darstellung: <Zustand stufe="mittel" /> },
  { id: "pins", darstellung: <Zustand wahl="pins" stufe="mittel" /> },
  { id: "takt", darstellung: <Zustand wahl="pins" stufe="mittel" zeit="3+" /> },
  {
    id: "skript",
    darstellung: (
      <Zustand
        wahl="test"
        stufe="mittel"
        lauf={laeuft}
        test={{ teil: "skript" }}
      />
    ),
  },
  {
    id: "vergleich",
    darstellung: (
      <Zustand
        wahl="test"
        stufe="mittel"
        lauf={fertig(rot)}
        test={{ teil: "vergleich" }}
      />
    ),
  },
  {
    id: "ausgabe",
    darstellung: (
      <Zustand
        wahl="test"
        stufe="mittel"
        lauf={fertig(rot)}
        test={{ teil: "ausgabe" }}
      />
    ),
  },
  {
    id: "testwahl-und-tempo",
    darstellung: (
      <Zustand
        wahl="test"
        stufe="mittel"
        test={{
          tests: ["CPU", "CPU-external"],
          test: "CPU",
          tabelle: lang,
          eingaenge: [],
        }}
      />
    ),
  },
];

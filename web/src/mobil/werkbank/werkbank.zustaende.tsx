// Katalog-Zustände der Werkbank (docs/architektur/welle-0.md 3, K3): ohne
// Stores und Dateisystem, der Editor ist ein Stück Text.
import { CHIPS } from "@nand2tetris/projects/project_01/index.js";
import type { Stufe } from "../ebenen/blatt_stufen";
import { Code } from "../ui/code";
import { WerkbankAnsicht } from "./ansicht";
import { Auftrag } from "./auftrag";
import { befundVon } from "./befund";
import type { Reiter } from "./blatt";
import { Pins } from "./pins";
import { Testansicht } from "./testansicht";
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

const fertig = (stand: typeof gruen): Testlauf => ({
  art: "fertig",
  generation: 1,
  ergebnis: stand,
});

const fehler = {
  message: 'Line 15: expected ";"',
  span: { start: 0, end: 1, line: 14 },
};

function Zustand({
  lauf = { art: "bereit" },
  kaputt = false,
  wahl = "auftrag",
  stufe = "klein",
}: {
  lauf?: Testlauf;
  kaputt?: boolean;
  wahl?: Reiter;
  stufe?: Stufe;
}) {
  const inhalt = {
    auftrag: <Auftrag chip="Xor" kapitel={1} />,
    test: (
      <Testansicht
        tabelle={gruen}
        eingaenge={["a", "b"]}
        lauf={lauf}
        onZeile={tu}
        onAlle={tu}
        onSchritt={tu}
        onVonVorn={tu}
        onGrafik={tu}
      />
    ),
    pins: (
      <Pins
        eingaenge={[
          { name: "a", breite: 1, wert: 1 },
          { name: "b", breite: 1, wert: 0 },
        ]}
        ausgaenge={[{ name: "out", breite: 1, wert: 1 }]}
        innere={[{ name: "w1", breite: 1, wert: 0 }]}
        fest={{ a: 1 }}
        onDruecke={tu}
        onLasseLos={tu}
        onAbbruch={tu}
        onKippe={tu}
        onKippeBit={tu}
        onLoesen={tu}
      />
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
      ansicht="text"
      onAnsicht={tu}
      editor={<Code>{CHIPS["Xor.hdl"]}</Code>}
      tastatur={false}
      fokus={false}
      onFokus={tu}
      onBlattImFokus={tu}
      blattId={`katalog-werkbank-${wahl}-${lauf.art}-${kaputt}`}
      befund={befundVon(lauf, kaputt ? fehler : undefined, "Xor")}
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
    id: "laeuft",
    darstellung: (
      <Zustand
        wahl="test"
        stufe="mittel"
        lauf={{
          art: "laeuft",
          generation: 1,
          zeile: 2,
          schritt: false,
          ergebnis: gruen,
        }}
      />
    ),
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
];

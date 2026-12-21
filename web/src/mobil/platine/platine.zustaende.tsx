import { emptyProgress } from "@nand2tetris/components/stores/progress.store.js";
import { AusprobierAnsicht } from "./ausprobieren";
import { HEUTE, KOMPLETT, PAUSIERT, UNTERWEGS } from "./beispiel";
import { PlatineAnsicht, type PlatineAnsichtProps } from "./platine";
import { Vorschau } from "./vorschau";

const nichts = () => undefined;

const platine = (props: Partial<PlatineAnsichtProps>) => (
  <PlatineAnsicht
    kapitel="01"
    fortschritt={UNTERWEGS}
    heute={HEUTE}
    begruesst
    onBegruesst={nichts}
    onChip={nichts}
    onVorschau={nichts}
    onGrundstein={nichts}
    onNaechstes={nichts}
    onWerkzeug={nichts}
    onZurueck={nichts}
    onMenue={nichts}
    {...props}
  />
);

export const zustaende = [
  {
    id: "erster-start",
    darstellung: platine({
      fortschritt: emptyProgress(),
      begruesst: false,
    }),
  },
  { id: "unterwegs", darstellung: platine({}) },
  { id: "willkommen", darstellung: platine({ fortschritt: PAUSIERT }) },
  { id: "komplett", darstellung: platine({ fortschritt: KOMPLETT }) },
  {
    id: "noch-leer",
    darstellung: platine({ kapitel: "08", onMenue: undefined }),
  },
  {
    id: "vorschau",
    darstellung: (
      <Vorschau
        auftrag="out ist 1, wenn in 0 ist."
        zustand="gruen"
        laeufe={3}
        erstesGruen="2026-03-18"
        onOeffnen={nichts}
      />
    ),
  },
  {
    id: "ausprobieren",
    darstellung: (
      <AusprobierAnsicht
        name="Nand"
        eingaenge={[
          { name: "a", breite: 1, wert: 1 },
          { name: "b", breite: 1, wert: 0 },
        ]}
        ausgaenge={[{ name: "out", breite: 1, wert: 1 }]}
        tabelle={[
          [0, 0, 1],
          [0, 1, 1],
          [1, 0, 1],
          [1, 1, 0],
        ]}
        onKippe={nichts}
        onZeile={nichts}
      />
    ),
  },
  {
    id: "ausprobieren-getaktet",
    darstellung: (
      <AusprobierAnsicht
        name="DFF"
        eingaenge={[{ name: "in", breite: 1, wert: 1 }]}
        ausgaenge={[{ name: "out", breite: 1, wert: 0 }]}
        onKippe={nichts}
        onZeile={nichts}
        onTakt={nichts}
      />
    ),
  },
];

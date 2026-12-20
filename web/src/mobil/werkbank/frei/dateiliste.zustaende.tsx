import { emptyProgress } from "@nand2tetris/components/stores/progress.store.js";
import { UNTERWEGS } from "../../platine/beispiel";
import { DateilisteAnsicht, type DateilisteAnsichtProps } from "./dateiliste";

const nichts = () => undefined;

const ansicht = (props: Partial<DateilisteAnsichtProps>) => (
  <DateilisteAnsicht
    inhalt={[
      { ordner: "01", chips: ["And", "Not", "Or"] },
      { ordner: "02", chips: ["HalfAdder"] },
      { ordner: "03", chips: [] },
      { ordner: "05", chips: [] },
      { ordner: "eigene", chips: ["Mehrheit"] },
    ]}
    fortschritt={UNTERWEGS}
    onZurueck={nichts}
    onOeffnen={nichts}
    onNeu={nichts}
    onImport={nichts}
    {...props}
  />
);

export const zustaende = [
  { id: "mit-fortschritt", darstellung: ansicht({}) },
  {
    id: "leer",
    darstellung: ansicht({
      fortschritt: emptyProgress(),
      inhalt: [
        { ordner: "01", chips: ["Not"] },
        { ordner: "eigene", chips: [] },
      ],
    }),
  },
  {
    id: "importiert",
    darstellung: ansicht({ meldung: "Imported files: 2" }),
  },
];

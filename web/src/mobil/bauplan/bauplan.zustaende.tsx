import { emptyProgress } from "@nand2tetris/components/stores/progress.store.js";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { KOMPLETT, UNTERWEGS } from "../platine/beispiel";
import { BauplanAnsicht } from "./bauplan";

const nichts = () => undefined;

const bauplan = (fortschritt = emptyProgress()) => (
  <BauplanAnsicht
    fortschritt={fortschritt}
    onKapitel={nichts}
    onWeiter={nichts}
    onGrundstein={nichts}
    onWerkzeug={nichts}
  />
);

export const zustaende = [
  { id: "neu", darstellung: bauplan() },
  { id: "unterwegs", darstellung: bauplan(UNTERWEGS) },
  {
    id: "komplett",
    darstellung: bauplan({
      ...KOMPLETT,
      last: { project: "01", file: CHIP_PROJECTS["01"][0], at: 1 },
    }),
  },
];

import { emptyProgress } from "@nand2tetris/components/stores/progress.store.js";
import { HEUTE, PAUSIERT, UNTERWEGS } from "../platine/beispiel";
import { Dateien } from "./dateien";
import { EinstellungenAnsicht } from "./einstellungen";
import { IchAnsicht } from "./ich";

const nichts = () => undefined;

const einstellungen = (
  <EinstellungenAnsicht
    theme="system"
    onTheme={nichts}
    haptik
    onHaptik={nichts}
    animationen={false}
    onAnimationen={nichts}
    dateien={<Dateien />}
    onUeber={nichts}
  />
);

const ich = (fortschritt = emptyProgress()) => (
  <IchAnsicht
    fortschritt={fortschritt}
    heute={HEUTE}
    einstellungen={einstellungen}
  />
);

export const zustaende = [
  { id: "neu", darstellung: ich() },
  { id: "unterwegs", darstellung: ich(UNTERWEGS) },
  { id: "pausiert", darstellung: ich(PAUSIERT) },
];

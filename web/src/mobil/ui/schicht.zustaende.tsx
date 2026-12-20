import { Schicht } from "./schicht";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "grundstein",
    darstellung: (
      <Schicht nummer="00" titel="Nand" ende="eingebaut" schraffiert />
    ),
  },
  {
    id: "grundstein-antippbar",
    darstellung: (
      <Schicht
        titel="Nand"
        unter="Eingebaut. Antippen zum Ausprobieren."
        schraffiert
        stempelt
        onDruck={nichts}
      />
    ),
  },
  {
    id: "aktuell",
    darstellung: (
      <Schicht
        nummer="01"
        titel="Boolesche Logik"
        ende="3/15"
        label="Kapitel 1"
        fuellung={0.2}
        aktuell
        onDruck={nichts}
      />
    ),
  },
  {
    id: "komplett",
    darstellung: (
      <Schicht
        nummer="08"
        titel="Virtuelle Maschine II: Programmsteuerung"
        ende="6/6"
        label="Kapitel 8"
        fuellung={1}
        versiegelt
        onDruck={nichts}
      />
    ),
  },
];

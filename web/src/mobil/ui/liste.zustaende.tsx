import { Liste, Zeile } from "./liste";
import { Text } from "./text";

const TITEL = "Vibration";
const UNTER = "A short tap when a test passes";
const LANG = "Keep the screen on while a long test script is running";
const WERT = "On";
const nichts = () => undefined;
const wert = <Text farbe="ink-3">{WERT}</Text>;

export const zustaende = [
  {
    id: "text",
    darstellung: (
      <Liste>
        <Zeile titel={TITEL} />
        <Zeile titel={TITEL} unter={UNTER} ende={wert} />
      </Liste>
    ),
  },
  {
    id: "knoepfe",
    darstellung: (
      <Liste>
        <Zeile titel={TITEL} onDruck={nichts} />
        <Zeile titel={LANG} unter={UNTER} ende={wert} onDruck={nichts} />
      </Liste>
    ),
  },
];

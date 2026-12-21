// Dauern für JavaScript-Zeitgeber und Web Animations. Die Werte stammen aus
// tokens.json (tokens.gen.ts); die CSS-Variablen setzen dieselben Dauern auf 0.
import { animationsOn } from "../../shell/feedback";
import { type Dauer, dauerMs } from "./tokens.gen";

/**
 * Dauer in ms. Unter reduzierter Bewegung oder bei ausgeschalteten Animationen
 * ist sie 0, außer für `tap` (die Rückmeldung auf einen Druck) und `fade` (die
 * Überblendung, die dort jeden Wechsel ersetzt).
 */
export function dauer(name: Dauer): number {
  return name === "tap" || name === "fade" || animationsOn()
    ? dauerMs[name]
    : 0;
}

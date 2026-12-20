// Typtest, kein Laufzeittest: `npm run check` (tsc) prüft, dass ein unbekannter
// Symbolname ein Typfehler ist. Liefert die Zeile keinen Fehler mehr, meldet
// tsc „Unused @ts-expect-error“.
// Liegt bewusst nicht unter ui/, damit struktur.test.ts (E2) ihn nicht erwartet.
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./ui/symbol";

export function GueltigerName() {
  return <Symbol name="plus" />;
}

export function UnbekannterName() {
  // @ts-expect-error gibt es nicht in der Symbolliste
  return <Symbol name="gibt-es-nicht" />;
}

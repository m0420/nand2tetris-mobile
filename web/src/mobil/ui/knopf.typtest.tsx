// Nur für den Typprüfer (npm run check): ein Knopf ohne sichtbaren Text
// braucht einen Namen für VoiceOver.
import { Knopf } from "./knopf";

const nichts = () => undefined;

export const mitLabel = (
  <Knopf nurSymbol symbol="▶" label="Testen" onDruck={nichts} />
);

// @ts-expect-error nurSymbol ohne label ist ein Typfehler
export const ohneLabel = <Knopf nurSymbol symbol="▶" onDruck={nichts} />;

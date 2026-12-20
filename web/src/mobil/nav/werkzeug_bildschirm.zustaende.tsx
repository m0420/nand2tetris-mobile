import { Text } from "../ui/text";
import { WerkzeugBildschirm } from "./werkzeug_bildschirm";

const nichts = () => undefined;
const SATZ =
  "A very long sentence in place of an old tool page, to see how it wraps.";

export const zustaende = [
  {
    id: "werkzeug",
    darstellung: (
      <WerkzeugBildschirm id="chip" onZurueck={nichts}>
        <Text als="p">{SATZ}</Text>
      </WerkzeugBildschirm>
    ),
  },
];

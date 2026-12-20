import { Toast } from "./toast";

const KURZ = "Eingänge gelöst";
const LANG =
  "Ein Eingang geht nicht direkt auf einen Ausgang. Dazwischen gehört ein Bauteil.";

export const zustaende = [
  { id: "kurz", darstellung: <Toast>{KURZ}</Toast> },
  { id: "lang", darstellung: <Toast>{LANG}</Toast> },
];

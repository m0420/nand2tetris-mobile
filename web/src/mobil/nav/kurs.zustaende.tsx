import { KursAnsicht } from "./kurs";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "neu",
    darstellung: <KursAnsicht erledigt={undefined} onEinheit={nichts} />,
  },
  {
    id: "erledigt",
    darstellung: (
      <KursAnsicht erledigt={{ "1.1": "2026-03-01" }} onEinheit={nichts} />
    ),
  },
];

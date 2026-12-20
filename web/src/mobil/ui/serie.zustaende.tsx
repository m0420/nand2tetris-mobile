import { Serienstand, Serienzahl } from "./serie";

export const zustaende = [
  {
    id: "zahl",
    darstellung: <Serienzahl zahl={3} satz="days in a row" />,
  },
  {
    id: "stand",
    darstellung: <Serienstand stand="3 of 15 built ·" serie="3-day streak" />,
  },
];

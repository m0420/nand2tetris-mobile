import { Abzeichen } from "./abzeichen";

export const zustaende = [
  {
    id: "verliehen",
    darstellung: (
      <Abzeichen titel="First green" verliehen label="First green" />
    ),
  },
  {
    id: "offen",
    darstellung: (
      <Abzeichen
        titel="VM-Übersetzer, Teil 1"
        verliehen={false}
        label="VM-Übersetzer, Teil 1"
      />
    ),
  },
];

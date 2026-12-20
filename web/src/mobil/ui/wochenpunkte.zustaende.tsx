import { Wochenpunkte } from "./wochenpunkte";

const TAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((kurz, i) => ({
  kurz,
  label: kurz,
  geuebt: i === 0 || i === 2,
  heute: i === 3,
}));

export const zustaende = [
  { id: "woche", darstellung: <Wochenpunkte label="Woche" tage={TAGE} /> },
];

// Griffigkeit als Zahlen in pt: die Gruppe `touch` aus tokens.json (theme.md,
// Abschnitt „Griffigkeit“). Trefferflächen, Fangradius und Zoomgrenzen im
// Schaltplan lesen sie von hier. Die Werte kommen aus tokens.gen.ts, nicht von
// Hand: tokens.test.ts prüft, dass sie zu tokens.json passen.
import { beruehrung } from "./tokens.gen";

export const touch = beruehrung;

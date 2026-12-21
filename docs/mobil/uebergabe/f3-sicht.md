# F3 Sicht: einheitliche Karten, Abstände und Knöpfe

Bilder: `f3-sicht/vorher/` und `f3-sicht/nachher/`, je hell und dunkel (`light-…`, `dark-…`), erzeugt von `e2e/tests/mobile/f3_bilder.spec.ts` (iPhone 15, WebKit, Playwright; `N2T_F3=vorher` oder `nachher`). Die Namen: `1-platine` (Start der App und Kapitel 1), `2-bauplan` (Kapitelübersicht), `3-werkbank`, `6-blatt` (das Menü-Blatt der Werkbank; **nur nachher**: Ein Vorher-Bild davon wurde nicht aufgenommen und lässt sich mit dem heutigen Code nicht mehr herstellen), `4-lernen`, `5-ich`, dazu `…-katalog-ui_karte_*`, `ui_knopf`, `ui_liste`, `ui_schicht`, `ui_abzeichen`, `ui_weiter_karte`, `ui_kartenraster`.

## Bestand (vorher)

| Fläche | Radius | Innenabstand | Rand / Schatten | Eigener Stil? |
|---|---|---|---|---|
| `Karte` still / betont / hinweis | 14 | 16 | keiner / Rand 1,5 / Schatten | `ui/karte` |
| Weiter-Karte | 14 | 8 × 16, mindestens 64 | Rand 1,5 blau | eigene Fläche in `weiter_karte.module.css` |
| Schicht (Bauplan) | 14 | 8 × 12, mindestens 52 | Rand 1,5 durchsichtig / blau | eigene Fläche in `schicht.module.css` |
| Abzeichen | 14 | 12 × 8 | keiner | eigene Fläche in `abzeichen.module.css` |
| Liste | 14 | 0 (Zeilen 8 × 16, 48) | keiner | eigene Fläche in `liste.module.css` |
| Großansicht einer Taste | 14 | 24 | Schatten | eigene Fläche in `taste.module.css` |
| Zahlenblock-Taste | 14 (eine Taste, keine Karte) | 0 | keiner | `zahlenblock.module.css` |

Sechs Stellen bauten also ihre Karte selbst, mit fünf verschiedenen Innenabständen (16, 8 × 16, 8 × 12, 12 × 8, 24) und drei Mindesthöhen (48, 52, 64). Zwischen den Schichten im Bauplan lagen 4 pt, zwischen den Abschnitten auf „Me“ 20 pt, zwischen Raster-Karten 8 und 12 pt. Knöpfe: 16 pt seitlich, gedrückt nur Skalierung.

## Was geändert ist

- **Kartenfamilie** in `ui/karte`: `still`, `betont`, `hinweis`, `aktion`, `zeile`, `kachel`, `liste`. Rundung, Fläche, Rand und Innenabstand stehen nur in `ui/karte.module.css`; Weiter-Karte, Schicht, Abzeichen, Liste und die Großansicht der Taste nehmen `karteAttr(art)`. Tabelle in `docs/design/theme.md`, „Kartenfamilie“.
- **Rhythmus** (theme.md, „Rhythmus“): Seitenrand und Karteninnenabstand 16, Karte zu Karte 8 (Folge) oder 12 (Raster), Gruppe zu Gruppe 24. Angewendet in `bauplan.tsx` (Schichten 4 → 8) und `ich.tsx` (Gruppen 20 → 24).
- **Knöpfe** (theme.md, „Knöpfe“): vier Stufen, seitlich 20 statt 16 pt, gedrückt Skalierung 0,97 und Abdunkeln auf 85 % (nur `transform` und `opacity`); antippbare Karten tun dasselbe. Der Zahlenblock hat Bedienelement-Radius 10 statt Karten-Radius 14.
- **Antippen und Rollen** (`ui/grund.css`): `touch-action: manipulation` und kein Tipp-Schimmer für alles Antippbare, kein Gummiband an der Wurzel.
- **Lint** S18 bis S26 mit Umkehrproben, Tabelle Ursache → Regel → Probe in `docs/design/regeln.md`.

## Urteil (ehrlich)

Besser, aber nicht „fertig hochwertig“.

Was jetzt stimmt: Alle Karten haben dieselbe Rundung, denselben Innenabstand und dieselbe Höhe je Art; die Schichten im Bauplan atmen (8 statt 4 pt), die Gruppen auf „Me“ sind klarer getrennt. Der Test „Einheit Karten“ misst das an jedem Katalogzustand, in Hell, Dunkel, Standard und AX5, und findet 0 Abweichungen; seine Umkehrprobe findet eine absichtlich eigene und eine verbogene Karte.

Was noch fehlt:

- **Die Flächen heben sich zu wenig ab.** Blatt-Karten auf Papier haben nur wenige Prozent Helligkeitsunterschied (hell besonders: Abzeichen und „open“-Schichten). Das wirkt ruhig, aber auch flach. Ein Tonschritt in `--sheet` oder ein feiner Haarrand wäre eine Entscheidung zur Farbe, nicht zur Einheit; ich habe sie nicht getroffen.
- **Weiter-Karte und aktuelle Schicht sehen sich zu ähnlich** (beide blauer Rand, gleiche Rundung). Sie sind verschieden gemeint (Aktion gegen Zustand).
- **Wochenpunkte und Kapseln** haben Bedienelement-Radius 10 und sind keine Karten; neben Karten mit 14 sieht das uneinheitlich aus, wenn sie nebeneinander stehen („Me“).
- **Werkbank** (`3-werkbank`): Karten, Blatt und Knöpfe sind einheitlich, aber das Blatt der Werkbank und der Editor gehören F2; ich habe dort nur geprüft, nicht geändert.
- **Nicht angefasst** (fremde Dateihoheit): die Karten und Knöpfe in `werkbank/schaltplan/**` (F1), in den Blättern der Werkbank (F2) sowie Tabellen (F4). Der Spickzettel ist auf Wunsch des Planers auf die Kartenfamilie umgestellt (`karteAttr("still")`, nur Fläche und Randfarbe über `--karte-flaeche`/`--karte-rand`; `--spick-radius` und `--spick-abstand` entfallen). Die übrigen Radien dort wurden nicht geprüft.
- Auf dem iPhone selbst (nicht nur Playwright-WebKit) habe ich die Karten und Knöpfe im Simulator nicht erneut angesehen.

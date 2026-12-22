# Regeln: Ursache, Regel, Probe

Jede Grundursache eines gefundenen Fehlers ist app-weit gesichert: Ein Lint-Plugin (`biome/regeln/sNN-*.grit`) meldet sie im Quelltext, oder ein Wächter-Test misst sie am laufenden Bild. Zu jeder Lint-Regel gehört eine **Umkehrprobe**: `biome/beispiele/src/mobil/platine/sNN-schlecht.*` enthält den Fehler, jede mit `FUND` markierte Zeile muss `SNN` melden, und `sNN-gut.*` darf nichts melden. `npm run check:regeln` führt die Proben aus (Teil von `npm run check`). Wer eine Regel lockert, ändert die Probe im selben Zug.

Neue Ursache? Erst die Zeile hier, dann die Regel, dann die Probe. Kann ein Muster im Quelltext nicht erkannt werden, steht in der Spalte „Regel“ der Wächter, der es im Bild misst.

## Lint-Regeln

| Ursache (was schiefging, woran man es im Code erkennt) | Regel | Probe |
|---|---|---|
| Rohe Farbe (`#fff`, `rgb()`) statt Token: Dunkel und Kontrast brechen | S1 `s01-rohfarbe` | `s01-schlecht.module.css` |
| Roher Wert mit Einheit (`16px`, `1rem`) statt `var(--…)`: Rhythmus und AX wachsen nicht mit | S2 `s02-rohzahl` | `s02-schlecht.module.css` |
| Eigene Schriftangaben statt `var(--schrift-…)`: Dynamic Type wächst nicht mit | S3 `s03-schrift` | `s03-schlecht.module.css` |
| z-index als Zahl oder Rechnung statt `var(--ebene-…)`: Ebenen verdecken sich | S4 `s04-ebene` | `s04-schlecht.module.css` |
| `!important` überstimmt eine Regel, statt die Ebene zu klären | S5 `s05-important` | `s05-schlecht.module.css` |
| `env(safe-area-inset-…)` oder `100vh` in einer Komponente: jede rechnet den Rand anders, Inhalt rutscht unter Notch oder Tastatur | S6 `s06-safe-area` | `s06-schlecht.module.css` |
| Zeitwert in `transition`/`animation` statt `var(--dauer-…)`: „Bewegung reduzieren“ greift nicht | S7 `s07-dauer` | `s07-schlecht.module.css` |
| `style=`/`className=` außerhalb von `ui`, `ebenen`, `katalog`: Gestaltung streut | S8 `s08-style` | `s08-schlecht.tsx` |
| Rohes `<button>`/`<input>`/`onClick` außerhalb von `ui`, `ebenen`, `katalog`: Ziel unter 44 pt, ohne Haptik und Druck | S9 `s09-rohelement` | `s09-schlecht.tsx` |
| CSS-Import außerhalb von `ui`, `ebenen`, `katalog`: Stile hängen an Seiten statt an Bausteinen | S10 `s10-css-import` | `s10-schlecht.tsx` |
| Zahl als Zeitwert (`setTimeout`, Animationsdauer) statt `dauer(…)`: bei reduzierter Bewegung weiter lang | S11 `s11-zeitwert` | `s11-schlecht.ts` |
| Tastenkürzel und `showModal`: auf dem iPhone gibt es keine Tastatur-Kürzel, die Ebene fehlt | S12 `s12-taste` | `s12-schlecht.tsx` |
| Import aus der alten Hülle oder `react-router`: die neue Navigation hat einen eigenen Stapel | S13 `s13-alte-huelle` | `s13-schlecht.tsx` |
| Rohe Ladetexte und andere Textliterale in JSX (`Loading…`, `Initializing…`): unübersetzt, blitzt im Wechsel auf | S14 `s14-textliteral` | `s14-schlecht.tsx` |
| Eigener Langdruck-Timer statt `ebenen/use_geste`: Schwelle und Abbruch weichen ab | S15 `s15-langdruck` | `s15-schlecht.tsx` |
| `visibility: hidden` lässt eine Lücke, in der ein Bedienelement fehlt | S16 `s16-sichtbarkeit` | `s16-schlecht.module.css`, `s16-schlecht.tsx` |
| `:hover` außerhalb von `@media (hover: hover)` und Hover-Tooltips (`title`): auf Touch hängt der Zustand nach dem Tipp | S17 `s17-hover` | `s17-schlecht.module.css`, `s17-schlecht.tsx` |
| Eine Karte, die nicht aus `ui/karte` kommt (`border-radius: var(--radius-card)`, `box-shadow: var(--schatten-float)` im eigenen Stil): Radius, Innenabstand und Rand weichen leicht ab, die Karten sehen uneinheitlich aus | S18 `s18-karte` | `s18-schlecht.module.css` |
| Übergang auf Höhe, Farbe, Rand, Rand-/Innenabstand oder `all`: das Layout rechnet in jedem Bild neu, das Blatt ruckelt (R3) | S19 `s19-layout-uebergang` | `s19-schlecht.module.css` |
| Thema in `useEffect` gesetzt statt vor dem ersten Bild: ein Frame in der falschen Farbe (R1) | S20 `s20-theme-spaet` | `s20-schlecht.tsx` |
| `animation.cancel()` vor dem Endzustand: die alte Seite springt für ein Bild zurück (R5) | S21 `s21-abbrechen` | `s21-schlecht.ts` |
| `Plugin.addListener` in einer Ansicht: das erste Ereignis (Tastatur) kam schon vor dem Einhängen und geht verloren | S22 `s22-plattform-ereignis` | `s22-schlecht.tsx` |
| `visualViewport` als einzige Quelle für „Tastatur oben“: in der App ändert die Tastatur es nicht | S23 `s23-visualviewport` | `s23-schlecht.ts` |
| `setState` in `onPointerMove`/`pointermove`: 60 bis 120 Renderläufe je Sekunde, der Zug ruckelt | S24 `s24-zustand-pro-zug` | `s24-schlecht.tsx` |
| Suspense-Ersatz `null` oder Text statt Papierfläche: weißer Blitz beim Wechsel (R7) | S25 `s25-wartebild` | `s25-schlecht.tsx` |
| `scrollIntoView`: rollt jeden Vorfahren mit, der Inhalt des Blatts rutschte über den Rand, die Reiter verschwanden und die Tabelle schluckte die Wischgesten (F2, Testmodus-Hänger). Stattdessen `rueckeInsBild()` aus `ui/ins_bild.ts` | S26 `s26-scroll-in-bild` | `s26-schlecht.ts` |

## Wächter für Ursachen, die kein Muster im Quelltext haben

| Ursache | Wächter | Aufruf |
|---|---|---|
| Karten, Rundungen und Innenabstände weichen ab (am Bild gemessen, auch für Flächen, die gar nicht aus `ui/karte` kommen) | „Einheit Karten“ in `e2e/tests/mobile/einheit.spec.ts` | `CI=true npm test -w e2e -- --project=iphone15 --grep "Einheit"` |
| `--radius-card` außerhalb von `ui/karte.module.css` ohne dokumentierte Ausnahme; Tipp-Schimmer, 300 ms und Gummiband nicht abgestellt; Textauswahl app-weit | `web/src/mobil/einheit.test.ts` | `npm test -w web -- einheit` |
| Pico färbt `:root` weiß, Papier fehlt vor dem Bundle (R1) | `theme/start_farben.test.ts` | `npm test -w web -- start_farben` |
| Weiße oder helle Flächen blitzen im Dunkeln, Abdeckung hellt auf (R2) | `ruhe.spec.ts`, „Ruhe Helligkeit“ | `--grep "Ruhe Helligkeit"` |
| Alte Seite blitzt beim Zurückwischen, Wechsel ohne Überblendung (R4, R5) | `ruhe.spec.ts`, „Ruhe alte Seite“ | `--grep "Ruhe alte Seite"` |
| Teilchenzahl der Feier, Dauern über der Grenze, Eigenschaften außer `transform` und `opacity` in `.scss` | `theme/bewegung.test.ts` (der Scanner hat eine Umkehrprobe: schlechte Eigenschaft, Dauer und Suspense-Ersatz werden gemeldet) | `npm test -w web -- bewegung` |
| Tastaturzeile hinter der Tastatur, Zubehörleiste kehrt zurück, `Keyboard.resize` verschiebt die Fläche | `web/src/mobil/tastatur_config.test.ts` (`resize: KeyboardResize.None` in `web/capacitor.config.ts`, nichts blendet die Formularleiste wieder ein; mit Umkehrprobe) und `web/src/platform.test.ts` (Rückfälle im Web). Dass die Tastatur wirklich nicht über der Zeile liegt, zeigt nur der iOS-Simulator oder das Gerät und bleibt eine Sichtprüfung | `npm test -w web -- tastatur_config platform` |
| Das Blatt rutscht beim Testen nach oben, Reiter über dem Rand (F2; die Regel S26 fängt nur den Aufruf, nicht die Wirkung) | `testmodus.spec.ts`, „Testmodus Wege“ (7 Wege, `scrollTop` des Blatt-Inhalts bleibt 0) | `--grep "Testmodus Wege"` |
| Ein Zug verschiebt mehr als das gezogene Teil: andere Teile oder die Sicht springen (Welle D, N1) | „Schaltplan stabil“ in `schaltplan.spec.ts`; `schaltplan/anordnung.test.ts` (freier Platz nahe beim Finger, nichts überlappt) | `npm test -w web -- anordnung`, `--grep "Schaltplan stabil"` |
| `setState` oder `dispatch` in einer Funktion, die ein `pointermove`-Handler aufruft: S24 sieht nur Zustand im Handler selbst, GritQL folgt keinem Aufruf. Der Zug rendert den ganzen Schaltplan (74 Commits auf 60 Schritte, F1) | `web/src/mobil/zug_ruhe.test.tsx` (Umkehrprobe: Hilfsfunktion mit Setter ≥ 60 Commits, Ref und DOM 0) und „Schaltplan flüssig“ am echten Schaltplan (< 6 Commits) | `npm test -w web -- zug_ruhe`, `--grep "Schaltplan flüssig"` |
| Dasselbe im Blatt: Ziehen setzt je Bewegung Zustand und rendert den ganzen Inhalt neu (U1). Für `ebenen/ebene.tsx` und `ebenen/rahmen.tsx`; `DauerBlatt` folgt mit U5 | „Ziehen am Blatt rendert nichts“ in `zug_ruhe.test.tsx` am echten `Blatt`: Rollen und Zurück-Wischen; Umkehrprobe wie oben | `npm test -w web -- zug_ruhe` |
| Dasselbe beim Zurück-Wischen: `bildschirm_stapel.tsx` setzte je Bewegung Zustand, und ein abgebrochener Zug sprang zurück (U2) | „Zurück-Wischen zwischen Bildschirmen rendert nichts“ in `zug_ruhe.test.tsx` am echten `BildschirmStapel` (Umkehrprobe wie oben: Hilfsfunktion mit Setter) und „Seitentitel: abgebrochenes Zurück-Wischen gleitet zurück“ (`seitentitel.spec.ts`, Lage je Bild) | `npm test -w web -- zug_ruhe`, `--grep "Seitentitel"` |
| Etwas, das zum Inhalt gehört (großer Titel), steht außerhalb der Rollfläche: Es bleibt stehen, der Inhalt wird darunter hart abgeschnitten, und jede Seite entschiede selbst über die Kante unter der Leiste (U2). Ohne Quelltextmuster | „Seitentitel: … rollt den großen Titel hinaus“ (`seitentitel.spec.ts`): in Ruhe nichts über dem Titel und keine Linie, gerollt Linie und kleiner Titel. „Seitentitel: Umkehrprobe“ stellt den Titel wie früher über die Rollfläche, das fällt auf | `--grep "Seitentitel"` |
| Inhalt eines Blatts rollt in einem eigenen Rahmen unter der stehenden Überschrift und wird dort hart abgeschnitten; Ziehen am Inhalt schließt nicht (U1). Ohne Quelltextmuster, `overflow` hat viele richtige Zwecke | „Blatt ein Stück“ (`blatt.spec.ts`) misst jedes Blatt des Katalogs: ein Roller, Überschrift darin, innen keiner, und nichts, das den Finger schluckt (`touch-action: none` im Blatt, `pointer-events: none` am Roller); „Blatt zuziehen“ schiebt es aus gerolltem Inhalt hinaus; „Blatt ein Stück Umkehrprobe“ baut Rahmen im Rahmen und taube Stellen ein | `--grep "Blatt ein Stück"`, `--grep "Blatt zuziehen"` |
| Ein Zurück-Text neben dem Pfeil wird zu „Blu…“ gekürzt (U2). Ohne Quelltextmuster | „Seitentitel: zu langer Zurück-Text lässt nur den Pfeil“; Umkehrprobe im selben Test: ein passender Text bleibt sichtbar | `--grep "Seitentitel"` |
| Etwas springt beim Loslassen oder Schließen in einem Bild an seinen Platz oder weg (U1) | „Blatt gleitet“ (`blatt.spec.ts`) misst die Lage je Bild; „Blatt gleitet Umkehrprobe“ zeigt, dass ein Sprung auffällt | `--grep "Blatt gleitet"` |
| Zwei Bewegungen übereinander auf einem Element: Endet die obere, zeigt sich für ein, zwei Bilder die untere (U1: Blatt lädt Inhalt nach, während es aufsteigt) | „Blatt gleitet: Nachladen mitten im Öffnen blitzt nicht“ (`blatt.spec.ts`): kein Bild steht tiefer als das davor; Umkehrprobe „zwei Bewegungen übereinander blitzen“. Das eine Aufblitzen, das den Fund auslöste, kam aus WebKits Compositor (angehaltene Animation) und war nur im Video des Simulators zu sehen; ein Test im DOM sieht es nicht | `--grep "blitzt nicht"`, Video wie in `docs/mobil/uebergabe/u1-sicht.md` |
| Was der Finger hält, folgt einer Rechnung (Raster, freier Platz) statt der Fingerlage: es rastet Zelle für Zelle und hängt (F1). Ohne Quelltextmuster | „Schaltplan Finger“ in `schaltplan.spec.ts`: Versatz Teil–Finger schwankt über 40 Schritte um höchstens 4 pt; „Schaltplan Finger Umkehrprobe“ zeigt, dass Rasten auffällt | `--grep "Schaltplan Finger"` |
| Ergebnis eines älteren Texts wird mit dem neuen verrechnet, halbe Zustände erscheinen als Fehlerblock, der das Layout verschiebt (Welle D, N2) | `werkbank/fehler_ruhe.test.ts` und „Editor ruhig“ in `editor.spec.ts` | `npm test -w web -- fehler_ruhe`, `--grep "Editor ruhig"` |
| Die Ansicht des Schaltplans passt sich bei jedem Render neu ein: die Sicht springt (Welle D, N1) | „Schaltplan stabil“ (`schaltplan.spec.ts`): die Sicht bleibt nach dem Zug gleich, auch später noch | `--grep "Schaltplan stabil"` |
| „+ Bauteil“ setzt das Teil in die Mitte, eine Spirale schiebt es weit weg (Welle D, N1) | „Schaltplan neues Teil“ (`schaltplan.spec.ts`) | `--grep "Schaltplan neues Teil"` |
| Ohm-Fehler zeigt auf das Folgetoken, oft in der nächsten Zeile (Welle D, N2) | `werkbank/fehlertexte.test.ts`: fehlendes Token liegt am Ende der vorigen Zeile | `npm test -w web -- fehlertexte` |
| `tok-invalid` färbt jedes halb getippte Zeichen rot (Welle D, N2). Nur Zeichen, die in keiner Sprache vorkommen, sind ungültig | `languages/codemirror.test.ts` (Hervorhebung je Zeichen) | `npm test -w web -- codemirror` |
| Der Kopfkommentar ist ein unsichtbarer Platzhalter ohne Hinweis zum Antippen (Welle D, N2) | „Editor Kopfkommentar“ (`editor.spec.ts`): die Karte klappt per Tipp auf und zu | `--grep "Editor Kopfkommentar"` |
| Modal oder Toast ohne Sicherheitsbereich oben und seitlich: Notch und Home-Balken überdecken Inhalt (Welle D, N3) | `web/src/mobil/einheit.test.ts` (`.toast`, `.roller` und `.halt` in `ebenen/ebene.module.css` halten zusammen alle `env(safe-area-inset-*)`, mit Umkehrprobe) | `npm test -w web -- einheit` |
| Eine Leitung läuft durch einen Baustein, im Schaltplan wie im Spickzettel (F4) | `ui/leitung.test.ts` („umgehen einen Baustein“) und `ui/chip_zeichnung.test.ts` („führt keine Leitung durch den Baustein“) | `npm test -w web -- leitung chip_zeichnung` |
| Der Signalfluss im Schaltbild springt mit 0 s von einem Wert zum anderen (Welle D, N1) | `ui/schaltbild.test.ts`: jeder Wechsel blendet mindestens 80 ms über | `npm test -w web -- schaltbild` |
| Halten und Ziehen im Schaltplan wählt Text aus oder zeigt die Lupe; der native `touchstart` fehlt oder ist passiv; `user-select` und `touch-action` fehlen auf der Fläche (Welle D, N1) | `ui/schaltbild_gesten.test.ts` (Quelltext von `schaltbild.tsx` und `schaltbild.module.css`, mit Umkehrprobe). Textauswahl app-weit: `einheit.test.ts` | `npm test -w web -- schaltbild_gesten` |
| Ein Tipp auf einen Pin tut etwas anderes, als ihn zu wählen (Welle D, N1) | `werkbank/schaltplan/gesten.test.ts` („Treffen“): der sichtbare Punkt ist immer der Pin, auch auf der Kachel | `npm test -w web -- gesten` |
| Kaltstart: Farbe des LaunchScreen-Assets oder `backgroundColor` in `capacitor.config.ts` weicht vom Papier ab, ein Frame in der falschen Farbe (Welle D, N3, R1) | `theme/start_farben.test.ts` („capacitor.config.ts: backgroundColor ist Papier“, „LaunchScreen: keine Farbe außer Papier“, „der Web-View nimmt die Asset-Farbe“); Umkehrprobe: die Tests rechnen gegen `tokens.json` und schlagen bei jeder Abweichung an | `npm test -w web -- start_farben` |
| Der Toast ist im Dunkelmodus fast weiß (Tinte statt Blatt, Welle D, N3, R2) | `einheit.test.ts` („der Toast nimmt im Dunkelmodus die Blattfläche“, mit Umkehrprobe) | `npm test -w web -- einheit` |
| Spalten der großen Tabelle (Spickzettel) wachsen mit dem Inhalt und verschieben sich (F4; Fix `table-layout: fixed` in `ui/tabelle.module.css`). Ohne Quelltextmuster, das eine Regel von anderem CSS trennt | Gemessen vom UI-Wächter (Überlauf, abgeschnittene Bedienelemente) und „Spickzettel Zeile“ am Bild | `--grep "UI-Wächter"`, `--grep "Spickzettel Zeile"` |
| Ein Schriftzeichen dient als Symbol (`▸`, `✓`): Fehlt es in der Schrift, steht „[?]“ da (U4) | `web/src/mobil/texte.test.ts` („Schriftzeichen als Symbol“, mit Umkehrprobe): keine technischen oder geometrischen Zeichen und Dingbats in der App, Symbole kommen aus `ui/symbol` | `npm test -w web -- texte` |
| Sichtbarer Text steht in `components/`, wo kein Lingui läuft: deutsche Abzeichen in der englischen App (U4) | `texte.test.ts` („Abzeichen“, mit Umkehrprobe): `progress.badges.ts` kennt nur `id`, jede hat in `ich/abzeichen_texte.ts` einen Text | `npm test -w web -- texte` |
| Eine Zeichnung mittet den Kasten statt die Pins: eine Leitung knickt um wenige Punkte (U4) | `ui/chip_zeichnung.test.ts` („knickt keine Leitung um wenige Punkte“) | `npm test -w web -- chip_zeichnung` |
| Zwei Zeilen mit der Zeilenhöhe des Editors oder einer mitwachsenden sprengen eine Kachel: Der Schalter sitzt auf dem Rand (U4) | „Spickzettel Kachel“ (`spickzettel.spec.ts`, mit Umkehrprobe); bei AX der UI-Wächter im Katalog | `--grep "Spickzettel Kachel"`, `--grep "UI-Wächter"` |
| Ein Satz neben Kachel und Name ist zur ganzen Spalte gemittet (U4) | „Platine Grundstein“ (`spickzettel.spec.ts`, mit Umkehrprobe) | `--grep "Platine Grundstein"` |
| Die Platzhalter eines CodeMirror-Widgets legen um eine Block-Karte Leerzeilen; sie auszublenden nimmt „Alles auswählen“ den gefalteten Text (U4) | „Editor Kopfkommentar“ (`editor.spec.ts`, mit Umkehrprobe: Karte im Seitenrand, keine Leerzeile, Zeilennummern neben ihrer Zeile) und „Alles auswählen“ (`tastaturzeile.spec.ts`) | `--grep "Editor Kopfkommentar"`, `--grep "Alles auswählen"` |
| Inhalt eines Blatts ohne `Stapel`: Die Teile kleben aufeinander, der Fokusring deckt an (U4) | „Teil + fügt leere Anschlüsse ein“ (`editor.spec.ts`) misst den Abstand | `--grep "Teil \+"` |
| Ziel kleiner als 44 pt, Überlauf, verdeckte oder abgeschnittene Bedienelemente | `ui_waechter.spec.ts` | `--grep "UI-Wächter"` |

## Bewusst ausgenommen

| Befund | Warum keine Regel |
|---|---|
| `autocompletion()` aus `@codemirror/autocomplete` war installiert, aber nicht eingebunden (Welle D, N2) | Ein fehlendes Merkmal, kein Fehlermuster: Es lässt sich nicht an einem Quelltextmuster erkennen. Eingebunden ist es in `shell/CodeMirror.tsx`; die Merkmale sichern „Editor Vervollständigung“ in `editor.spec.ts`. |
| `ui/spickzettel.module.css` steht in S18 und `einheit.test.ts` als Ausnahme | Das Blatt selbst ist eine Karte der Familie (`karteAttr("still")`) und braucht keine Ausnahme. Die Datei nutzt `--radius-card` nur noch für `.symbol`, das eingelassene Fenster des Symbols in der Karte (Zeichnung, keine Karte). Fiele das weg, entfiele auch die Ausnahme; `einheit.test.ts` prüft, dass sie gebraucht wird. |

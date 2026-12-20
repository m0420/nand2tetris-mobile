# H0: Befunde des UI-Wächters

Stand 2026-12-20, `mobile/main` 7539c3e (mit K3) und die noch uncommitteten Änderungen im Ordner `integration`, darunter H1 und H2 in Arbeit. Lauf: `npm test -w e2e -- --project=iphone15 --grep "UI-Wächter"` endet mit exit 1.

- Selbsttest grün.
- Katalog grün in allen acht Varianten.
- Werkbank rot in allen acht Varianten: 144 Fundzeilen (B6 bis B8), Klassen `ueberlauf`, `klein` und `abgeschnitten`. Inzwischen behoben (unten): Der Lauf endet mit exit 0.

B1 bis B4 und B6 bis B8 sind behoben (unten). Damit ist das Zusatzkriterium „UI-Wächter grün“ ab Welle B erfüllbar.

B6 bis B8 kamen erst zum Vorschein, als der Wächter auf den Editor der nachgeladenen Werkbank wartete. Vorher maß er zum Teil den Ladezustand, dessen Überschrift schon den Chipnamen trägt.

## Stand B1 bis B4: behoben (2026-12-20, uncommittet)

Die vier CSS-Dateien halten quer selbst `env(safe-area-inset-left/right)`, die Hintergründe reichen weiter bis zum Rand. Die Tabellen unten beschreiben den Stand davor. B5 ist offen.

- Kein Fund der Klasse `rand` mehr, weder im Katalog noch in der Werkbank. `npm test` (mit `npm run check`): exit 0.
- iOS-Simulator (iPhone 15, iOS 27.0) quer angesehen: Blatt, Modal, Tastaturzeile und Fokus, als Katalog-Zustände in der nativen Hülle. Nicht auf dem Gerät, die Tastaturzeile nicht über der echten Tastatur.
- `ui/tastaturzeile.module.css` braucht dafür `env()`, das S6 nur `ui/bildschirm*` und `ebenen/` erlaubt: dort steht eine begründete `biome-ignore`-Zeile.

Nebenbei gesehen, nicht geändert:

- `.toast` in `ebenen/ebene.module.css` hält seitlich ebenfalls keine Safe Area. Der Wächter meldet ihn nicht; ein langer Toast könnte quer hineinreichen (nicht geprüft).
- `werkbank/such_blatt/offen` im Simulator quer: Die Tastatur verdeckt den unteren Teil des Blatts samt „Replace with“. Nur im Katalog gesehen, in der App nicht nachgestellt.

## Wie gemessen wird

Desktop-WebKit meldet keine Safe Area. Der Wächter setzt sie für das iPhone 15 ein: hoch oben 59 px und unten 34 px, quer links und rechts 59 px und unten 21 px. Die App dreht laut `Info.plist` ins Querformat, `index.html` setzt `viewport-fit=cover`, und `capacitor.config.ts` setzt kein `contentInset`: Den Abstand muss das CSS selbst halten. B1 bis B3 sind an Screenshots des Stands vor K3 bestätigt. Auf Gerät oder iOS-Simulator ist nichts davon geprüft.

## Stand B6 bis B8: behoben (2026-12-20, uncommittet)

`CI=true npm test -w e2e -- --project=iphone15 --grep "UI-Wächter"`: exit 0, 18 bestanden. Wächter unverändert. `npm test` (mit `npm run check`): exit 0; die übrigen iPhone-Tests: 53 bestanden, 76 übersprungen. Nur in Desktop-WebKit angesehen, nicht auf Gerät oder Simulator. Die Abschnitte unten beschreiben den Stand davor.

- **B6:** Die Kopfzeile kürzt mit „…“. Zusätzlich (Wunsch des Nutzers) brechen lange Zeilen jetzt um, behalten eine Zeilennummer und laufen auf ihrer Einrückung weiter; der Editor rollt nicht mehr waagrecht. Leerzeichen am Zeilenende (in Kursdateien, etwa `ALU` Zeile 31) nehmen außerhalb der Cursorzeile keinen Platz, sonst entstünde eine leere Umbruchzeile.
- **B7:** 10 px Luft über der ersten Zeile; die Trefferfläche liegt über den Nachbarzeilen (bei `Not` verdeckte Zeile 2 ihren unteren Rand).
- **B8:** Kein Messfehler. AX5 vor und nach dem Öffnen der Werkbank ergibt dasselbe: Die Zeilennummern waren 40,5 px groß in 24-px-Zeilen, weil `web/scripts/tokens.mjs` `code-gutter` in rem ausgab, obwohl `tokens.json` und `theme.md` sagen, dass er nicht wächst. Er ist jetzt 13 px / 24 px.

Offen, nicht geändert: Auch die Stufe `code` wird in rem ausgegeben, wächst also entgegen `theme.md` mit (betrifft `ui/code.tsx`, etwa Testskript und Vergleichsdatei im Menü der Werkbank).

## B1: Modal quer unter den Seitenrändern

`web/src/mobil/ebenen/ebene.module.css`: Das Modal steht mit festem Seitenabstand (`--abstand-4`), ohne `env(safe-area-inset-left/right)`.

| Zustand | Elemente | Schrift: Seite |
|---|---|---|
| `ebenen/modal/lang` | h2.titel „Eingangsbelegung und eigene Lö“ | Standard/AX5: links |
| `ebenen/modal/lang` | button.knopf „Done“ | Standard/AX5: rechts |
| `ebenen/modal/lang` | p.text „Deine Änderungen an diesem Chi“ | Standard: links; AX5: links, rechts |
| `ebenen/modal/offen` | h2.titel „Datei zurücksetzen?“ | Standard/AX5: links |
| `ebenen/modal/offen` | button.knopf „Cancel“ | Standard/AX5: rechts |
| `ebenen/modal/offen` | p.text „Deine Änderungen an diesem Chi“ | Standard: links; AX5: links, rechts |

## B2: Blatt quer unter den Seitenrändern

`web/src/mobil/ebenen/blatt.module.css` und `ebene.module.css`: kein seitlicher Abstand zur Safe Area. Das trifft auch die laufende Werkbank (ihr Fuß ist ein `DauerBlatt`), Bauteil-Blatt, Such-Blatt und Zeilenmenü.

| Zustand | Elemente | Schrift: Seite |
|---|---|---|
| `ebenen/blatt/dauer-gross` | h2.titel „Bauteil wählen“, p.text „Nand(a= , b= , out= );“ | Standard/AX5: links |
| `ebenen/blatt/dauer-klein` | h2.titel „Bauteil wählen“ | Standard/AX5: links |
| `ebenen/blatt/dauer-mittel` | h2.titel „Bauteil wählen“, p.text „Nand(a= , b= , out= );“ | Standard/AX5: links |
| `ebenen/blatt/lang` | h2.titel „Bauteil wählen“, p.text „1. Nand(a= , b= , out= );“, p.text „2. Nand(a= , b= , out= );“, p.text „3. Nand(a= , b= , out= );“, p.text „4. Nand(a= , b= , out= );“ | Standard/AX5: links |
| `ebenen/blatt/lang` | button.knopf „Done“ | Standard/AX5: rechts |
| `ebenen/blatt/lang` | p.text „10. Nand(a= , b= , out= );“, p.text „11. Nand(a= , b= , out= );“, p.text „5. Nand(a= , b= , out= );“, p.text „6. Nand(a= , b= , out= );“, p.text „7. Nand(a= , b= , out= );“, p.text „8. Nand(a= , b= , out= );“, p.text „9. Nand(a= , b= , out= );“ | Standard: links |
| `ebenen/blatt/offen` | h2.titel „Bauteil wählen“, p.text „Nand(a= , b= , out= );“ | Standard/AX5: links |
| `ebenen/blatt/offen` | button.knopf „Done“ | Standard/AX5: rechts |
| `werkbank/<Chip>` (laufende Werkbank, alle acht Chips gleich) | output.text „Not tested yet“ | Standard/AX5: links |
| `werkbank/<Chip>` (laufende Werkbank, alle acht Chips gleich) | button.knopf „Test“ | Standard: rechts |
| `werkbank/bauteil_blatt/offen` | h2.titel „Insert part“, h3.text „Built in“, p.text „✓ Test passed. Computation alw“ | Standard/AX5: links |
| `werkbank/bauteil_blatt/offen` | input.feld „Search parts“ | Standard/AX5: links, rechts |
| `werkbank/bauteil_blatt/offen` | button.knopf „Done“ | Standard/AX5: rechts |
| `werkbank/bauteil_blatt/offen` | h3.text „Chapter 1“, span.text „And“, span.text „Nand(a= , b= , out= );“, span.text „Nand“, span.text „Not(in= , out= );“, span.text „Not“ | Standard: links |
| `werkbank/bauteil_blatt/offen` | svg | Standard: rechts |
| `werkbank/such_blatt/offen` | h2.titel „Find and replace“, p.text „0 matches“ | Standard/AX5: links |
| `werkbank/such_blatt/offen` | input.feld „Find“, input.feld „Replace with“ | Standard/AX5: links, rechts |
| `werkbank/such_blatt/offen` | button.knopf „Done“ | Standard/AX5: rechts |
| `werkbank/such_blatt/offen` | button.knopf „Find next“ | Standard: links |
| `werkbank/werkbank/auftrag` | output.text „Not tested yet“ | Standard/AX5: links |
| `werkbank/werkbank/auftrag` | p.text „Exclusive-or gate: if ((a and “ | Standard: links |
| `werkbank/werkbank/auftrag` | button.knopf „Test“ | Standard: rechts |
| `werkbank/werkbank/gruen` | output.text „All 4 rows match ✓“ | Standard/AX5: links |
| `werkbank/werkbank/gruen` | button.knopf „Test“ | Standard: rechts |
| `werkbank/werkbank/laeuft` | button.knopf „a 0. Latch the inputs of row 2“, button.knopf „a 1. Latch the inputs of row 3“, span.name „a“ | AX5: links |
| `werkbank/werkbank/laeuft` | span.name „your out“ | AX5: links, rechts |
| `werkbank/werkbank/laeuft` | output.text „Testing … 2 of 4“ | Standard: links |
| `werkbank/werkbank/laeuft` | button.knopf „Stop“ | Standard: rechts |
| `werkbank/werkbank/leer` | output.text „Not tested yet“ | Standard/AX5: links |
| `werkbank/werkbank/leer` | button.knopf „Test“ | Standard: rechts |
| `werkbank/werkbank/pins` | output.text „Not tested yet“ | Standard/AX5: links |
| `werkbank/werkbank/pins` | button.knopf „Test“ | Standard: rechts |
| `werkbank/werkbank/rot` | button.knopf „a 0. Latch the inputs of row 1“, span.name „a“, span.name „your out“ | AX5: links |
| `werkbank/werkbank/rot` | output.text „Row 1 differs“ | Standard: links |
| `werkbank/werkbank/rot` | button.knopf „Test“ | Standard: rechts |
| `werkbank/werkbank/syntaxfehler` | output.text „Line 14: A “;” is missing here“ | Standard/AX5: links |
| `werkbank/werkbank/syntaxfehler` | button.knopf „Go to the error“ | Standard: rechts |
| `werkbank/zeilen_menue/offen` | h2.titel „Line 9“, span.text „Comment in or out“, span.text „Duplicate“, span.text „Move up“ | Standard/AX5: links |
| `werkbank/zeilen_menue/offen` | button.knopf „Done“ | Standard/AX5: rechts |
| `werkbank/zeilen_menue/offen` | span.text „Indent“, span.text „Move down“ | Standard: links |

## B3: Tastaturzeile quer unter den Seitenrändern

`web/src/mobil/ui/tastaturzeile.module.css`: kein seitlicher Abstand zur Safe Area. Die äußeren Tasten liegen in den 59 px.

| Zustand | Elemente | Schrift: Seite |
|---|---|---|
| `ui/tastaturzeile/mit-raendern-und-ueberlauf` | button.knopf „Bauteil einfügen“, span.symbol „+“ | Standard/AX5: links |
| `ui/tastaturzeile/mit-raendern-und-ueberlauf` | button.knopf „Tastatur schließen“, span.symbol „⌄“ | Standard/AX5: rechts |
| `ui/tastaturzeile/mit-raendern-und-ueberlauf` | button.knopf „()“ | Standard: links |
| `ui/tastaturzeile/nur-mitte` | button.knopf „()“ | Standard/AX5: links |
| `ui/tastaturzeile/nur-mitte` | button.knopf „=“ | Standard: links |
| `werkbank/tastaturzeile/mit-draehten` | button.taste „Part +“ | Standard/AX5: links |
| `werkbank/tastaturzeile/mit-draehten` | svg | Standard/AX5: links, rechts |
| `werkbank/tastaturzeile/mit-draehten` | button.taste „Hide keyboard“ | Standard/AX5: rechts |
| `werkbank/tastaturzeile/mit-draehten` | span.wort „Part“ | Standard: links |
| `werkbank/tastaturzeile/vorlage` | button.taste „Part +“ | Standard/AX5: links |
| `werkbank/tastaturzeile/vorlage` | svg | Standard/AX5: links, rechts |
| `werkbank/tastaturzeile/vorlage` | button.taste „Hide keyboard“ | Standard/AX5: rechts |
| `werkbank/tastaturzeile/vorlage` | span.wort „Part“ | Standard: links |

## B4: Fokus-Ansicht, Knopf quer am rechten Rand

`web/src/mobil/ui/bildschirm_fokus.module.css`: `.kapsel` steht mit `right: var(--abstand-4)` ohne `env(safe-area-inset-right)`; `.oben` ist genauso gebaut.

| Zustand | Elemente | Schrift: Seite |
|---|---|---|
| `ui/bildschirm_fokus/befund` | button.knopf „Fokus beenden“, svg | Standard/AX5: rechts |

## B5: `title=` in `ui/text.tsx` (Regel S17, nicht vom Wächter)

`web/src/mobil/ui/text.tsx` setzt bei gekürztem Text `title=`. Auf dem Touch-Gerät erscheint das nie, der gekürzte Rest ist nicht erreichbar. Die neue Regel S17 meldet die Stelle; sie ist mit `biome-ignore` und Verweis auf diese Datei stillgelegt. Beim Beheben den Kommentar entfernen.

## B6: Kopfkommentar-Zeile läuft quer über und ist abgeschnitten

Die eingeklappte Zeile „1–16 ▸ Header comment: …“ (`button.cm-header-comment`, gebaut in `web/src/shell/hdl_editor.ts`) bricht nicht um und kürzt nicht mit „…“. Hoch endet sie mitten im Wort am rechten Rand, und der Editor lässt sich quer schieben (bei `Computer` 579 px in 393 px), ohne als Rollfläche ausgewiesen zu sein. An einem Screenshot (`Computer`, hoch, hell) bestätigt.

| Lage und Schrift | Chips |
|---|---|
| hoch Standard | `ALU`, `RAM8`, `CPU`, `Computer` |
| hoch AX5 | `ALU`, `RAM8`, `CPU`, `Computer` |

## B7: Trefferfläche der Kopfkommentar-Zeile überlappt den Umschalter

Die Zeile ist die erste im Editor. Oben trifft ein Finger in ihrem 44-pt-Feld noch den Knopf „Text“ aus dem Umschalter Text/Schematic darüber. Die Mitte trifft die Zeile.

| Lage und Schrift | Chips |
|---|---|
| hoch Standard | alle acht |
| hoch AX5 | alle acht |
| quer Standard | alle acht |
| quer AX5 | alle acht |

## B8: Zeilennummern bei AX5 abgeschnitten

`div.cm-gutter` schneidet Zeilennummern oben oder unten ab. Nur gemessen, Ursache nicht untersucht und nicht am Bild geprüft: Möglich ist auch, dass der Editor nach dem Wechsel der Schriftgröße seine Höhen nicht neu misst (der Wächter stellt AX5 erst nach dem Öffnen ein).

| Lage und Schrift | Chips |
|---|---|
| hoch AX5 | alle acht |
| quer AX5 | alle acht |

## Von S16 begründet ausgenommen (kein Befund)

`visibility: hidden` bleibt an vier Stellen, weil keine eine sichtbare Lücke lässt: verdeckter Bildschirm (`ui/bildschirm_stapel.module.css`), Inhalt des Blatts in der kleinsten Stufe und Maßstab (`ebenen/blatt.module.css`), Messelement für `rem` (`theme/schrift.ts`).

## Nicht gemessen

- Senkrecht weggeschnittene Inhalte, die weder Text noch Bedienelement sind (`canvas`, `img`, `svg`), meldet der Wächter nicht. Für den Bildschirm aus H5 braucht er dafür eine eigene Prüfung.
- Die laufende Werkbank misst der Wächter je Chip nur in ihrer ersten Ansicht. Test-, Fehler- und Pin-Zustände deckt er über die Katalog-Zustände `werkbank/…` ab.
- Die Unterkante der Tastaturzeile: In der App sitzt sie über der Tastatur, die es im Browser nicht gibt. Unten ist sie deshalb ausgenommen.

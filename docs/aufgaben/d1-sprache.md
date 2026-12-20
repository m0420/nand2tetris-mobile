# D1 Sprache: getrennte Texte, hervorgehobene Code-Namen und Fachbegriffe, Deutsch und Englisch

Teil von [00-ueberblick.md](00-ueberblick.md). Startet nach K3 (`mobile/design-politur`), sonst fehlen die Werkbank-Texte. Stufe 1 sollte vor den Kapitel-Manifesten 2 bis 12 liegen, damit neue Texte gleich richtig geschrieben werden. Alle Pfade und Befehle ab `integration/` (Zweig `mobile/main`).

## Ausgangslage (geprüft am 2026-12-20)

- **Texte sind schon vom Code getrennt:** Lingui-Makros (`t`, `msg`, `<Trans>`), Quelle Englisch, Regel S14 verbietet Textliterale in JSX. Es braucht kein zweites Textsystem.
- Es gibt kein Deutsch. `web/src/.gitignore` schließt `locales/` aus.
- `web/src/App.tsx` schreibt `en` nach `/locale`, wenn die Datei fehlt. Jede bestehende Installation hat also `en` gespeichert, ohne dass jemand gewählt hat.
- `navigator.language` geht ungekürzt an `i18n.activate`; `de-DE` träfe keinen Katalog `de`.
- Hervorgehoben wird nur im Editor (`tok-*` in `web/src/shell/editor.scss`). Fließtext wie „out is the opposite of in.“ ist einfarbig.

## Ziel

1. Im Fließtext sehen Code-Namen aus wie im Editor, Fachbegriffe sind halbfett.
2. Die Oberfläche spricht Deutsch, wenn das iPhone auf Deutsch steht, sonst Englisch. Vorlagen, Testdateien und Anleitungen bleiben Englisch.

## Gestaltung

### Stufe 1: Markierung

- **Code-Namen stehen in Backticks, direkt im Text:** ``msg({ message: "`out` is the opposite of `in`." })``. Markiert wird, was so in einer Datei stehen könnte: Pins, Drähte, Chipnamen, Schlüsselwörter, Signalwerte, Zeichen wie `;`. Nicht markiert: Anzahlen („16 bits“) und Produktnamen („NAND flash“).
- **Fachbegriffe stehen in Sternchen:** `This is not a *pin* of this part.` Liste: Chip, Pin, Bus, Gate, HDL, Test Script, Compare File, jeweils auch im Plural. Jedes Vorkommen wird markiert. In zusammengesetzten Wörtern steht nur der Begriff in Sternchen (`*Chip*-Name`). Die Liste wird hier erweitert, nicht im Code.
- Im Deutschen bleiben die Begriffe wie im Kurs; nur `Gate` heißt `Gatter`.
- **Nie automatisch per Wortliste.** `in` ist Pin und deutsche Präposition, `a` ist Pin und englischer Artikel, `Not`, `And`, `Or` sind Chips und Wörter.
- Neu `web/src/mobil/ui/markiert.tsx`:
  - `zerlege(text)` liefert Stücke `{ text, art? }`. Rein, ohne React.
  - `markiert(text)` rendert sie als Inline-`<code>`, ohne Silbentrennung. Aufruf: `<Text als="p">{markiert(i18n._(fakt))}</Text>`.
- Fachbegriffe rendern als `<b>` in Tinte, halbfett, in der Schrift des Fließtexts. Die Art eines Code-Namens folgt aus dem Inhalt, Farben wie in `kapitel-1.md` 2.1:

| Inhalt | Darstellung |
|---|---|
| in `HdlLanguage.keywords` | Tinte, halbfett |
| in `HdlLanguage.chips` | Blau |
| Zahl, Bereich, `true`, `false` | Gold |
| alles andere (Pins, Drähte, Zeichen) | Tinte, Mono |

- Anzeigestellen: `grundstein_blatt.tsx`, `vorschau.tsx`, Willkommenskarte in `platine.tsx`, Auftrag und Befund der Werkbank. Die Randnotiz in `shell/hdl_editor.ts` ist reines DOM und nutzt `zerlege`.
- `fehlertexte.ts`: `“{pin}”` wird zu `` `{pin}` ``. Das Muster steht schon in `kapitel-1.md` („Hier fehlt ein `;`“).
- Der Auftrag der Werkbank zeigt `manifest.auftrag[chip]` (übersetzbar, markiert). Der Kopfkommentar aus `projects/` bleibt nur Rückfall für Chips ohne Manifest-Text.

### Stufe 2: Deutsch

- Locale `de` in `web/lingui.config.ts`, Ausweichsprache `en`. `web/src/.gitignore` so ändern, dass `locales/de/messages.po` versioniert wird.
- Deutsche Wortlaute kommen aus den Design-Dokumenten und den `de:`-Kommentaren in `fehlertexte.ts`. Backticks bleiben unverändert; die Wörter darin werden nie übersetzt. Die Sternchen stehen um denselben Begriff wie in der Quelle.
- Neu `web/src/sprache.ts`: eine Stelle bestimmt die Locale. Gespeicherte Wahl, sonst `de*` → `de`, alles andere → `en`. Sie setzt auch `document.documentElement.lang`, sonst trennt WebKit deutsche Wörter nach englischen Regeln.
- Die Wahl liegt in `/sprache` und wird nur beim Wählen geschrieben. Das alte `/locale` wird nicht mehr gelesen.
- `mobil/ich/einstellungen.tsx`: `Gerätesprache` | `Deutsch` | `English`.
- `web/ios/App/App/Info.plist`: `CFBundleLocalizations` mit `en` und `de`. Vermutlich meldet die WebView sonst auch auf deutschen Geräten Englisch; im Simulator prüfen.

### Doku

`DEVELOPMENT.md`, Abschnitt Internationalization: Regeln für Backticks und Sternchen, Locale `de` und `sprache.ts` eintragen. Die Angaben zu `shell/settings.tsx` und „no language picker“ sind dann überholt.

## Nicht-Ziele

- Keine Übersetzung von `components`, `simulator`, Vorlagen, Testdateien oder PDFs.
- Keine Markierung in Knöpfen, Titeln und Tabs.
- Kein Markdown-Parser über die zwei Zeichen hinaus, keine antippbaren Begriffe, kein Glossar.
- Die alte Web-IDE bleibt unberührt.

## Abnahmekriterien

1. `zerlege` erkennt Text, Schlüsselwort, Chip, Wert, Pin und Fachbegriff; ein einzelnes Zeichen und ein `*` zwischen Backticks bleiben Text.
   Prüfung: `npm test -w web -- markiert` → exit 0.
2. Der deutsche Katalog ist vollständig. Jede Übersetzung enthält dieselben Backtick-Inhalte wie die Quelle, gleich oft, und gleich viele Sternchen-Paare. Der Test liest auch Meldungen aus `.ts`-Dateien (bisher nur `.tsx`).
   Prüfung: `npm test -w web -- locales` → exit 0.
3. Ohne Wahl gilt die Gerätesprache; ein altes `/locale` mit `en` ändert daran nichts.
   Prüfung: `npm test -w web -- sprache` → exit 0.
4. Am iPhone 15 mit `de-DE` heißt der erste Tab „Bauen“, mit `en-US` „Build“. Im Grundstein-Blatt stehen Code-Namen als `<code>` und Fachbegriffe als `<b>`, und weder Backtick noch Sternchen ist sichtbar.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Sprache"` → exit 0.
5. Die deutsche Katalogdatei ist versioniert.
   Prüfung: `git ls-files web/src/locales/de/messages.po` → eine Zeile.
6. Die installierte App folgt im Simulator der Sprache des Geräts.
   Prüfung: Sichtprüfung im iOS-Simulator, einmal Deutsch, einmal Englisch.
7. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

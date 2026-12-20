# Tastenkürzel: Bestand und Ersatz

Die App kennt auf dem iPhone keine Tastenkürzel. Jede Funktion, die heute nur über eine Taste erreichbar ist, bekommt einen Knopf, eine Geste oder eine Einstellung. Diese Datei listet jede Stelle im Repository, an der Tastendrücke etwas auslösen, und sagt, was an ihre Stelle tritt.

Stand: Zweig `mobile/design-k1`, Basis `19d8506`. Gesucht wurde in `web/src`, `components/src`, `simulator/src` und `extension/` nach `keydown`, `keyup`, `onKey*`, `keymap`, `Keymap`, `showModal`, `quickSuggestions`, `addCommand` und `accessKey`. `simulator/` hat keine Treffer.

Regel für alle Einträge: Eine Bluetooth-Tastatur am iPhone darf tippen, löschen, den Cursor bewegen und einen Zeilenumbruch einfügen. Diese Grundfunktionen liefert iOS selbst. Alles darüber hinaus gibt es nur als sichtbares Bedienelement.

## 1. Eigene Tastenbehandlung der App

| # | Fundstelle | Was heute passiert | Ersatz auf dem iPhone | Wo im Design |
|---|---|---|---|---|
| 1 | `components/src/runbar.tsx:54-64` | Jeder `keydown` und `keyup` im Fenster nimmt dem Start-Stopp-Knopf den Fokus, damit die Leertaste ihn nicht erneut auslöst. | Fällt weg. Ohne Tastatur-Fokus auf Knöpfen gibt es das Problem nicht. Der Lauf startet und stoppt mit einem Knopf in der Laufleiste (ab Kapitel 3). | [informationsarchitektur.md](informationsarchitektur.md), Werkzeugkasten |
| 2 | `components/src/chips/keyboard.tsx:45-56` (`keyPressToHackCharacter`), `:78-94` (`onKeyDown`), `:96-125` (`onKeyUp`), `:127-132` (Fenster-Listener) | Die physische Tastatur speist die Hack-Tastatur (Adresse 24576), solange der Schalter „Keyboard“ an ist. | **Bildschirm-Tastatur als Blatt** „Hack-Tastatur“: Tasten halten heißt gedrückt, loslassen schreibt 0. Eine Zeile mit Sondertasten (↵, ⌫, ←, →, ↑, ↓, Esc, F1–F12 hinter „Mehr“). Haptik `light` beim Drücken. Die iOS-Tastatur öffnet sich dafür nie. **Entschieden:** Das Blatt ist niedrig und nicht modal. Der Hack-Bildschirm bleibt darüber sichtbar und läuft weiter; ein Tipp daneben schließt nicht, nur „Fertig“ oder der Griff. Die Ebenen sind ABC, 123, #+= und „Mehr“, damit alles ohne Scrollen passt. | Kapitel 5 (CPU), Werkzeugkasten › CPU-Emulator; Umsetzung in [umsetzung.md](umsetzung.md), Aufgabe K-6 |
| 3 | `components/src/chips/memory.tsx:334` | Enter im Adressfeld springt zur Adresse. Daneben steht schon ein Knopf mit `onClick={jumpTo}`. | Feld mit `inputmode="numeric"` und `enterkeyhint="go"`; die Taste „Los“ der iOS-Tastatur springt. Der vorhandene Knopf bleibt, heißt „Springen“ und ist 44 pt hoch. | Werkzeugkasten, Speicheransicht |
| 4 | `web/src/pico/inline_edit.tsx:62-63` | Enter bestätigt die Inline-Bearbeitung. | 1-Bit-Werte: **Antippen schaltet um**, keine Bearbeitung. 16-Bit-Werte: Blatt mit einer **Bitzeile** (16 Schalter) und einem Zahlenfeld (`inputmode="numeric"`, `enterkeyhint="done"`), „Fertig“ bestätigt, Verlassen des Felds bestätigt ebenfalls. | [kapitel-1.md](kapitel-1.md), Blatt-Reiter „Pins“; ab Kapitel 2 Bitzeile |
| 5 | `components/src/inline_edit.tsx:69-70` | Wie Nr. 4, im geteilten Paket. | Wie Nr. 4. | wie Nr. 4 |
| 6 | `web/src/pages/chip.tsx:350` | `onKeyDown={evalIfCan}`: Jede Taste auf dem fokussierten Eval-Knopf wertet aus. | **Auswertung nach jeder Pin-Änderung** von selbst, wie im Prototyp (Reiter „Pins“, Schalter im Schaltplan). Ab Kapitel 3 kommt ein Knopf „Takt“ dazu. Der Eval-Knopf entfällt. | [kapitel-1.md](kapitel-1.md), Abschnitt Signalfluss |
| – | `web/src/pages/chip.tsx:275` | `<div tabIndex={0}>HDL</div>` macht eine Überschrift fokussierbar. Kein Kürzel. | Fällt mit der alten Panel-Oberfläche weg. Die Werkbank hat eine echte Navigationsleiste mit Titel. | – |

## 2. Editor-Tastenbelegungen

### CodeMirror (iPhone-Editor)

`web/src/shell/CodeMirror.tsx:169` lädt `keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab])` aus `@codemirror/commands` 6.11.2. Das sind gut 50 Bindungen. Sie wirken nur mit Hardware-Tastatur. Auf dem iPhone entfallen sie alle, bis auf zwei:

- **Enter → `insertNewlineAndIndent`** und **Backspace → `deleteCharBackward`** bleiben. CodeMirror leitet auf iOS die Tasten Enter und Backspace der Bildschirmtastatur über die Keymap. Ohne diese zwei Bindungen fehlt nach Return die Einrückung.
- `indentWithTab` entfällt auch aus Gründen der Zugänglichkeit: Mit einer Hardware-Tastatur fängt es Tab ab und lässt den Fokus nicht aus dem Editor.

| Bindungen (Auswahl, alle aus `defaultKeymap`, `historyKeymap`, `indentWithTab`) | Funktion | Ersatz |
|---|---|---|
| `Mod-z`, `Mod-y`, `Mod-Shift-z`, `Mod-u` | Rückgängig, Wiederholen, Auswahl zurück | **↶ ↷ in der Tastaturzeile**; im Schaltplan in der Werkzeugleiste. Beides teilt eine Historie (Text ist die Quelle). |
| `Tab`, `Mod-]` | Einrücken | **⇥ in der Tastaturzeile** |
| `Shift-Tab`, `Mod-[` | Ausrücken | **Langer Druck auf ⇥** rückt aus; außerdem im Zeilenmenü |
| `Mod-Alt-\` | Auswahl neu einrücken | Entfällt; Return rückt selbst ein |
| `Alt-ArrowUp/Down` | Zeile verschieben | **Zeilenmenü** (langer Druck auf die Zeilennummer): „Nach oben“, „Nach unten“, oder die Zeile ziehen |
| `Shift-Alt-ArrowUp/Down` | Zeile kopieren | Zeilenmenü: „Duplizieren“ |
| `Shift-Mod-k` | Zeile löschen | Zeilenmenü: „Zeile löschen“ |
| `Mod-/`, `Alt-A` | Kommentar umschalten | Zeilenmenü: „Auskommentieren“ |
| `Mod-Enter`, `Ctrl-o` | Leerzeile einfügen, Zeile teilen | Return |
| `Mod-Alt-ArrowUp/Down` | weiterer Cursor | Entfällt. Mehrfach-Cursor passen nicht zum Daumen. |
| `Mod-i`, `Shift-Mod-\` | Syntaxeltern wählen, passende Klammer | Entfällt |
| `Mod-a` | Alles auswählen | iOS-Kontextmenü „Alle auswählen“ |
| Pfeile, `Home`, `End`, `PageUp/Down`, `Mod-Home/End`, `Ctrl-a/e/b/f/n/p/v` | Cursor bewegen | **iOS-eigen**: tippen, Lupe, Leertaste lange drücken als Trackpad. Eine Hardware-Tastatur bewegt den Cursor weiter, weil der WebView das selbst tut. |
| `Ctrl-d`, `Ctrl-h`, `Ctrl-k`, `Ctrl-t`, `Ctrl-Alt-h`, `Mod-Backspace`, `Mod-Delete` | Löschvarianten, Zeichen tauschen | ⌫ der iOS-Tastatur (gedrückt halten löscht wortweise) |
| `Escape` | Auswahl vereinfachen | Tippen ins Leere |
| `Alt-l`, `Alt-u`, `Ctrl-m` (Tab-Fokus-Modus) | Zeile wählen, Auswahl zurück, Tab-Fokus umschalten | Zeilennummer antippen wählt die Zeile; Tab-Fokus-Modus entfällt mit `indentWithTab` |

Die vorhandene Symbolleiste `web/src/shell/symbolbar.tsx` hat schon „Indent“, „Undo“ und „Redo“ (`:76-78`) und „Part +“ (`:103-104`). Die Tastaturzeile aus [kapitel-1.md](kapitel-1.md) ersetzt sie: gleiche Funktionen, dazu Pin- und Leitungsnamen, ▶ und das feste „⌄“.

### Monaco (heute Desktop)

`web/src/shell/editor.tsx:124` lädt Monaco nur, wenn kein Touch-Gerät vorliegt (`web/src/shell/touch.ts:2`). Auf dem iPhone ist Monaco also nie aktiv. Monaco bringt seine eigene, sehr große Kürzelliste mit (Befehlspalette F1, Suchen, Mehrfach-Cursor und so weiter); sie ist im Repository nicht konfiguriert und wird hier nicht einzeln gelistet.

- **Entscheidung:** Die Mobil-App lädt Monaco gar nicht mehr (siehe [umsetzung.md](umsetzung.md), K-2). Damit fallen alle Monaco-Kürzel weg.
- **Lernschutz:** `web/src/shell/Monaco.tsx:172-174` schaltet `quickSuggestions` ein. Das schlägt beim Tippen Wörter vor und widerspricht der Regel „keine Autovervollständigung“. In der Mobil-App gibt es keinen Vorschlagsmechanismus; die Namen in der Tastaturzeile stehen in fester Reihenfolge und hängen nicht vom Cursor ab.

## 3. Dialoge und Browser-Standardverhalten

| Fundstelle | Was heute passiert | Ersatz |
|---|---|---|
| `web/src/shell/part_picker.tsx:60` (`showModal()`) mit `:78` | Modaler Dialog; Escape schließt ihn. | Bauteil-Blatt: **nach unten wischen** oder **„Abbrechen“** schließt. |
| `web/src/shell/settings.tsx:106, 138, 188, 213, 253` | `<dialog open>` ohne `showModal`: Escape tut nichts. Kein Kürzel. | Werden iOS-Blätter bzw. Bestätigungsdialoge mit sichtbaren Knöpfen; Wischen nach unten schließt Blätter, nie Bestätigungen. |
| `web/src/shell/settings_files.tsx:111, 173` | wie oben | wie oben |
| `web/src/shell/file_select.tsx:255` | wie oben | Dateiauswahl über `pickFiles` aus `web/src/platform.ts` (iOS-Dokumentenauswahl) |
| `web/src/pages/compiler.tsx:371` | wie oben | Kapitel 10/11, wie oben |

## 4. Außerhalb des Umfangs

| Fundstelle | Grund |
|---|---|
| `extension/views/hdl/src/App.tsx:94` (`onKeyDown={actions.eval}`) | VS-Code-Erweiterung, nicht Teil der iPhone-App. Bleibt unverändert. |
| `extension/package.json` | Enthält keine `keybindings`. |

## 5. Prüfung

Nach der Umsetzung (Aufgabe K-2 in [umsetzung.md](umsetzung.md)) darf diese Suche im Mobil-Code nur noch die zwei erlaubten CodeMirror-Bindungen und die außerhalb des Umfangs liegende Erweiterung finden:

```bash
grep -rnE "keydown|keyup|onKey(Down|Up|Press)|defaultKeymap|historyKeymap|indentWithTab|showModal|quickSuggestions" web/src components/src --include=*.ts --include=*.tsx | grep -v "\.test\."
```

# nand2tetris mobil: iOS 27 und iPhone 15

Masterplan für die agentische Portierung und das Polishing der Web-IDE. Jede Aufgabe hat ihre eigene Datei in diesem Ordner mit Ziel, Dateien, Nicht-Zielen und Abnahmekriterien samt Prüfbefehl.

## Ziel

Eine iPhone-App, mit der man die nand2tetris-Projekte 1 bis 12 bequem am Handy bearbeitet: tippen, testen, verstehen. Die App nimmt die Mühe der Bedienung ab, aber nicht das Denken. Fortschritt fühlt sich gut an, weil er an echte Leistung gekoppelt ist (bestandene Tests, gebaute Chips), nicht an App-Öffnungen.

Zielgerät: iPhone 15 (393 × 852 pt, Dynamic Island, 60 Hz, A16, Taptic Engine), iOS 27, Hochformat zuerst, Querformat als Zwei-Spalten-Ansicht.

## Ausgangslage (Stand 2026-12-19)

- `web-ide` ist ein Klon von `nand2tetris/web-ide` (MIT, Version 2026.46.1): npm-Monorepo, React 19, Vite 8, Monaco, Pico CSS, Lingui, PWA mit Service Worker.
- Die Seiten (`web/src/pages/*.tsx`) sind Desktop-Grids mit drei Panels. Unter 1074 px stapeln sie sich nur untereinander; einen echten Handy-Modus gibt es nicht.
- Monaco ist auf Touch-Geräten schwach (Auswahl, Cursor, iOS-Tastatur). `web/src/shell/editor.tsx` hat schon einen Textarea-Fallback, also einen Umschaltpunkt.
- Dateien liegen im `localStorage`-Dateisystem aus `components/src/stores/base.context.ts`. Ordnerzugriff (`showDirectoryPicker`) gibt es in WebKit nicht.
- `web/src/tracking.tsx` schickt Google-Analytics-Ereignisse. In einer App-Store-App müsste das offengelegt werden.
- E2E-Tests laufen nur mit Chromium (`e2e/playwright.config.ts`).
- Lokal: Xcode 27.2, Node 26, Simulator-Typ iPhone 15 vorhanden, installierte Laufzeit nur iOS 26.3.

## Leitregel: Lernschutz

Die App senkt die Reibung der Mechanik und nie die der Denkarbeit. Jede Aufgabe hält sich daran, der Prüfer prüft es mit.

| Erlaubt (Mechanik) | Verboten (Denkarbeit) |
|---|---|
| Symbolleiste über der Tastatur (`( ) ; = , [ ] ..`) | Lösungen, Teillösungen, Beispielverdrahtungen |
| Einfügen einer Bauteil-Signatur, z. B. `Nand(a= , b= , out= );` mit leeren Anschlüssen | Vorschläge, welches Bauteil oder welches Signal passt |
| Fehlermeldung mit Zeile, Sprung dorthin | Auto-Fix |
| Erste abweichende Testzeile hervorheben, Soll/Ist nebeneinander | KI-Erklärungen zum eigenen Chip |
| Spezifikation, Wahrheitstabelle, Video zur Einheit | Freischalten der Builtin-Lösung als Ersatz für die eigene |

Die Builtin-Chips bleiben, wie sie sind: zum Ausprobieren der Schnittstelle, nicht als Abkürzung.

## Architekturentscheidung

**Empfohlen: Capacitor-Hülle um den bestehenden Web-Build.** Der Simulator, die Stores und die Seiten bleiben TypeScript und werden mit der Web-Version geteilt. Capacitor liefert die iOS-Teile, die im Web fehlen oder unzuverlässig sind: Haptik, Teilen-Blatt, Dateien-App, dauerhafter Speicher ohne Safari-Räumung, App-Symbol, Startbildschirm.

Verworfen:
- **Nur PWA:** Safari bietet keine Vibration und kann Speicher nicht genutzter Web-Apps räumen. Das gefährdet die gespeicherten Lösungen. Bleibt als Nebenprodukt erhalten, weil der Web-Build unverändert weiterläuft.
- **Eigene SwiftUI-Hülle mit WKWebView:** Haptik, Teilen und Dateizugriff müssten selbst gebaut werden. Das ist mehr eigener Code als die Abhängigkeit kostet.
- **Native Neuschreibung:** Doppelte Simulator-Logik, kein Mehrwert für das Ziel.

Regeln für die Hülle:
- Ein Build-Ziel `build:ios` mit `base: "./"` und `HashRouter` oder `basename` passend zum Capacitor-Schema. Der Web-Build bleibt unverändert.
- Kein Service Worker in der App (WKWebView unterstützt ihn dort nicht sinnvoll, Capacitor liefert offline).
- Kein Tracking in der App.
- Plattform-Unterschiede an einer Stelle: `web/src/platform.ts` (`isNative`, `haptic()`, `share()`, `pickFile()`), mit Web-Fallback. Seiten rufen nur diese Funktionen auf.

## Entscheidungen (mit dir geklärt am 2026-12-19)

| Frage | Entscheidung | Folge |
|---|---|---|
| Vertrieb | Nur für dich, unsigniertes `.ipa`, du signierst mit deinem Distribution-Zertifikat | C2 baut nur das `.ipa`; kein App Store, Name „Nand2Tetris“ bleibt |
| Videos | Eigene Videodateien | B3 liest sie aus dem Dokumentenordner, nichts wird eingebettet oder gepackt |
| Sprache | Deutsch und Englisch nach Gerätesprache | neue Aufgabe D1 |
| Belohnung | Spielerisch mit Serien, ohne Strafe | B1 mit Serie, Überbrückungstag pro Woche, Abzeichen, Wochenrückblick |
| Navigation | Nach Projekten | Tab-Leiste `Projekte | Werkstatt | Lernen | Mehr` (A2) |
| Freischalten | Alles offen, neutraler Hinweis | keine Sperren (A2, B1) |
| Hülle | Capacitor (Empfehlung, oben begründet) | A1 |
| Touch-Editor | CodeMirror 6 auf Touch-Geräten, Monaco bleibt auf dem Desktop | A3 |

## Nur Mobil (entschieden 2026-12-20)

Desktop ist egal. Keine Desktop-Tests (kein `--project=chromium`), keine Desktop-Kriterien in Aufgaben oder Prüfungen, Desktop-Fehlschläge werden nicht behoben. Desktop-Kriterien in den Aufgabendateien (z. B. A2 Kriterium 7, A3 Kriterium 7) entfallen. Es zählen `npm run check`, `npm test` und `--project=iphone15`.

Screenshots und Bilder sehen Sessions und Prüfer selbst mit dem Read-Tool an, nicht über `agy` (entschieden 2026-12-20; ersetzt hier die globale Regel).

## Aufgaben und Reihenfolge

| Datei | Aufgabe | Hängt ab von | Modell |
|---|---|---|---|
| `a0-basis.md` | Basis: Zweig, iPhone-15-Testprofil, Ist-Screenshots | – | Haiku |
| `a1-ios-huelle.md` | Capacitor-Hülle, Offline, Safe Areas, `platform.ts` | A0 | Sonnet |
| `a2-mobil-layout.md` | Projekt-Navigation, Panel-Umschalter, Daumen-Laufleiste | A0 | Sonnet |
| `a3-mobil-editor.md` | Touch-Editor mit Symbolleiste und `Teil +` | A0 | Sonnet |
| `a4-dateien.md` | Spiegel in der Dateien-App, Sicherung, Import, Teilen | A1 | Sonnet |
| `b1-fortschritt.md` | Chip-Status, Bauplan, Serie, Abzeichen, Wochenrückblick | A2 | Sonnet |
| `b2-feedback.md` | Haptik, gestaffeltes Grün, Abschluss-Karte | A1, A2, Ereignisse aus B1 | Sonnet |
| `b3-lernen.md` | Spezifikation und eigene Videos mit Bild-in-Bild | A2, A4, Videoliste | Sonnet |
| `d1-sprache.md` | Deutsch und Englisch nach Gerätesprache | A2, B1, B2 | Sonnet |
| `c1-a11y-leistung.md` | VoiceOver, Textgröße, Kontrast, Bildrate, Akku | B1, B2 | Sonnet |
| `c2-ipa.md` | Unsigniertes `.ipa` zum Selbstsignieren | alle | Haiku |
| `t1-trainer.md` | Üben: Logik, Wahrheitstabellen (Kap. 1), Arithmetik (Kap. 2); in T1a/T1b/T1c | T1a –; T1b T1a (+ K3 für HDL-Modus); T1c T1b | Sonnet |

Wellen, die parallel laufen können (getrennte Dateien):

1. A0 allein.
2. A1, A2, A3 parallel.
3. A4 und B1 parallel; B2 startet, sobald B1 seine Ereignis-Schnittstelle (`progress.store.ts`) festgelegt hat, und arbeitet sonst in eigenen Dateien.
4. B3 (sobald die Videoliste da ist), D1 und C1 parallel. D1 und C1 berühren beide Texte in `.tsx`-Dateien: C1 nur `aria-label`, D1 nur Katalog und `settings.tsx`; bei Überschneidung läuft D1 nach C1.
5. C2.

## Ablauf je Aufgabe

1. **Umsetzer** (eigene Session im Worktree, Zweig `mobile/<aufgabe>`): liest die Aufgabendatei und `web-ide/AGENTS.md`, setzt um, ändert die Kriterien nicht.
2. Erst wenn `npm run check` und die genannten Tests grün sind: **Prüfer** `evaluator` mit dem Pfad der Aufgabendatei. Er prüft auch die Lernschutz-Regel.
3. Bei FAIL geht der Befund an denselben Umsetzer zurück. Bei PASS: Zusammenführen in `mobile` nach Freigabe durch dich.
4. Sichtprüfung im iOS-Simulator (iPhone 15) nach jeder Welle, mit Screenshots.

## Noch offen

1. **Videoliste** (blockiert B3): Dateinamen deiner Videos und welche Einheit bzw. welches Projekt sie abdecken; zwei Beispiele reichen für das Namensmuster.
2. **Bundle-ID** (vor C2): die ID aus deinem Provisioning-Profil. Bis dahin gilt `local.nand2tetris.mobile`.
3. **iOS-27-Simulator:** Installiert ist nur iOS 26.3. Für Prüfungen unter iOS 27: `xcodebuild -downloadPlatform iOS` (mehrere GB). Bis dahin prüfen die Aufgaben gegen iOS 26.3; die Mindestversion der App bleibt iOS 26.
4. **Fork:** Die Arbeit liegt auf dem lokalen Zweig `mobile` im Klon von `nand2tetris/web-ide`. Ein eigener GitHub-Fork ist erst für Beiträge zurück nötig (Handy-Layout und Touch-Editor kämen dafür in Frage).

## Rechtliches, kurz

`web-ide` und `projects` stehen unter MIT. Für die Eigeninstallation reicht das. Die Videos sind deine Dateien und bleiben auf deinem Gerät. Würde die App je verteilt, wären Name und Videos neu zu klären.

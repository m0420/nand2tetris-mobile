# Nachbesserung nach dem ersten Gerätetest (N1–N4)

Stand 2026-12-20, nach Welle C (`3047376`). Der Nutzer hat die App auf dem iPhone ausprobiert und vier Bereiche als unbrauchbar oder schwach gemeldet. Die Ursachen sind im Code eingegrenzt (Diagnose durch vier Lese-Agenten, Fundstellen unten). Diese Datei ist der Auftrag für die Umsetzer und der Maßstab für den Prüfer.

Gemeinsamer Anspruch: Die App muss sich wie eine native iPhone-App anfühlen. Nichts springt, blitzt oder tanzt, was die Person nicht selbst bewegt hat. Jede Berührung bekommt eine sichtbare Antwort.

## Befunde des Nutzers

1. **Schaltplan:** Verschiebt man ein Bauteil, das nichts berührt, tanzen die Leitungen, und das Layout verrutscht. Neue Teile erscheinen an zufälliger Stelle. Tippen auf ein Bauteil bewirkt nichts. Tippen und dann Ziehen markiert die Seite wie Text. Kein Feedback beim Verschieben, kein schnelles Löschen. Wirkt nicht griffig und nicht nativ.
2. **Texteditor:** Keine Autovervollständigung, keine Chipauswahl beim Tippen, die Live-Fehlerprüfung meldet dauernd Falsches, der ausklappbare Kopfkommentar fällt nicht auf.
3. **Blitze:** Beim Wechsel zwischen Menüs oft helle Blitze, die alte Seite ist ein paar Millisekunden zu sehen, Animationen wirken hektisch. „Nicht für Epileptiker geeignet.“
4. **Nand-Spickzettel (Kapitel 0):** nett, aber zu wenig handlich. Oben soll der Chip als Symbol stehen, Eingänge links und Ausgang rechts mit Leitungen verbunden, im Stil des Schaltplans. Ein Tipp auf eine Zeile der Wahrheitstabelle soll sich oben im Chip spiegeln. Eigene Layout-Tokens statt Einheitsbrei.

## Wellen

| Welle | Aufgaben | Hängt ab von |
|---|---|---|
| D | N1 Schaltplan · N2 Editor · N3 Ruhige Übergänge | – |
| E | N4 Spickzettel | N1 (`ui/schaltbild`), N3 (Regeln und Tokens) |

Alle drei Aufgaben der Welle D arbeiten im gemeinsamen Ordner `integration/`. Deshalb gilt die Dateihoheit unten streng. Wer eine Datei einer anderen Aufgabe braucht, schreibt eine Notiz in den Notizordner und fasst sie nicht an.

| Datei oder Ordner | gehört |
|---|---|
| `web/src/mobil/werkbank/schaltplan/**`, `web/src/mobil/ui/schaltbild.*`, `e2e/tests/mobile/schaltplan.spec.ts` | N1 |
| `web/src/shell/CodeMirror.tsx`, `shell/hdl_editor.ts`, `shell/editor.scss`, `shell/part_picker.ts`, `web/src/languages/**`, `web/src/mobil/werkbank/{werkbank.tsx,tastaturzeile.tsx,bauteil_blatt.tsx,befund.ts,fehlertexte.ts}`, neu `e2e/tests/mobile/editor.spec.ts` | N2 |
| `web/index.html`, `web/public/root.css`, `web/src/App.tsx`, `web/capacitor.config.ts`, `web/ios/App/App/Base.lproj/LaunchScreen.storyboard` und Asset-Farben, `web/src/mobil/ui/{bildschirm_stapel.tsx,bildschirm.module.css,grund.css,toast.module.css}`, `web/src/mobil/ebenen/**`, `web/src/shell/{altes_werkzeug.tsx,pico_blatt.ts,celebration.tsx,feedback.scss}`, `web/public/pico_ebene.css`, `web/src/pico/pico.scss`, `docs/design/theme.md`, `docs/design/tokens.json` und die daraus erzeugten Token-Dateien, neu `e2e/tests/mobile/ruhe.spec.ts` | N3 |

Gemeinsam für jede Aufgabe:
- **Lernschutz** (siehe `h-hardware-simulator.md`, Abschnitt „Prüfer“): Die App nimmt mechanische Arbeit ab, nie das Denken. Kein Vorschlag einer Verbindung, kein Name nach `=`, den die Person nicht selbst geschrieben hat.
- **UI-Wächter grün** (`CI=true npm test -w e2e -- --project=iphone15 --grep "UI-Wächter"` → exit 0). Für jede neue Ansicht gibt es einen Zustand im Katalog (`*.zustaende.tsx`).
- **Texte** nach der Regel in `DEVELOPMENT.md` („Adding a string“): Code-Namen in Backticks, Kursbegriffe in Sternchen, Anzeige über `markiert()`.
- **Sichtprüfung im iOS-Simulator (iPhone 15)** durch den Umsetzer, mit Screenshots, die er selbst ansieht. Hell und Dunkel. Das ist diesmal Pflicht, weil alle Befunde vom Gefühl am Gerät kommen.
- **E2E** immer mit `CI=true` und vorher `lsof -nP -iTCP:5173 -sTCP:LISTEN` prüfen. Ist 5173 belegt, warten oder in einer Kopie laufen lassen. Nie `--project=chromium`.
- **Validierung:** `npm run check` → exit 0, `npm test` → exit 0. Nichts committen.

## N1 Schaltplan: stabil, griffig, nativ

**Ziel.** Der Schaltplan bewegt nur, was die Person bewegt. Tippen wählt aus, Ziehen fühlt sich an wie das Verschieben eines App-Symbols, Löschen ist zwei Tipps entfernt.

**Ursachen (Diagnose).**
- Nach jedem Loslassen rechnet `fuehre(...)` (`schaltplan.tsx:420-426`) das ganze Bild neu. Die Rahmenpins hängen an den äußersten Teilen (`fuehrung.ts:945-977`). Alle Netze werden der Reihe nach neu geführt (`fuehrung.ts:1077-1134`), und die Kennfarben werden neu vergeben (`fuehrung.ts:1152-1182`).
- Solange niemand geschwenkt hat, passt sich die Ansicht bei jedem Render neu ein (`schaltplan.tsx:444-448`). `teil-los` friert sie nicht ein. Das ist das „Layout verrutscht“.
- „+ Bauteil“ setzt das neue Teil in die Mitte der Ansicht. Danach sucht eine Spirale einen freien Platz und schiebt es in dichten Plänen weit weg (`schaltplan.tsx:810-823`, `fuehrung.ts:123-138`). Getippte Teile bekommen ihre Lage aus der Schichtung.
- `tipp()` hat für ein Teil keinen eigenen Fall (`schaltplan.tsx:603-619`). Unter 0,75 Zoom springt die Ansicht auf 100 %. Ein Menü gibt es nur nach 500 ms langem Druck.
- `user-select: none` gilt nur für `.flaeche`. Einen nicht passiven `touchstart` gibt es nicht. Die Textauswahl von iOS greift deshalb auf Hinweis und Leiste über.
- Beim Ziehen folgt nur ein gestrichelter Geist. Er rastet nicht ein, es gibt keine Haptik, und beim Ablegen springt das Teil.
- Löschen geht nur über langen Druck › Blatt › „Entfernen“.

**Vorgehen.**
1. **Lagen sind Zustand.** Bausteine und Rahmenpins bekommen beim ersten Bild eine feste Lage, die gespeichert wird. Die Schichtung läuft nur beim allerersten Bild und auf einen ausdrücklichen Knopf „Aufräumen“.
2. **Nur betroffene Leitungen neu führen.** Nach einem Zug werden nur die Netze am verschobenen Teil neu geführt und die Netze, deren alte Route es jetzt schneidet. Alle anderen Routen bleiben, Punkt für Punkt. Die Kennfarben bleiben stabil: Bestehende behalten ihre Farbe, nur neue Kreuzungen bekommen eine. Die Invarianten aus `h-hardware-simulator.md` Abschnitt 3 gelten weiter, vor allem „keine Leitung ragt in einen Baustein“.
3. **Ansicht nie automatisch neu einpassen.** Nur beim ersten Öffnen und auf Knopf, nie nach einem Zug, Hinzufügen oder Löschen.
4. **Neue Teile** kommen an die erste freie Stelle im sichtbaren Ausschnitt, bevorzugt rechts neben dem zuletzt gewählten oder hinzugefügten Teil. Liegt die Stelle am Rand, rollt die Ansicht sanft dorthin. Das neue Teil wird kurz hervorgehoben. Ein im Text getipptes Teil landet neben seinem Vorgänger im Text.
5. **Tippen wählt aus.** Das Teil wird markiert, und eine Aktionsleiste erscheint: „Delete · Duplicate · Show in text“. Ein Tipp ins Leere hebt die Auswahl auf. Kein Zoom auf Tipp. Der lange Druck darf bleiben, ist aber nicht mehr der einzige Weg. Rückgängig machen holt ein gelöschtes Teil samt Leitungen zurück.
6. **Ziehen mit Feedback.**
   - Das Teil hebt sich an (Schatten, Skalierung 1,03), es gibt keinen Geist.
   - Haptik beim Aufnehmen, bei jedem Wechsel der Rasterzelle und beim Ablegen (`shell/feedback.ts`, `platform.ts`).
   - Das Teil rastet schon während des Ziehens sichtbar ein. Ablegen bewegt es weich in die Endlage, nie mit Sprung an einen anderen Ort.
   - Die Leitungen am Teil folgen live, als Gummilinien oder durch schnelles Neuführen nur dieser Netze.
   - Der lange Druck verbraucht die Geste nicht mehr: Wer 500 ms hält und dann zieht, zieht.
7. **Keine Textauswahl.** Auf der Fläche gibt es einen nativen `touchstart`-Listener mit `{ passive: false }` und `preventDefault()`. Dazu `-webkit-user-select: none` und `-webkit-touch-callout: none` auf dem ganzen Schaltplan-Container, also auch auf Hinweis und Leiste. Die appweite Regel setzt N3.
8. **Signalfluss weicher.** Drähte blenden in mindestens 80 ms über statt mit 0 s (`ui/schaltbild.module.css:47-48`), nach Regel R3 und R4 aus N3.

**Nicht-Ziele.** Die Leitungsführung als Algorithmus neu schreiben. Den Texteditor ändern (N2).

**Abnahmekriterien.**
1. **Stabilität (Unit).** Ein unverbundenes Teil wird verschoben. Danach sind alle Segmente der anderen Netze, alle Rahmenpins und alle Kennfarben unverändert, über 200 zufällige Netzlisten mit fester Saat.
   Prüfung: `npm test -w web -- stabil > "$TMPDIR/n1a.log" 2>&1; echo $?` → `0`.
2. **Ansicht bleibt (E2E).** Am iPhone 15 mit `Mux` im Schaltplan: Ein Teil wird gezogen und losgelassen. Danach sind die `sicht` (x, y, zoom) und die Bildschirmlage jedes anderen Teils gleich.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "Schaltplan stabil"` → exit 0.
3. **Neues Teil sichtbar (E2E).** „+ Bauteil“ dreimal hintereinander: Jedes neue Teil liegt ganz im sichtbaren Ausschnitt, überlappt kein anderes, und kein bestehendes Teil hat sich bewegt.
   Prüfung: `--grep "Schaltplan neues Teil"` → exit 0.
4. **Tippen und Löschen (E2E).** Ein Tipp auf ein Teil zeigt die Aktionsleiste. „Delete“ entfernt das Teil und seine Zeilen im HDL. Rückgängig stellt beides wieder her.
   Prüfung: `--grep "Schaltplan Tippen Löschen"` → exit 0.
5. **Keine Textauswahl (E2E).** Nach Tippen, erneutem Drücken und Ziehen auf einem Teil ist `window.getSelection().toString()` leer.
   Prüfung: `--grep "Schaltplan keine Auswahl"` → exit 0.
6. Die bestehenden Tests `schaltplan.spec.ts`, `fuehrung.test.ts` und die 50-ms-Messung sind grün.
7. Die Sichtprüfung im iOS-Simulator ist dokumentiert: Ziehen, Einrasten, Ablegen, Löschen und Hinzufügen, mit 4 bis 6 Screenshots, beschrieben in `docs/mobil/uebergabe/n1-sicht.md`.

**Modell.** Opus. Der Umbau der Leitungsführung auf einen inkrementellen Ablauf braucht Weitblick.

## N2 Editor: Vervollständigung, Chipauswahl, ruhige Fehler

**Ziel.** Wer HDL lieber tippt, tippt schnell und sicher. Vorschläge erscheinen, wo sie Mechanik sparen. Fehler meldet der Editor erst, wenn die Person innehält, und immer an der richtigen Stelle.

**Ursachen (Diagnose).**
- `autocompletion()` aus `@codemirror/autocomplete` ist installiert, aber nicht eingebunden (`shell/CodeMirror.tsx:328-370`).
- Die Chipauswahl gibt es als `BauteilBlatt` (`werkbank/bauteil_blatt.tsx`), aber nur über die Tastaturzeile, ohne Pins und ohne Suche.
- `schreibe` (`werkbank.tsx:334`) kompiliert bei jedem Tastendruck ohne Entprellung. Ergebnisse eines älteren Texts werden mit dem aktuellen Text verrechnet (`werkbank.tsx:270`, `fehlerStelle`). Dadurch sitzen Unterstreichung, Randnotiz und Statuszeile an falscher oder veralteter Stelle.
- Jeder halbe Zustand beim Tippen wird sofort als Fehler gezeichnet, als Block-Widget, das das Layout verschiebt (`CodeMirror.tsx:187`, `editing`-Gate greift nur für Signal und Scroll).
- Ohm-Fehler zeigen auf das Folgetoken, oft in der nächsten Zeile (`fehlertexte.ts:197`).
- `tok-invalid` färbt jedes halb getippte Zeichen rot (`languages/codemirror.ts:61-86`).
- Der Kopfkommentar-Platzhalter ist transparent und 24 px hoch, ohne Symbol und ohne Hinweis, dass man ihn antippen kann (`hdl_editor.ts:44-70`, `editor.scss:141-190`).

**Vorgehen.**
1. **Vervollständigung** mit `autocompletion()` und einer HDL-Quelle:
   - Am Zeilenanfang im `PARTS:`-Block: erlaubte Chips aus `allowedParts` (Lernschutz nach Kapitel). Die Auswahl fügt die Signatur aus `partSignature` ein, mit Sprungmarken auf die Pins.
   - Innerhalb `Name(`: die Pin-Namen dieses Chips aus `HdlSignatures`, links vom `=`.
   - Rechts vom `=`: nur Namen, die die Person selbst schon geschrieben hat (`namen(text)`: eigene IN- und OUT-Pins und schon benutzte Drähte), dazu `true` und `false`. Nie ein Vorschlag, welcher Draht wohin gehört.
   - Die Liste ist fingerfreundlich (Zeilen ≥ 44 pt), sitzt über der Tastaturzeile und passt zu den Tokens. Die Tastaturzeile zeigt dieselben Vorschläge, ohne doppelte Logik.
2. **Chipauswahl beim Tippen:** Das `BauteilBlatt` bekommt ein Suchfeld und zeigt je Chip seine Pins (Ein links, Aus rechts). Ein Knopf in der Tastaturzeile öffnet es dort, wo der Cursor steht.
3. **Ruhige Fehler:**
   - Kompilieren erst nach 500 ms Ruhe. Jedes Ergebnis trägt den Text, aus dem es stammt. Ein Ergebnis zu einem älteren Text wird verworfen, nie verrechnet.
   - Solange die Person tippt (Fokus und weniger als 1,5 s seit der letzten Taste), zeigt der Editor einen Fehler nur leise: dezente Wellenlinie, Statuszeile. Kein Block-Widget, keine Layout-Verschiebung.
   - Die Stelle eines Fehlers liegt auf dem Token, das fehlt oder falsch ist. Das gilt auch für andere Fälle als „expected ;“: Steht das Folgetoken in einer späteren Zeile, gilt das Ende der vorigen Zeile.
   - `tok-invalid` nur für Zeichen, die nie gültig sind, nicht für ein gerade getipptes letztes Zeichen.
   - Ein Fehler im eingeklappten Kopfkommentar klappt ihn auf.
4. **Kopfkommentar deutlich:** Als Karte mit Chevron ▸/▾, „Header comment“, Zeilenzahl und Titel, Ziel ≥ 44 pt, Hintergrund `--farbe-sheet` o. ä. Sie klappt per Tipp auf und zu, mit Haptik.

**Nicht-Ziele.** Vim-Modus. Den Schaltplan ändern (N1). Monaco oder Legacy-Editor.

**Parität.** `editor-7f7cc3` (Vervollständigung und Bauteil-Schnipsel) und `editor-167f12` (Parse-Fehler mit Stelle) abhaken. Prüfung: `npm run check:parity` → exit 0.

**Abnahmekriterien.**
1. **Vervollständigung (Unit).** Die Quelle liefert:
   - im `PARTS:`-Block von `Mux` nach `N`: `Nand`, `Not` und keinen Chip aus einem späteren Kapitel;
   - nach `And(`: `a`, `b`, `out`;
   - nach `a=`: nur selbst geschriebene Namen sowie `true` und `false`, und für einen leeren `PARTS:`-Block nur die eigenen IN- und OUT-Pins.

   Prüfung: `npm test -w web -- vervollstaendigung > "$TMPDIR/n2a.log" 2>&1; echo $?` → `0`.
2. **Kein veralteter Fehler (Unit).** Ein Kompilat zu Text A kommt an, nachdem schon Text B gilt. Es setzt keinen Fehler. Nach 500 ms Ruhe gilt genau der Fehler von B.
   Prüfung: `npm test -w web -- fehler_ruhe` → exit 0.
3. **Tippen ohne Fehlerblock (E2E).** Am iPhone 15 wird in `Not` `Nand(a=in, b=in, out=out);` zeichenweise getippt. Während des Tippens erscheint kein Fehler-Block-Widget, und die Zeilenhöhen bleiben gleich. Danach ist der Test grün.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "Editor ruhig"` → exit 0.
4. **Vervollständigung am Gerät (E2E).** `Na` tippen und den Vorschlag `Nand` antippen ergibt `Nand(a= , b= , out= );`, und der Cursor steht hinter `a=`.
   Prüfung: `--grep "Editor Vervollständigung"` → exit 0.
5. **Kopfkommentar (E2E).** Die Karte ist ≥ 44 pt hoch, hat ein Chevron und klappt per Tipp auf und zu.
   Prüfung: `--grep "Editor Kopfkommentar"` → exit 0.
6. Die bestehenden Werkbank-Tests sind grün (`werkbank.spec.ts`, `feedback.spec.ts`).
7. Sichtprüfung im iOS-Simulator mit echter Bildschirmtastatur, dokumentiert in `docs/mobil/uebergabe/n2-sicht.md`.

**Modell.** Sonnet.

## N3 Ruhige Übergänge: keine Blitze, keine alte Seite, keine Hektik

**Ziel.** Kein Bildwechsel blendet. Keine alte Seite ist nach einem Wechsel zu sehen. Alle Bewegungen sind kurz, weich und abschaltbar. Die Regeln stehen in `docs/design/theme.md` und werden durch Tests gehalten.

**Ursachen (Diagnose), nach Schwere.**
- **Blitze:**
  - Das Theme wird erst nach dem ersten Malen gesetzt (`App.tsx:98`, `useEffect`). Bis dahin gelten die hellen Tokens.
  - Der Kaltstart wechselt von Blau (LaunchScreen `#1095C1`) über `systemBackground` (kein `backgroundColor` in `capacitor.config.ts`) und Weiß (`index.html` und `root.css` ohne Hintergrund) zu Creme und dann Dunkel. Dazwischen steht ein unformatiertes „Initializing...“.
  - Pico färbt beim Öffnen eines alten Werkzeugs `:root` weiß (`pico_blatt.ts:11`, `pico_ebene.css`). `.altseite` ist `#fff`, und das Suspense-Fallback ist `null`.
  - Der Toast ist im Dunkelmodus fast weiß (`toast.module.css:9`).
  - Die Abdeckung hinter Modal und Blatt wäscht die Seite mit 92 % Papier aus (`ebene.module.css:21-27`).
- **Alte Seite:** `bewege()` in `bildschirm_stapel.tsx:45-48` ruft `animation.cancel()` vor `setStand` auf. Der gehende Bildschirm springt für mindestens einen Frame zurück ins Bild, bei jedem Zurück per Knopf. Unter reduzierter Bewegung blitzt er voll deckend auf. Der Kapitel- und Tabwechsel ist ein harter Sprung ohne Übergang.
- **Hektik:** 18 Partikel in 800 ms. Drähte springen mit 0 s und einer Staffel von 70 ms. Die Blatthöhe wird als `height`-Transition animiert. Die Vorgabe „Überblendung 150 ms“ in `theme.md:115` ist nicht eingehalten.

**Vorgehen.**
1. Die Regeln **R1–R7** kommen in `docs/design/theme.md`:
   - **R1:** Kein Weiß und kein fremder Hintergrund. Papier und `color-scheme` stehen statisch in `index.html` und `root.css`. `data-theme` setzt ein Inline-Skript vor dem Bundle. `backgroundColor` steht in der Capacitor-Konfiguration, der LaunchScreen hat Papierfarbe (Asset-Farbe hell und dunkel). Pico färbt nie `:root`.
   - **R2:** Kein Flächenwechsel über mehr als 25 % des Bildschirms mit ΔL\* > 20 in weniger als 150 ms. Abdeckungen dunkeln ab (Tinte ≤ 40 %), statt mit Papier auszuwaschen. Der Toast nutzt im Dunkelmodus `--farbe-sheet`.
   - **R3:** Animiert werden nur `transform` und `opacity`. Ausnahme ist der Signalfluss, dort Farbe mit mindestens 80 ms.
   - **R4:** UI ≤ 250 ms, Blatt ≤ 350 ms, sonst nichts über 500 ms außer einer einmaligen Feier ≤ 900 ms. Nie mehr als 3 Helligkeitswechsel pro Sekunde (WCAG 2.3.1). Puls und Takt mindestens 333 ms je Phase.
   - **R5:** Die Endlage wird festgeschrieben, bevor eine Animation abgebrochen wird (`commitStyles`, Inline-Style oder `flushSync`).
   - **R6:** Reduzierte Bewegung heißt: alle Wechsel als Überblendung ≤ 150 ms, keine Partikel, keine Staffel.
   - **R7:** Ein Suspense-Fallback ist immer ein deckender Bildschirm in Papierfarbe, nie `null` und nie roher Text. Werkbank und alte Werkzeuge werden beim Hineingehen vorgeladen.
2. Die Ursachen oben werden in den Dateien von N3 behoben:
   - Kapitel- und Tabwechsel bekommen eine Überblendung von 150 ms.
   - Die Feier bekommt höchstens 8 Partikel, Tokens für Dauer und Farbe, und kein Pico-Stil mehr.
   - Die Blatthöhe wird per `transform` animiert.
   - Den Signalfluss in `ui/schaltbild.module.css` setzt N1 nach R3 und R4 um. N3 trägt ihn nur in die Regel ein.
3. **Offener Punkt aus Welle C:** Der Modal-Kasten in `ebenen/ebene.module.css` hält oben die Safe Area ein (`h-offene-punkte.md`, „Modal ohne Safe Area oben“). Auch der seitliche Rand von `.toast` gehört dazu.
4. **Appweit keine Textauswahl:** `-webkit-user-select: none` und `-webkit-touch-callout: none` gelten auf der App-Hülle (`ui/grund.css`). Ausgenommen sind Editor, Eingabefelder und Texte, die man kopieren können soll (Fehlermeldungen).

**Nicht-Ziele.** Legacy-Werkzeuge umbauen. Pico entfernen: Es soll nur nichts außerhalb von `.altseite` färben.

**Abnahmekriterien.**
1. **Kein Frame mit alter Seite (E2E).** Am iPhone 15 wird zehnmal gewechselt: Kapitel öffnen, Werkbank, zurück per Knopf, zurück per Wischen, Tab wechseln. Ein `requestAnimationFrame`-Messer im Test findet keinen Frame, in dem ein gehender Bildschirm nach Ende seiner Animation ganz im Bild liegt. Das gilt mit und ohne `reducedMotion`.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "Ruhe alte Seite"` → exit 0.
2. **Kein Helligkeitssprung (E2E).** In Dunkel und Hell werden dieselben Wechsel gemessen, dazu Öffnen und Schließen eines Blatts, eines Modals, eines Toasts und eines alten Werkzeugs. Die Messung nimmt per `requestAnimationFrame` die mittlere Helligkeit der Fläche: Hintergrund von `html` und `body` sowie die oberste deckende Ebene. Kein Sprung mit ΔL\* > 20 in weniger als 150 ms, keine Folge von mehr als 3 Wechseln pro Sekunde.
   Prüfung: `--grep "Ruhe Helligkeit"` → exit 0.
3. **Statischer Hintergrund (Unit).** `index.html` und `root.css` setzen Papier und `color-scheme`. `capacitor.config.ts` hat `backgroundColor`. Der LaunchScreen nutzt keine Farbe außer Papier.
   Prüfung: `npm test -w web -- start_farben` → exit 0.
4. **Regeln geprüft.** Ein Lint oder Unit-Test über `web/src/mobil/**/*.css` und `web/src/shell/**/*.scss` erlaubt in `transition`- und `animation`-Eigenschaften nur `transform`, `opacity` und Dauern bis R4. Die Ausnahmen (Signalfluss, Feier) stehen namentlich in einer Liste.
   Prüfung: `npm run check:regeln` → exit 0 (neue Regel `biome/regeln/s18-bewegung.grit` mit Beispielen wie S15), oder `npm test -w web -- bewegung` → exit 0.
5. **Kaltstart im iOS-Simulator** in Dunkel und Hell als Bildfolge (Bildschirmaufnahme oder Screenshots in kurzen Abständen). Es gibt kein Weiß und kein Blau, und kein „Initializing...“ ist zu sehen. Dokumentiert in `docs/mobil/uebergabe/n3-sicht.md`.
6. Die bestehenden E2E-Tests sind grün, besonders `navigation.spec.ts`, `feedback.spec.ts` und der UI-Wächter.

**Modell.** Sonnet.

## N4 Nand-Spickzettel (Welle E)

**Ziel.** Das Grundstein-Blatt (Kapitel 1, Schicht „00 Nand“, `platine/grundstein_blatt.tsx`, und ebenso das DFF-Blatt aus Kapitel 3) wird ein handliches, eigenständiges Werkzeug:
- Oben steht der Chip als Symbol, gezeichnet mit `ui/schaltbild` im Stil des Schaltplans.
- Die Eingänge sind links als Taster, der Ausgang rechts als Lampe, alle mit Leitungen verbunden, die 0 und 1 zeigen.
- Darunter steht die Wahrheitstabelle. Ein Tipp auf eine Zeile setzt die Eingänge, und das Symbol zeigt die Werte mit Signalfluss. Ein Tipp auf einen Taster markiert die passende Zeile.
- Eigene Layout-Tokens geben dem Blatt einen eigenen Charakter: Kartenfläche, Abstände, Tabellenrhythmus, größere Ziffern.

**Vorgaben aus der Diagnose.**
- Etwa 80 % lassen sich wiederverwenden. `Schaltbild` mit einer kleinen `Zeichnung` (1 Baustein, Anschlüsse links und rechts) und `netze[].wert` reicht. Das Muster steht in `ui/schaltbild.zustaende.tsx:16-99`.
- Neu sind:
  - eine Hilfsfunktion `chipZeichnung(chip)`;
  - `onZeile` in `ui/tabelle.tsx`;
  - die Ableitung der Netzwerte aus der Belegung.
- `ui/schaltbild.*` ändert N4 nicht. Braucht es eine neue Prop, kommt sie als kleine, abgestimmte Änderung nach N1.
- Die Vorlage ist `docs/design/kapitel-1.md` Abschnitt 6: „Baustein groß in der Mitte, Eingänge als Taster links, Ausgang rechts als Lampe“.
- Die Regeln R1 bis R7 aus N3 gelten. Die Ausbreitung der Werte folgt `kapitel-1.md` 2.5: 70 ms je Stufe, höchstens 600 ms.

**Nicht-Ziele.** Den Inhalt der Fakten ändern. Den Lernschutz lockern: Das Blatt zeigt nur eingebaute Chips.

**Abnahmekriterien.**
1. **Zeile setzt Eingänge (E2E).** Am iPhone 15 ist das Nand-Blatt offen. Ein Tipp auf die Zeile `a=1, b=1` setzt beide Taster auf 1, und das Symbol zeigt den Ausgang 0. Ein Tipp auf Taster `a` markiert die Zeile `a=0, b=1`.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "Spickzettel Zeile"` → exit 0.
2. **Symbol vollständig (E2E).** Das Symbol ist in Hoch- und Querformat ganz sichtbar, und keine Leitung ragt in den Baustein.
   Prüfung: `--grep "Spickzettel Symbol"` → exit 0.
3. **Katalog.** Es gibt einen Zustand für `GrundsteinBlatt` (Nand und DFF), und der UI-Wächter ist grün.
4. **Tokens.** Die neuen Tokens `--spick-*` stehen in `docs/design/tokens.json` und sind in `theme.md` beschrieben. Die Kontrastprüfung ist grün.
5. Sichtprüfung im iOS-Simulator in Hell und Dunkel, dokumentiert in `docs/mobil/uebergabe/n4-sicht.md`.

**Modell.** Sonnet.

## Prüfer

Je Aufgabe prüft der Subagent `evaluator` mit dem Pfad dieser Datei und der Kennung (N1 bis N4). Er startet erst, wenn `npm run check` und die genannten Tests grün sind. Zusätzlich prüft er:
- den Lernschutz;
- „Nur Mobil“;
- die Dateihoheit (keine Änderung an Dateien einer anderen Aufgabe der Welle);
- die Sichtprüfung im iOS-Simulator. Ihre Screenshots sieht er selbst an.

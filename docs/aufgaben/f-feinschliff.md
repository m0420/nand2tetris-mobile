# Feinschliff nach Welle D/E (F1–F4)

Stand 2026-12-21, nach `de8819b` (Welle D) und N4 (Spickzettel, nicht committet). Der Nutzer hat die App erneut angesehen. Jede Aufgabe geht an die Session, die den Bereich in Welle D gebaut hat (N1–N4), weil sie den Code schon kennt. Diese Datei ist der Auftrag für die Umsetzer und der Maßstab für den Prüfer.

## Befunde des Nutzers

1. Die Karten sind nicht einheitlich.
2. Der Schaltplan ist noch nicht befriedigend. `in` und `out` (die Rahmenpins) machen keinen Platz. Sie sollen einem gezogenen Teil mit einer schönen Animation ausweichen. Außerdem sollen sie sich von Hand verschieben lassen.
3. Der Schaltplan ist sehr hakelig.
4. Wird **Testen** über bestimmte Wege geöffnet, lässt sich der Reiter im hochgewischten Blatt nicht mehr wechseln. Die Person bleibt dann für immer im Testmodus.
5. Abstände, Knöpfe usw. wirken immer noch sehr billig.
6. Alle Grundursachen sollen app-weit per Lint abgesichert werden.
7. Ein einfacher Tipp auf ein Bauteil soll kein hochgewischtes Blatt und keine Leiste öffnen. Stattdessen erscheint ein Aktionsring um das Bauteil mit den verschiedenen Aktionen, grafisch hübsch und in bester UI-Qualität.
8. Vom Planer gefunden (N4-Bilder): Am Ausgang `out` des Spickzettel-Symbols stehen zwei Punkte direkt hintereinander. Die Spalten der Wahrheitstabelle sind ungleich verteilt (`a` weit links, `b` und `out` eng beieinander).

## Aufteilung und Dateihoheit

| Aufgabe | Session | Befunde |
|---|---|---|
| F1 Schaltplan: Aktionsring, Rahmenpins, flüssiges Ziehen | N1 | 2, 3, 7 |
| F2 Testmodus-Hänger | N2 | 4 |
| F3 Einheitliche Karten, Abstände, Knöpfe, Lint der Grundursachen | N3 | 1, 5, 6 |
| F4 Spickzettel-Feinschliff | N4 | 8 |

| Datei oder Ordner | gehört |
|---|---|
| `web/src/mobil/werkbank/schaltplan/**`, `web/src/mobil/ui/schaltbild.*`, `e2e/tests/mobile/schaltplan.spec.ts`, neu `ui/aktionsring.*` | F1 |
| `web/src/mobil/werkbank/*.tsx` und `*.ts` außer `schaltplan/**`, `web/src/mobil/ebenen/*.tsx` und `*.ts`, betroffene `e2e/tests/mobile/*.spec.ts` außer denen von F1, F3, F4 | F2 |
| alle `*.module.css` und `*.css` in `web/src/mobil/` außer denen von F1 und F4, `ui/karte.*`, `ui/knopf.*`, `ui/kartenraster.*`, `ui/weiter_karte.*` und die anderen `ui/`-Grundbausteine, `docs/design/**`, Token-Dateien, `biome.json`, `biome/regeln/**`, neue Wächtertests | F3 |
| `web/src/mobil/ui/{spickzettel.*,chip_zeichnung.*,tabelle.*,wahrheitstabelle.*}`, `web/src/mobil/platine/{grundstein_blatt*,ausprobieren*}`, `e2e/tests/mobile/spickzettel.spec.ts` | F4 |

F3 darf `*.tsx` außerhalb seiner Liste ändern, um Karten und Knöpfe auf die Grundbausteine umzustellen. Vorher prüft F3 im Notizordner, ob F1 oder F2 die Datei für sich beansprucht haben. F1 und F2 tragen die Dateien, die sie außerhalb ihrer Liste anfassen, sofort in ihre Notiz (`n1-hinweis.md` bzw. `n2-hinweis.md`) ein.

**Grundursachen melden:** Wer eine Grundursache behebt, schreibt sie in seine Notiz unter „Grundursache für F3“: was falsch war, woran man es im Code erkennt, und welche Regel es verhindert hätte. F3 macht daraus Regeln. Der Planer leitet nach.

## Gemeinsam für jede Aufgabe

Es gelten die gemeinsamen Regeln aus `n-nachbesserung.md`:
- Lernschutz
- UI-Wächter grün
- Katalog-Zustand für jede neue Ansicht
- Textregel mit `markiert()`
- Sichtprüfung im iOS-Simulator, hell und dunkel, mit selbst angesehenen Bildern
- E2E nur mit `CI=true` und nach einer Prüfung mit `lsof`
- `npm run check` und `npm test` enden mit 0
- nichts committen
- die Bewegungsregeln R1–R7 aus `docs/design/theme.md`

Jede Aufgabe dokumentiert ihre Sichtprüfung in `docs/mobil/uebergabe/f<N>-sicht.md` mit einem Bildordner. Der Evaluator (Sonnet) prüft, wenn alles grün ist.

## F1 Schaltplan: Aktionsring, Rahmenpins, flüssiges Ziehen (Session N1)

**Ziel.** Der Schaltplan fühlt sich an wie eine hochwertige native App. Ziehen läuft flüssig mit dem Finger. Nichts liegt im Weg, ohne höflich Platz zu machen.

**Vorgehen.**
1. **Aktionsring statt Leiste:**
   - Ein Tipp auf ein Bauteil öffnet einen Ring um das Teil. Darauf sitzen kreisrunde Aktionsknöpfe, jeder mit Symbol und kurzer Beschriftung: **Delete**, **Duplicate**, **Show in text**, **Details** (das bisherige Teil-Blatt).
   - Jeder Knopf ist mindestens 44 pt groß.
   - Der Ring entfaltet sich vom Teil aus mit Feder (transform und opacity, ≤ 250 ms). Die Knöpfe erscheinen gestaffelt, bei reduzierter Bewegung blendet er nur über.
   - Am Bildschirmrand dreht sich der Ring so, dass alle Knöpfe sichtbar bleiben.
   - Ein Tipp daneben, Ziehen oder Zoomen schließt den Ring.
   - Kein hochgewischtes Blatt und keine Leiste beim einfachen Tipp. Der lange Druck oder **Details** öffnet weiterhin das Blatt.
   - Für VoiceOver gibt es einen Rotor oder eine Liste mit denselben Aktionen.
   - Neuer Grundbaustein: `ui/aktionsring.tsx` mit Katalog-Zuständen.
2. **Rahmenpins verschiebbar:**
   - `in` und `out` lassen sich am Rand entlang ziehen, mit Haptik und Einrasten.
   - Ihre Lage ist Zustand, wie bei den Teilen.
   - Rückgängig funktioniert auch hier.
3. **Ausweichen:**
   - Nähert sich ein gezogenes Teil einem Rahmenpin oder dessen Beschriftung, weicht der Pin mit Feder entlang des Rands aus und kehrt nicht ungefragt zurück.
   - Die Leitungen des Pins folgen live.
   - Andere Teile bleiben stehen, wie in N1 festgelegt.
4. **Nicht hakelig:**
   - Die Ursache wird gemessen, nicht geraten: mit einer Performance-Spur aus Playwright oder Safari Web Inspector im Simulator.
   - Während des Ziehens läuft kein React-Render pro `pointermove`. Die Lage wird per `transform` direkt gesetzt, und die Leitungsführung der betroffenen Netze ist auf einen Frame begrenzt.
   - Auch Zoom und Schwenken laufen ohne Ruckeln.
   - Die gemessene Ursache kommt in die Notiz unter „Grundursache für F3“.
5. **Spickzettel:**
   - `schaltbild` bekommt eine Eigenschaft `statisch`. Ohne Bearbeitung haben Bauteil und Pins dann keine Schaltflächen-Rolle und keine Trefferfläche. F4 nutzt sie.
   - Kommt der doppelte Punkt am Ausgang aus `schaltbild`, behebt F1 ihn (siehe F4).

**Abnahmekriterien.**
1. E2E „Schaltplan Aktionsring“: Ein Tipp auf `And` zeigt den Ring mit 4 Aktionen, kein Blatt ist offen. **Delete** entfernt das Teil, Rückgängig holt es zurück. Am rechten Rand liegen alle Knöpfe im Bild. Prüfung mit `CI=true npm test -w e2e -- --project=iphone15 --grep "Schaltplan Aktionsring"`, Ende mit 0.
2. E2E „Schaltplan Rahmenpin“: Wird `in` gezogen, ändert sich seine Lage, und die Lagen der Teile bleiben gleich. Ein Teil, das auf `out` zugezogen wird, lässt `out` ausweichen, ohne dass sich Pin und Teil überlappen. Prüfung mit `--grep "Schaltplan Rahmenpin"`.
3. E2E „Schaltplan flüssig“: Beim Ziehen über 60 Schritte gibt es höchstens 2 lange Frames über 20 ms (per rAF gemessen) und keinen React-Commit des Schaltplans pro Schritt (Zähler im Testhaken). Prüfung mit `--grep "Schaltplan flüssig"`.
4. Die Tests aus N1 bleiben grün: „Schaltplan stabil“, „Schaltplan neues Teil“, „Schaltplan Tippen Löschen“ (wird auf den Ring umgestellt, ohne die Prüfabsicht abzuschwächen), „Schaltplan keine Auswahl“ und `npm test -w web -- stabil`.
5. Katalog-Zustände für `aktionsring` (offen, am Rand, reduziert, dunkel). UI-Wächter grün.
6. `docs/mobil/uebergabe/f1-sicht.md`: Ring, Ausweichen und Pin-Ziehen im Simulator, hell und dunkel, als Einzelbilder. Ein Satz dazu, wie sich das Ziehen anfühlt.

## F2 Testmodus-Hänger (Session N2)

**Ziel.** Aus jedem Weg, auf dem man **Testen** öffnen kann, kommt man wieder heraus, und die Reiter des Blatts lassen sich jederzeit wechseln.

**Vorgehen.**
1. Alle Wege auflisten, auf denen **Testen** aufgeht: Werkbank-Knopf, ⋯-Menü, „Alle Chips testen“, Sprung aus einem Befund, Rückkehr aus einem anderen Bildschirm, Neustart der App mit offenem Test, Querformat und andere.
2. Jeden Weg in Playwright nachspielen und den Hänger finden. Die Ursache benennen, zum Beispiel: Zustand des Reiters doppelt gehalten, Blatt-Höhe gesperrt, Fokusfalle, oder ein Effekt setzt den Reiter immer wieder auf „Test“.
3. Die Ursache an der Wurzel beheben. Der Reiter hat eine einzige Quelle der Wahrheit. Kein Weg darf ihn festnageln.
4. Die Grundursache kommt in `n2-hinweis.md` unter „Grundursache für F3“.
5. Nebenbei: Das Aufräumen in `werkbank/tastaturzeile.tsx`, das N3 gemeldet hat, entfernen (`setKeyboardAccessoryBarVisible(true)` beim Abbau).

**Abnahmekriterien.**
1. E2E „Testmodus Wege“: Für jeden gefundenen Weg ist **Testen** offen. Danach lässt sich der Reiter auf einen anderen Reiter und zurück wechseln, das Blatt lässt sich schließen, und die Werkbank ist bedienbar. Prüfung mit `CI=true npm test -w e2e -- --project=iphone15 --grep "Testmodus Wege"`, Ende mit 0.
2. Ohne die Korrektur scheitert der Test auf mindestens einem Weg (Umkehrprobe, dokumentiert).
3. Die Werkbank- und Feedback-Tests bleiben grün.
4. `docs/mobil/uebergabe/f2-sicht.md`: der Hänger-Weg im Simulator vorher und nachher.

## F3 Einheitliche Karten, Abstände, Knöpfe, Lint (Session N3)

**Ziel.** Die App wirkt aus einem Guss und hochwertig: eine Kartenfamilie, ein Abstandsrhythmus, Knöpfe mit klarer Hierarchie. Jede Grundursache aus den Wellen D und F ist durch eine Regel oder einen Wächter abgesichert, sodass sie nicht zurückkommen kann.

**Vorgehen.**
1. **Bestand aufnehmen:**
   - Jede Karte, jedes Blatt, jeder Knopf und jede Liste in der App, mit Bildern aus dem Katalog und dem Simulator.
   - Die Abweichungen notieren: Radius, Polster, Schatten oder Rahmen, Titelstil, Abstand zwischen Karten, Knopfhöhen und Knopfvarianten.
2. **Kartenfamilie festlegen:**
   - Wenige Varianten in `ui/karte` (zum Beispiel Inhalt, Aktion, Hinweis), festgehalten in `theme.md`.
   - Jede Karte in der App nutzt sie. Eigenbauten mit `border-radius: var(--radius-card)` außerhalb von `ui/karte` verschwinden.
3. **Abstände:** Ein Rhythmus aus den vorhandenen `--abstand-*`-Stufen, mit festen Regeln für Bildschirmrand, Karteninhalt, Abstand zwischen Karten und Abstand zwischen Abschnitten. Er steht in `theme.md` und wird durchgängig angewendet.
4. **Knöpfe:**
   - Klare Hierarchie aus primär, sekundär, randlos und destruktiv.
   - Einheitliche Höhen von mindestens 44 pt.
   - Gedrückt-Zustand mit Skalierung und Abdunklung (R3).
   - Saubere Symbol-Text-Abstände.
   - Keine Rohknöpfe mehr außerhalb von `ui/knopf` und `ui/taste`.
   - Für die Gestaltung lohnt sich ein Blick in die Skill `impeccable`, falls verfügbar.
5. **Lint der Grundursachen:**
   - Grundlage sind die Diagnosen in `n-nachbesserung.md`, `h-offene-punkte.md`, die Notizen `n1-` bis `n4-hinweis.md` und die F-Meldungen, die der Planer nachreicht.
   - Für jede Grundursache entsteht eine Regel `biome/regeln/s18-…grit` und folgende oder, wo GritQL nicht reicht, ein Wächtertest.
   - Beispiele für Ursachen: Theme-Klasse im `useEffect` statt vor dem ersten Bild, `cancel()` vor dem Festschreiben des Endzustands, Hörer auf Plattform-Ereignisse erst beim Einhängen, `visualViewport` als einzige Tastaturquelle, Übergänge auf Layout-Eigenschaften, rohe Lade-Texte, Karte ohne `ui/karte`, React-Zustand pro `pointermove`.
   - Jede Regel hat eine Umkehrprobe: Eine kleine Probedatei mit dem Fehler wird gemeldet.
   - Eine Tabelle Ursache → Regel → Probe kommt in `theme.md` oder `docs/design/regeln.md`.
6. **Hakelig app-weit:** Scrollen, Tippen und Blattwechsel auf den Hauptbildschirmen prüfen: `touch-action`, `-webkit-tap-highlight-color`, passive Hörer, 300-ms-Verzögerung, `overscroll-behavior`. Was F1 nicht abdeckt, behebt F3.

**Abnahmekriterien.**
1. Ein Wächtertest „Einheit Karten“ (Vitest oder E2E über den Katalog) zählt die abweichenden Werte für Kartenradius, Polster und Rahmen über alle Karten-Zustände. Ergebnis: 0 Abweichungen von der Kartenfamilie. Prüfung mit `npm test -w web -- einheit` oder `--grep "Einheit"`.
2. `grep -rn "var(--radius-card)" web/src/mobil --include=*.css` trifft nur in `ui/karte.module.css` und in dokumentierten Ausnahmen in `theme.md`.
3. Jede neue Lint-Regel ist in `biome.json` eingetragen und hat eine Umkehrprobe. `npm run check` endet mit 0. Die Tabelle der Ursachen ist vollständig für alle Ursachen aus Welle D und F.
4. Vorher-nachher-Bilder von Start, Kapitelübersicht, Kapitel, Werkbank und einem Blatt, hell und dunkel, in `docs/mobil/uebergabe/f3-sicht.md`. Darin ein ehrliches Urteil, ob es hochwertig wirkt, und was noch fehlt.
5. Die bestehenden E2E-Tests, der UI-Wächter und der Test „Ruhe“ bleiben grün.

## F4 Spickzettel-Feinschliff (Session N4)

**Vorgehen.**
1. Der doppelte Punkt am Ausgang `out` verschwindet. Die Ursache finden: kommt er aus `chip_zeichnung`, aus `schaltbild` oder doppelt aus beiden? Liegt sie in `schaltbild`, Notiz an F1 und dort beheben lassen.
2. Die Spalten der Wahrheitstabelle sind gleichmäßig verteilt, die Ziffern zentriert unter dem Kopf.
3. `schaltbild` mit `statisch` nutzen, sobald F1 die Eigenschaft liefert. Bis dahin offen lassen.
4. Die Karte des Spickzettels richtet sich nach der Kartenfamilie von F3. Die eigenen `--spick-*`-Token bleiben, wo sie Charakter geben. Der Abstimmungsbedarf kommt in die Notiz.

**Abnahmekriterien.**
1. E2E „Spickzettel Symbol“ prüft zusätzlich: Am Ausgang liegt genau ein Punkt.
2. E2E „Spickzettel Tabelle“: Die Spaltenmitten von `a`, `b` und `out` haben gleiche Abstände (±4 pt).
3. Die bestehenden Spickzettel-Tests bleiben grün. Prüfung mit `CI=true npm test -w e2e -- --project=iphone15 --grep "Spickzettel"`.
4. Die Bilder in `docs/mobil/uebergabe/n4-sicht/` sind aktualisiert, hell und dunkel.

## Prüfer

Pro Aufgabe prüft der Evaluator mit dieser Datei, wenn Tests und Build grün sind. Zusätzlich prüft er:
- ob die Dateihoheit eingehalten ist
- ob die Sichtprüfung vorhanden ist
- ob jede gemeldete Grundursache eine Regel bekommen hat (bei F3)

Zum Schluss fährt der Planer die Gesamtprüfung: `npm run check`, `npm test` und die volle iPhone-15-E2E.

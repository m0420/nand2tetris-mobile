# UI-Framework der mobilen Oberfläche

Stand 2026-12-20, Zweig `mobile/architektur`. Dieses Dokument legt fest, wie die neue Oberfläche unter `web/src/mobil/` gebaut wird. Das Design steht in [../design/](../design/) und wird hier nicht wiederholt, nur angewandt. Die Prüfungen stehen in [qualitaet.md](qualitaet.md), die Aufgaben in [welle-0.md](welle-0.md).

## 1. Leitsätze

1. **Seiten setzen nur zusammen.** Farben, Abstände, Schriften, Radien, Schatten, Dauern und Symbole fasst nur die Schicht `ui/` an. Eine Seite besteht aus Grundbausteinen und Daten. Eine Regel in Biome verbietet alles andere (siehe [qualitaet.md](qualitaet.md) Stufe 1).
2. **Inhalt ist Daten.** Kapitel, Chips, Gruppen, Werkzeuge und Blatt-Reiter stehen in einem Manifest pro Kapitel. Ein neues Kapitel ist zuerst ein neues Manifest, nicht neuer Seitencode.
3. **Zustand ist ein reiner Reducer.** Jeder Ablauf mit mehr als zwei Zuständen (Navigation, Ebenen, Testlauf, Blatt-Stufe, Gesten, Verbinden im Schaltplan) ist ein reiner Reducer mit vereinigtem Typ für die Zustände und hat Unit-Tests. React hält nur, was der Reducer liefert.
4. **Der Kern bleibt die Datenquelle.** `simulator/`, `projects/` und die Stores in `components/src/stores` bleiben unverändert die Wahrheit. Die neue Oberfläche liest sie und schickt ihnen Aktionen. Sie kopiert keinen Zustand, den ein Store schon hält.
5. **Keine neue Bibliothek ohne Rechnung.** Wer eine Abhängigkeit hinzufügt, schreibt in die Aufgabe, was sie kostet (Bytes, Pflege, Lernaufwand) und was sie spart. Die einfachste tragfähige Lösung gewinnt. Für Welle 0 ist genau eine neue Abhängigkeit vorgesehen: `@axe-core/playwright`, nur in `e2e/` (Entscheidung des Nutzers).

## 2. Was bleibt, was neu ist

| Bereich | Bleibt (unverändert oder als Baustein) | Wird ersetzt oder entfällt | Neu |
|---|---|---|---|
| Kern | `simulator/`, `projects/`, `components/src/stores/*` (besonders `chip.store.ts`, `progress.store.ts`, `progress.badges.ts`) | – | – |
| Plattform | `web/src/platform.ts` (`isNative`, `haptic`, `share`, `pickFiles`, `appFiles`, `setKeyboardAccessoryBarVisible`), Spiegel in die Dateien-App, `web/capacitor.config.ts` (`KeyboardResize.Body`) | – | – |
| Zustand in React | `components/src/react.ts` (`useImmerReducer`), RxJS-`Clock` | – | `mobil/zustand/` (Automat-Hook, Bildschirmzustand) |
| Rückmeldung | `web/src/shell/feedback.ts` (`feedbackFor`, `signal`, `animationsOn`) | Partikel in `celebration.tsx` (K6), `CHIP_USES` | `mobil/theme/bewegung.ts` (Dauern aus Tokens) |
| Editor | `web/src/shell/CodeMirror.tsx`, `allowedParts` und `partSignature` aus `part_picker.tsx` | Monaco (K2), `symbolbar.tsx` für HDL, Dialog aus `part_picker.tsx` | Tastaturzeile, Bauteil-Blatt (K2) |
| Hülle | `web/src/shell/settings*.tsx` (Inhalt wandert nach „Ich“), `touch.ts` als Vorlage für Gesten | `header.tsx`, `tabbar.tsx`, `segments.tsx` (Dock), `pages/projects.tsx`, `pages/more.tsx`, Pico-CSS für neue Seiten | `mobil/nav/`, `mobil/ui/`, `mobil/ebenen/` |
| Dialoge | – | `components/src/dialog.tsx` (bleibt für alte Werkzeugseiten) | `mobil/ebenen/` |
| Alte Werkzeuge (CPU, ASM, VM, Compiler, Bitmap) | Seiten unter `web/src/pages/` mit A2-Layout | – | Hülle „Werkzeug“ im Stapel, siehe 6.4 |
| Texte | Lingui 6, Quelle Englisch, D1 liefert Deutsch | – | Test-Locale `lang` (gestreckte Texte), siehe 9 |

## 3. Ordner unter `web/src/mobil/`

```
web/src/mobil/
  theme/        tokens.gen.css, tokens.gen.ts (erzeugt), theme.ts, bewegung.ts, schrift.ts
  ui/           Grundbausteine: *.tsx + *.module.css + *.zustaende.tsx
  ebenen/       Stapel für Blätter und Modale, Fokus, inert, Wischen
  zustand/      useAutomat, useBildschirmZustand, Generationszähler
  nav/          Tabs, Stapel je Tab, Rückkehr-Regel, URL-Spiegel
  kapitel/      Manifeste: index.ts, 01.ts, werkzeuge.ts
  assets/       symbole/*.svg, Logo
  werkbank/     K2, K3, K4 (schaltplan/)
  platine/  bauplan/  ich/   K5
  lernen/       B3
  katalog/      Katalogseite aller Grundbausteine und Bildschirme (nur Dev-Server und Katalog-Lauf)
```

Abhängigkeiten zeigen nur nach unten: Seiten → `ui/`, `ebenen/`, `zustand/`, `kapitel/` → `theme/` → nichts. `ui/` importiert keine Seite und keinen Store. Eine Strukturprüfung erzwingt das (qualitaet.md, Stufe 2).

## 4. Token und Theme

### 4.1 Eine Quelle, erzeugte Ausgaben

`docs/design/tokens.json` ist die einzige Quelle. Das Skript `web/scripts/tokens.mjs` erzeugt daraus:

- `web/src/mobil/theme/tokens.gen.css`: CSS-Variablen `--farbe-*`, `--abstand-*`, `--radius-*`, `--dauer-*`, `--kurve-*`, `--schrift-*`, `--groesse-*`, `--schatten-*`, `--strich-*`, je unter `:root[data-theme="light"]` und `[data-theme="dark"]`.
- `web/src/mobil/theme/tokens.gen.ts`: dieselben Namen als TypeScript-Literaltypen (`type Abstand = "1" | "2" | …`, `type Farbe = …`, `type Dauer = …`), damit Props wie `abstand="3"` geprüft werden.

Beide Dateien werden eingecheckt. Ein Unit-Test erzeugt sie im Speicher neu und vergleicht (Drift-Test). Wer `tokens.json` ändert und das Skript nicht laufen lässt, bekommt einen roten Test mit dem Befehl zur Behebung in der Meldung. So braucht der Build keinen zusätzlichen Schritt, und `npm run check` bleibt bei 3 s.

**Warum CSS statt SCSS.** K0 nennt `tokens.scss`. Biome lintet CSS, aber nicht SCSS. Die Regeln gegen Rohwerte (qualitaet.md 1.1) laufen nur auf CSS. Die neue Oberfläche nutzt deshalb CSS Modules (`*.module.css`, von Vite ohne Zusatz unterstützt) mit nativem Verschachteln, das WebKit seit iOS 17 kann. Sass bleibt für die alten Seiten installiert.

### 4.2 Lücken in `tokens.json`

`theme.md` nennt Werte, die `tokens.json` nicht enthält. Ohne sie müssten Grundbausteine Rohwerte schreiben. Erledigt: Die Designer-Session hat sie in `tokens.json` ergänzt (`774951e`), eine zweite Quelle entfällt.

| Gruppe | Werte aus `theme.md` |
|---|---|
| Typo-Skala (Größe/Zeile/Gewicht) | Titel groß 34/40/700, Titel 22/28/600, Überschrift 17/22/600, Fließtext 17/26, Text 17/22, Neben 16/21, Fuß 13/18, Gruppe 13/18/600 +0,06 em, Code 16/24, Ziffern 15/20/500 |
| Striche | 1,5 / 2,5 / 3 pt |
| Schatten | Blatt hell `0 -2 24 rgba(28,35,51,.10)`, dunkel `rgba(0,0,0,.45)` |
| Größen | Ziel 44, Taste 40×44, Baustein 76, Navigationsleiste 44, Tab-Leiste 49 + 34, Blatt-Stufen 96 / 46 % / groß, Tastaturzeile 48, Werkzeugleiste 52, Segment 32 |
| Sonstiges | Abdeckung 92 %, Fokusring 3 pt mit 2 pt Abstand, Varianten für erhöhten Kontrast |

Widerspruch: `row-stagger` ist in `tokens.json` 30 ms, in `theme.md` und K6 120 ms je Zeile bis 8 Zeilen, darüber 30 ms. Entschieden: `row-stagger` 120, `row-stagger-long` 30, `row-stagger-threshold` 8, `row-stagger-max` 1500.

### 4.3 Theme, Schrift, Bewegung

- `theme.ts` liest „Darstellung: Auto | Hell | Dunkel“ und setzt `data-theme` am Wurzelelement. „Auto“ folgt `prefers-color-scheme`. Erhöhter Kontrast folgt `prefers-contrast: more` und setzt `data-kontrast="mehr"`.
- `bewegung.ts` exportiert `dauer(name: Dauer): number`. Unter `prefers-reduced-motion: reduce` oder bei ausgeschalteten Animationen (`animationsOn()` aus `feedback.ts`) liefert es 0, außer für `tap` (K0, Kriterium 3). Im CSS setzt eine Regel in `tokens.gen.css` dieselben Variablen unter `@media (prefers-reduced-motion: reduce)` und `[data-bewegung="aus"]` auf `0ms`. JavaScript-Zeitgeber und Web Animations nehmen ihre Dauer nur aus `dauer()`.
- `schrift.ts` regelt Dynamic Type, siehe Abschnitt 9.

### 4.4 Symbole und Bilder

- Symbole liegen als SVG in `web/src/mobil/assets/symbole/`. `<Symbol name="…">` ist der einzige Weg, sie zu zeigen. `name` ist ein Literaltyp, den eine `import.meta.glob`-Liste erzeugt, sodass ein Tippfehler ein Typfehler ist. Farbe kommt aus `currentColor`, Größe aus dem Token `--groesse-symbol-*`.
- Die Material-Symbols-Schrift (`@material-symbols/font-400`) bleibt für die alten Seiten. Die neue Oberfläche lädt sie nicht.
- App-Symbol: `web/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` (1024 × 1024, universell). Logos in `web/public/` (`logo_192.png`, `logo_512.png`, `favicon.svg`). Eine Prüfung der Größen und des fehlenden Alphakanals steht in qualitaet.md 2.4.

## 5. Grundbausteine (`ui/`)

Nur diese Bausteine berühren Tokens. Jeder hat eine Datei `*.zustaende.tsx`, die alle seine Zustände als Liste beschreibt. Die Katalogseite und die Laufzeitprüfung lesen diese Listen (qualitaet.md, Stufe 3).

### 5.1 Gerüst

| Baustein | Aufgabe | Wichtige Regeln |
|---|---|---|
| `Bildschirm` | Wurzel jedes Stapel-Bildschirms | Einziger Ort für `env(safe-area-inset-*)` und den Abstand zur Tastatur. Scrollt selbst, merkt sich die Scrollposition je Schlüssel, ohne zu rendern. Entscheidet über Haarlinie (`data-gerollt`) und kleinen Titel (`data-titel-weg`), direkt am Element. Mit `grosserTitel` rollt der Titel mit und `Bildschirm` baut die Leiste selbst. Kein `100vh`, nur `100dvh`. |
| `Navigationsleiste` | Titel, Zurück, bis zu zwei Aktionen | Höhe 44. `gross`: Leiste zum großen Titel, ohne Knöpfe ohne eigenen Platz. Passt der Zurück-Text nicht ganz, bleibt nur der Pfeil (gemessen, direkt am Element). Zurück löst `nav.zurueck()` aus, nie `history.back()`. |
| `TabLeiste` | `Bauen | Lernen | Ich` | Höhe 49 plus Safe Area. Bleibt bei großer Schrift einzeilig (Abschnitt 9). |
| `Stapel`, `Reihe`, `Raster` | Layout | Props `abstand`, `ausrichtung`, `umbruch` nur als Token-Typen. Kein `className`, kein `style` von außen. |
| `Abschnitt` | Gruppe mit Überschrift | Überschrift in Typo „Gruppe“. |

### 5.2 Inhalt

| Baustein | Aufgabe |
|---|---|
| `Text` | Jede sichtbare Zeichenkette. Prop `art` aus der Typo-Skala. Setzt `overflow-wrap: anywhere` und `hyphens: auto`. Prop `zeilen` begrenzt mit Auslassungszeichen und zeigt den ganzen Text als `title`/a11y-Name. |
| `Code` | SF Mono, Typo „Code“ oder „Ziffern“, `tabular-nums`. Bricht nicht um, scrollt waagrecht. |
| `Symbol` | siehe 4.4 |
| `Karte` | Fläche mit Radius `card`. Varianten: still, betont, Hinweis. |
| `Liste`, `Zeile` | Zeilen mit Ziel ≥ 44. Zeile ist entweder Text oder Knopf, nie beides verschachtelt. |
| `Pin` | Ein Ein- oder Ausgang mit Wert 0/1 oder Bitzeile. Antippen schaltet; Zielfläche ≥ 44 auch bei kleiner Darstellung. |
| `Baustein` | Chip auf Platine und im Schaltplan, 76 pt, Zustände offen, rot, grün, als Nächstes, gesperrt. |
| `Leerzustand` | Symbol, Satz, optional ein Knopf. |
| `Fehler` | Fehlertext mit optionalem „Zum Fehler“ und „Nochmal“. |
| `Laden` | Zeigt sich erst nach 300 ms (kein Flackern), dann mindestens 500 ms (kein Blitzen). |
| `Fortschritt` | Ring oder Balken, Wert 0…1. |

### 5.3 Bedienung

| Baustein | Aufgabe | Wichtige Regeln |
|---|---|---|
| `Knopf` | Jede Aktion | Varianten primär, sekundär, still, zerstörend, nur Symbol (dann Pflicht-`label`). Ziel ≥ 44 × 44. `onDruck` darf ein Promise liefern; solange es läuft, ist der Knopf `aria-busy` und nimmt keinen zweiten Druck an. Haptik über `feedbackFor`. |
| `Segment` | `Text | Schaltplan`, Blatt-Reiter | Höhe 32, Zielfläche ≥ 44 durch Polster. |
| `Schalter` | An/Aus | |
| `Eingabe` | Textfeld | Schrift ≥ 16 px (sonst zoomt iOS), `enterkeyhint` Pflicht, kein `autocorrect`/`autocapitalize` für Code. |
| `Tastaturzeile` | Leiste über der iOS-Tastatur | Höhe 48, sitzt am `visualViewport`. Inhalt kommt aus K2. |
| `Toast` | Kurze Meldung | Über `ebenen/`, nie zwei zugleich; ein neuer ersetzt den alten. `role="status"`. |

### 5.4 Ebenen (`ebenen/`)

`Blatt` und `Modal` sind Grundbausteine, aber ihre Verwaltung ist zentral, damit nie zwei unbeabsichtigt offen sind und der Fokus immer zurückkehrt.

**Modell.** Ein reiner Reducer `ebenenReducer(zustand, aktion)` hält einen Stapel von Einträgen `{ id, art: "blatt" | "modal" | "toast", stufe?, ausloeser: ElementRef, erlaubtDarueber: boolean }`. Aktionen: `oeffnen`, `schliessen(id, grund)`, `stufe(id, stufe)`, `alleSchliessen`. Regeln im Reducer, nicht in Komponenten:

- Ein `modal` öffnet nur über einem leeren Stapel oder über einem Eintrag mit `erlaubtDarueber`. Sonst ersetzt es den obersten Eintrag desselben Ursprungs (kein Doppel durch Doppeltipp).
- Dieselbe `id` zweimal öffnen ändert nichts.
- `schliessen` nimmt nur den obersten Eintrag; ein Schließen eines tieferen Eintrags schließt alles darüber mit.
- Das Werkbank-Blatt ist ein dauerhaftes Blatt (`art: "blatt"`, nie geschlossen, nur Stufen 96 / 46 % / groß). Es zählt nicht als offenes Modal.

**Darstellung.** `<EbenenWurzel>` liegt einmal unter `App`. Sie rendert die Einträge über ein Portal in eine eigene Schicht. Für jeden modalen Eintrag setzt sie `inert` auf alle Geschwister der Schicht und `role="dialog" aria-modal="true"` auf den Eintrag. Kein `<dialog>.showModal()`, weil `tastenkuerzel.md` §5 `showModal` verbietet (Escape wäre ein Tastenkürzel). Beim Öffnen geht der Fokus auf das erste Element mit `data-autofokus` oder den Titel. Beim Schließen geht er an `ausloeser` zurück, und wenn der nicht mehr im Dokument ist, an die Navigationsleiste.

**Aufbau.** `ebene.tsx` hält Stapel, Portal und Zurück-Wischen, `rahmen.tsx` zeichnet und bewegt, `abbild.ts` zeigt das Schließen. Der Rahmen von `Blatt` und `Modal` ist ein einziger nativer Roller: erst ein durchsichtiger Freiraum von einer Höhe, dann die ganze Fläche mit Griff, Überschrift und Inhalt. Die Rollstellung ist die Lage des Blatts. 0 heißt hinausgeschoben, die *Ruhelage* (`min(Höhe des Rollers, Höhe der Fläche)`) heißt offen, darüber rollt der Inhalt. Darum rollt die Überschrift mit, und ein Zug führt ohne Absetzen vom Ende des Inhalts bis zum Schließen. Kein Inhalt eines Blatts rollt selbst senkrecht; Ausnahmen sind der vergrößerte Hack-Bildschirm und die Rollfelder des Werkbank-Blatts. Wohin ein losgelassenes Blatt geht, rechnet `ruhelage.ts` ohne DOM: mit Schwung in dessen Richtung, sonst unter 60 % der Ruhelage zu und darüber zurück. 

*Wer bewegt.* Unter dem Finger und im Inhalt rollt WebKit. Dass Schwung aus dem Inhalt an der Oberkante endet, macht `scroll-snap` mit dem Blatt als einzigem Einrastpunkt: JavaScript erfährt die Rollstellung zwei bis drei Bilder zu spät und könnte nur zurückspringen. Der Freiraum darf kein Einrastpunkt sein, sonst schließt das Blatt gleich nach dem Öffnen. Ist das Blatt selbst verschoben (`data-verschoben`), ist das Einrasten aus, weil WebKit beim Loslassen in einem Bild spränge; dann gleitet es per `transform` (`gleiten.ts`). Auf einem Element läuft immer nur eine Bewegung, eine neue übernimmt den Rest der alten (`gleiteWeiter`). Wo ein Finger das Blatt ziehen soll, darf nichts `touch-action: none` haben, und der Roller muss selbst Zeiger annehmen.

**Werkbank-Blatt.** `DauerBlatt` nutzt Roller, Fläche und Griff des Rahmens, geht aber nie zu. Rollstellung 0 ist „klein“, dann kommen „mittel“ und „groß“, darüber rollt der Inhalt. Kopf und „Test“ bleiben stehen, weil sie ein Bedienfeld sind; nur bei AX-Schrift rollen sie mit. „Groß“ endet unter dem Element `unter` (Ansichtswahl), das vermessen wird. `blatt_stufen.ts` ordnet Lagen den Stufen zu.

- *Mit Schwung* rastet WebKit an drei Punkten ein. *Hält der Finger an*, rastet die App in die nähere Stufe, denn WebKit ging im Simulator weiter in Zugrichtung (bei 94 von 358 pt losgelassen nach „groß“). Griff und Testlauf setzen die Rollstellung sofort und gleiten per `transform` nach. Solange ein Finger aufliegt, stellt die App nichts.
- *Eingerastet wird nur nach einem Finger* (`data-rastet`), sonst holte WebKit zurück, was der Fokus ins Bild rollt. Der `touchstart` ist nicht passiv: Sonst rollt ein schneller Wischer los, bevor das Einrasten an ist (Sprung 443 → 556 pt).
- *In Ruhe* schneidet `clip-path` den Roller aus, die Seite darüber bleibt bedienbar. In „klein“ erscheint der Inhalt erst beim Rollen (`data-bewegt`): Wird beim Berühren etwas Antippbares sichtbar, schickt iOS keinen Klick.
- *Rollfelder* im Blatt (`data-rollfeld`, Tabelle und Speicherliste) rollen erst in „groß“ mit dem Finger, vorher zieht er das Blatt.
- *Drehen* klemmt die Rollstellung und meldet es wie ein Rollen. Eine Lage zählt darum nur, solange der Roller so hoch ist wie beim letzten Stellen.

Der Vorversuch im Simulator hat das entschieden: Loslassen, Wischer und Testlauf unter dem Finger gleiten, kein Schritt über 24 % des Wegs. Messwerte in [u5-sicht.md](../mobil/uebergabe/u5-sicht.md).

**Schließen.** Das Blatt hinausschieben, egal wo der Finger liegt, Tipp auf den Griff, Tipp auf die Abdeckung (Opazität 25 %), „Fertig“ bzw. „Abbrechen“, Zurück-Wischen vom linken Rand. Zurück schließt zuerst die oberste Ebene, erst dann den Bildschirm. Diese Reihenfolge sitzt in `nav/`, das vor `zurueck()` `ebenen.hatModal()` fragt. Beim Schließen hängt React die Ebene sofort aus, Stapel, Fokus und `inert` sind frei, und derselbe Knopf kann sie gleich wieder öffnen. Hinaus gleitet nur ein Abbild (`cloneNode`), `inert` und ohne `role`. Es entsteht beim Abbau des Rahmens, gilt also für jeden Besitzer, auch für einen, der die Ebene nur bedingt einhängt oder selbst verschwindet. Niemand muss auf das Ende der Bewegung warten.

**Nicht-modales Blatt.** `<Blatt modal={false}>` ist ein Blatt, das die Seite nicht sperrt: kein `inert`, kein `aria-modal`, keine Abdeckung und keine Randzone. Es bleibt fest auf der niedrigen Höhe `--groesse-sheet-medium`, die Seite darüber bleibt bedienbar und läuft weiter. Ein Tipp daneben schließt es nicht; es geht nur über „Fertig“, den Griff, Hinausschieben, oder wenn sein Besitzer verschwindet. Zurück gehört ihm nicht (`hatModal` ist falsch). Der Fokus geht wie beim Modal beim Öffnen hinein und beim Schließen an den Auslöser. Ein Modal legt sich darüber, ohne es zu ersetzen; ein weiteres nicht-modales Blatt ersetzt es. Erster Nutzer ist die Hack-Tastatur.

**Menü und Rückfrage.** `ui/menue` ist ein `Blatt`, `ui/rueckfrage` ein `Modal`. Führt eine Menüzeile weiter, ersetzt die neue Ebene das Menü im selben Schritt: Der Besitzer setzt nur, was offen ist. Das Menü gleitet dabei als Abbild hinaus.

**Komponenten in `components/`.** K7 baut die Hack-Tastatur als Blatt, aber `components/` darf `web/src/mobil/` nicht importieren (Paketreihenfolge). Deshalb liefert `components/` nur Inhalt und Zustand (Haltetasten, Abbildung `keyPressToHackCharacter`), und `web/` legt ihn in ein `Blatt`. Das ist ein Zusatzkriterium für K7 in [welle-0.md](welle-0.md).

## 6. Navigation (`nav/`)

### 6.1 Modell

Ein reiner Reducer hält je Tab einen Stapel von Bildschirmen `{ art, parameter, schluessel }` und den aktiven Tab. Aktionen: `tab(t)`, `oeffnen(bildschirm)`, `zurueck()`, `zurueckBis(art)`, `ersetzen(bildschirm)`. Das Tippen auf den aktiven Tab springt zur Wurzel seines Stapels (iOS-Verhalten).

**Warum kein Router-Stapel.** React Router 7 kennt nur einen Verlauf. Drei unabhängige Stapel, Zurück-Wischen mit Live-Vorschau des darunterliegenden Bildschirms und gemountete Bildschirme lassen sich damit nur gegen das Werkzeug bauen. Der eigene Reducer ist klein und vollständig testbar. React Router bleibt für die alten Werkzeugseiten und verschwindet mit ihnen.

**URL nur als Spiegel.** `nav/` schreibt den Zustand mit `history.replaceState` in die URL (`/bauen/platine/01/werkbank/Not`), damit ein Neuladen und die e2e-Tests per Deep Link starten. Beim Start liest es die URL einmal. `pushState` wird nicht benutzt, sodass der Browser-Zurück-Knopf im Web keine zweite Wahrheit erzeugt.

### 6.2 Gemountet bleiben, Zustand behalten

Bildschirme unter dem obersten bleiben gemountet, aber `inert` und `content-visibility: hidden`. Dadurch gehen Scrollposition, Eingaben, Editor-Inhalt und Blatt-Stufe beim Zurück nicht verloren. Was einen Neustart der App überleben soll (Rückkehr-Regel: innerhalb von 30 Minuten dorthin, wo man war), speichert `useBildschirmZustand(schluessel, anfang)` in `localStorage` unter `/mobil/bildschirm/<schluessel>`. Die zuletzt offene Datei speichert K1 wie geplant über `progress.opened(project, file)`.

### 6.3 Übergänge

Hinein: von rechts, `--dauer-ui` mit `--kurve-ease-out`. Zurück-Wischen folgt dem Finger und entscheidet beim Loslassen nach Weg (> 35 % Breite) oder Geschwindigkeit. Die Lage steht während des Zugs direkt an den Elementen, ein abgebrochener Zug gleitet zurück (`ebenen/gleiten.ts`). Unter reduzierter Bewegung wird überblendet statt geschoben, ebenfalls über `dauer()`.

### 6.4 Alte Werkzeuge

CPU, Assembler, VM, Compiler und Bitmap behalten ihr A2-Layout (`umsetzung.md`). Sie erscheinen als Bildschirm `werkzeug` im Stapel „Bauen“ (Werkzeugkasten im Bauplan). Die Hülle `<WerkzeugBildschirm>` setzt `Bildschirm` und `Navigationsleiste` darum und rendert die alte Seite darin. Die Regeln aus qualitaet.md gelten für die Hülle, nicht für die alte Seite; Strukturprüfung und Lint nehmen `web/src/pages/` aus.

## 7. Kapitel als Daten (`kapitel/`)

### 7.1 Manifest

```ts
// web/src/mobil/kapitel/typen.ts
export interface KapitelManifest {
  nummer: number;                    // 1 … 12
  titel: MessageDescriptor;          // Lingui msg`…`
  werkzeug: WerkzeugId;              // "hdl" für 1–5, später "asm", "vm", "jack"
  grundstein?: ChipName;             // "Nand" in Kapitel 1
  gruppen: { titel: MessageDescriptor; chips: ChipName[] }[];
  blattReiter: BlattReiterId[];      // ["auftrag", "test", "pins"]
  auftrag: Record<ChipName, MessageDescriptor>;
  wiederIn: Record<ChipName, number[]>; // nur Kapitelnummern, für K6
}
```

- `kapitel/index.ts` listet alle Manifeste. Kapitel ohne Gestaltung haben ein Manifest mit `werkzeug` und leeren `gruppen`; die Platine zeigt dann den Werkzeugkasten-Eintrag.
- `kapitel/werkzeuge.ts` ordnet `WerkzeugId` dem Bildschirm zu, der eine Datei öffnet (`hdl` → Werkbank, sonst `WerkzeugBildschirm`).
- Texte im Manifest sind `msg`-Deskriptoren, keine fertigen Zeichenketten, weil Modul-Daten vor dem Aktivieren der Sprache geladen werden.
- `wiederIn` nennt nur Kapitelnummern. Das hält den Lernschutz: Kein Manifest verrät, welche Bauteile ein offener Chip enthält. K6 liest es statt `CHIP_USES`.

### 7.2 Prüfungen am Manifest (Unit)

- Die Chips aller Gruppen sind genau die Chips des Projekts in `CHIP_PROJECTS`, in derselben Reihenfolge (Lernschutz: Namenslisten in fester Reihenfolge).
- Jeder Chip hat einen Auftrag.
- `wiederIn` enthält nur Kapitel größer als das eigene.
- `blattReiter` und `werkzeug` sind bekannte IDs (Typprüfung).

## 8. Zustandsmodelle (`zustand/`)

### 8.1 Form

Jeder Automat ist eine reine Funktion `(zustand, ereignis) => zustand` mit Zuständen als vereinigtem Typ:

```ts
type Testlauf =
  | { art: "bereit" }
  | { art: "laeuft"; generation: number; zeile: number }
  | { art: "fertig"; generation: number; ergebnis: Ergebnis }
  | { art: "abgebrochen"; generation: number }
  | { art: "fehler"; generation: number; meldung: Fehlermeldung };
```

`useAutomat(reducer, anfang)` ist ein dünner Hook um `useReducer` (kein Immer nötig, die Zustände sind klein). Die großen Stores bleiben bei `useImmerReducer`.

**Generationszähler.** Jede asynchrone Arbeit (Testlauf, Parsen, Dateizugriff) trägt die Generation, mit der sie gestartet wurde. Ein Ergebnis mit alter Generation verwirft der Reducer. Damit zeigt ein abgebrochener oder überholter Lauf nie einen falschen Status.

**Warum kein XState.** XState kostet etwa 15 kB gzip und eine eigene Denkweise. Die Automaten hier haben 3 bis 6 Zustände ohne Parallelität und Historie. Ein vereinigter Typ plus `switch` mit `never`-Prüfung gibt dieselbe Sicherheit, und Tests sind gewöhnliche Vitest-Tests.

### 8.2 Liste der Automaten

| Automat | Ort | Zustände | Aufgabe |
|---|---|---|---|
| Navigation | `nav/modell.ts` | Tab, Stapel je Tab | K1 (W0-5 liefert den Reducer) |
| Ebenen | `ebenen/modell.ts` | Stapel der Ebenen | W0-4 |
| Blatt-Stufe | `ebenen/blatt_stufen.ts` | klein, mittel, groß | W0-4 |
| Geste | `ebenen/geste.ts` | ruhend, gedrückt, ziehend, entschieden | W0-4, K4 nutzt ihn |
| Testlauf | `werkbank/testlauf.ts` | siehe oben | K3 |
| Verbinden | `werkbank/schaltplan/verbinden.ts` | ruhend, Quelle gewählt, Name fragen | K4 |
| Abschluss | `werkbank/abschluss.ts` | verborgen, Stempel, Karte | K6 |

### 8.3 Gesten

Pointer Events mit einem reinen Gestenreducer (Eingang: `down`, `move`, `up`, `cancel` mit Zeit und Ort; Ausgang: `tippen`, `langerDruck`, `ziehen(dx, dy)`, `wischen(richtung, tempo)`). Die Schwellen (10 pt Weg, 500 ms langer Druck) sind Tokens. `touch-action` setzt nur der Grundbaustein. Keine Gestenbibliothek: `web/src/shell/touch.ts` zeigt, dass das Muster im Projekt schon trägt, und eine Bibliothek würde die Zustände vor den Tests verstecken.

## 9. Text, lange Wörter und Dynamic Type

### 9.1 Dynamic Type bis AX5

Entscheidung des Nutzers: Die App folgt der iOS-Textgröße bis zur größten Stufe AX5. Dort ist Fließtext 53 pt statt 17 pt.

- Nativ setzt `schrift.ts` am Wurzelelement `font: -apple-system-body`. WebKit übernimmt damit die Systemgröße als Wurzelgröße. Im Web bleibt sie 17 px.
- Alle Typo-Tokens sind in `rem` relativ zu 17 px. Abstände bleiben in pt, außer Innenabständen von Textflächen, die in `em` mitwachsen.
- Ab einer Wurzelgröße über 23 px (xxxL) setzt `schrift.ts` `data-schrift="ax"`. Grundbausteine schalten dort per Container Query auf das AX-Layout: Reihen werden Stapel, Karten volle Breite, Bausteine auf der Platine zweispaltig.
- Leisten (Tab-Leiste, Tastaturzeile, Navigationsleiste) wachsen nur bis 1,35 × und zeigen bei AX ein großes Popup beim langen Druck, wie iOS. Ob das so bleiben darf und wie Platine und Schaltplan bei AX aussehen, entscheidet die Designer-Session. Es ist eine offene Frage in [welle-0.md](welle-0.md).
- Prüfungen setzen die Wurzelgröße auf 17, 23 und 53 px (Standard, xxxL, AX5). Das bildet Dynamic Type im Browser genau genug nach, weil alle Typo-Tokens daran hängen.

### 9.2 Lange Texte

- Deutsch ist im Mittel 30 % länger als Englisch, einzelne Wörter viel mehr („Eingangsbelegung“). Bis D1 deutsche Texte liefert, gibt es die Test-Locale `lang`: ein Skript leitet aus dem englischen Katalog Texte ab, die 40 % länger sind und je Satz ein Wort von 24 Zeichen enthalten. Sie wird nur in Tests aktiviert, nicht in der App.
- `Text` setzt `lang` am Element passend zur aktiven Sprache, damit `hyphens: auto` deutsch trennt.
- Kein Grundbaustein hat eine feste Breite für Text. Abgeschnitten wird nur über `Text zeilen={n}`, und dann ist der ganze Text erreichbar.

## 10. Tastatur und Safe Area

- `KeyboardResize.Body` (Capacitor) verkleinert den Body, wenn die Tastatur aufgeht. `Bildschirm` nutzt `100dvh` und legt die Tastaturzeile an den unteren Rand des `visualViewport`. Damit liegt kein Eingabefeld unter der Tastatur.
- `Bildschirm` scrollt das fokussierte Feld mit `scrollIntoView({ block: "nearest" })` in den sichtbaren Bereich, wenn `visualViewport` schrumpft.
- Safe Areas (oben 59, unten 34 auf dem iPhone 15) setzt nur `Bildschirm` bzw. `TabLeiste` über `env(safe-area-inset-*)`. Eine Lint-Regel verbietet `env(` außerhalb von `ui/` und `ebenen/`.

## 11. Texte, Lernschutz, Barrierefreiheit im Framework

- Jeder sichtbare Text kommt über Lingui. Grundbausteine nehmen `ReactNode` für Inhalt, aber `label`-Props sind `string` aus `` t`…` ``.
- Lernschutz im Framework: `Eingabe` und der Editor schalten Autovervollständigung, Korrektur und Vorschläge ab. Keine Komponente fügt etwas nach `=` ein. Der Schaltplan zieht keine Drähte selbst. Bauteillisten kommen nur aus `allowedParts` in fester Reihenfolge.
- Jeder Knopf hat einen Namen. Jede Ebene hat einen Titel als `aria-labelledby`. Fokusring 3 pt mit 2 pt Abstand über `:focus-visible`.

## 12. Bibliotheken

| Bibliothek | Entscheidung | Begründung |
|---|---|---|
| Neue CSS-Lösung (Tailwind, CSS-in-JS) | nein | CSS Modules sind in Vite eingebaut, Biome lintet sie, Tokens sind CSS-Variablen. |
| Router-Stapel (Ionic, Framework7) | nein | Bringt eine eigene Komponentenwelt mit; die Stapel sind ein kleiner Reducer. |
| XState | nein | Siehe 8.1. |
| Gesten (use-gesture, Hammer) | nein | Siehe 8.3. |
| Bottom-Sheet-Bibliothek | nein | Stufen, Wischen und Fokus hängen am Ebenenreducer; eine Bibliothek hätte ihren eigenen Zustand. |
| `@axe-core/playwright` | ja, nur `e2e/` | Vom Nutzer bestätigt. Findet a11y-Fehler, die keine eigene Regel abdeckt; läuft nur im Katalog-Lauf. |
| Bildvergleich (Playwright `toHaveScreenshot`) | nein | Entscheidung des Nutzers: Regeln statt Bilder. Siehe qualitaet.md. |

# N3 Sichtprüfung: Kaltstart im iOS-Simulator

Prüfer: Umsetzer N3. Gerät: iPhone 15 (iOS 27.0), Debug-Build der App aus `web/ios/App` (`npm run ios:sync -w web`, dann `xcodebuild` für den Simulator). Der Simulator läuft hier nur als *Aussehen* hell/dunkel (`xcrun simctl ui … appearance`), die App wurde je Lauf beendet (`simctl terminate`) und neu gestartet (`simctl launch`). Während des Starts lief eine Schleife von je 20 Bildschirmfotos (`simctl io … screenshot`), etwa ein Bild alle 0,2 bis 0,3 s. Ich habe die Bilder selbst angesehen. Doppelte Bilder (gleicher Hash) sind gelöscht, die Reihenfolge steht in den Namen.

Ordner: [`n3-sicht/`](n3-sicht/)

## Dunkel (`kalt-dark-*.jpg`)

| Bild | Zustand |
|---|---|
| 01 | Der Start-Zoom von iOS: das Symbol wächst zur Karte in Papierfarbe (`#14161C`) |
| 02 | Vollbild in Papierfarbe, noch ohne Inhalt |
| 11 | Vollbild in Papierfarbe, die Seite lädt |
| 19 | Werkbank „Not“, Navigation, Blatt unten, Editorfläche noch leeres Papier |
| 20 | Die Seite steht, mit Code im Editor |

Kein weißes oder blaues Bild, kein Text „Initializing...“, kein „Loading...“. Der Übergang von Startbild zu Web-Inhalt hat keinen sichtbaren Helligkeitssprung (Papier gegen Papier).

## Hell (`kalt-light-*.jpg`)

| Bild | Zustand |
|---|---|
| 01 | Start-Zoom, Karte in Papierfarbe (`#F8F4EA`) |
| 02 | Vollbild Papier, ohne Inhalt |
| 06 | Vollbild Papier, die Seite lädt |
| 11 | Navigationsleiste „Not“ steht, Inhalt noch leer, Papier |
| 12 | Werkbank mit Code im Editor, Blatt unten |
| 16 | Die Seite steht |

Kein Weiß, kein Blau, kein Text vor der Seite. Beim ersten Lauf stand in einem Bild kurz rohes „Loading...“ links oben (Suspense-Ersatz des Editors in `shell/editor.tsx`); das war ein Verstoß gegen R7 und ist behoben (Papierschirm), der zweite Lauf zeigt es nicht mehr.

## Befund und Grenzen

- Im Zoom-Bild von iOS (Bild 01) sieht man vor der Papierkarte kurz den Home-Bildschirm. Das ist das System, kein Teil der App.
- Die Farbe der WebView (`#14161C`) und die des LaunchScreens unterscheiden sich im dunklen Bild nur in der letzten Stelle; ΔL\* unter 1.
- Wechsel in der App (Kapitel, Werkbank, Tabs, Blatt, Modal, Randnotiz) sind nicht als Simulator-Sequenz aufgenommen. Das Screenshot-Raster der Simulatorbefehle ist mit 3 bis 5 Bildern je Sekunde zu grob für Übergänge von 150 bis 350 ms. Dafür messen die zwei E2E-Messer in `e2e/tests/mobile/ruhe.spec.ts` jedes Bild (`requestAnimationFrame`); sie fanden den alten Fehler nachweislich (Umkehrprobe: `cancel()` vor dem State-Update, Weiß als Abdeckung).
- Statt des iPhone 15 war das zuerst zugewiesene Gerät ein iPhone 17 Pro Max, das das System nach kurzer Zeit ausschaltete; die Läufe oben sind auf dem iPhone 15.

## Nachtrag: Tastatur (Tastaturzeile und Vorschlagsliste über der echten Tastatur)

Anlass: Im Simulator (iPhone 15, iOS 27.0, Bildschirmtastatur, ohne Hardware-Tastatur) lagen Tastaturzeile und Vorschlagsliste hinter der Tastatur.

**Ursache.** Das Plugin `@capacitor/keyboard` war nativ eingebunden und aktiv (`Package.swift` führt `CapacitorKeyboard`, das Log zeigt `KeyboardPlugin: resize mode - body`, `Accessory bar visible change 0`). Zwei Fehler lagen bei uns:
1. `useVerdeckt()` rechnete nur mit `visualViewport`. In der App ändert die Tastatur es nicht, also kam 0 heraus. Die Höhe meldet nur das Plugin (`keyboardWillShow`). Ein Hörer erst beim Einhängen der Zeile kommt zu spät: Die Tastatur öffnet sich beim Fokus, vor der Zeile. Darum hält `platform.ts` (`keyboard`) die Höhe ab App-Start vor, und `useVerdeckt()` liest sie per `useSyncExternalStore`, mit `visualViewport` als Rückfall (Web, Zoom).
2. `Keyboard.resize: body` verkleinerte die Seite nicht und hätte die Höhe doppelt gezählt. Jetzt `KeyboardResize.None` in `capacitor.config.ts`.
3. Die iOS-Formularleiste (∧ ∨ ✓) kam beim zweiten Öffnen zurück: `werkbank/tastaturzeile.tsx` (N2) schaltet sie beim Abbau der Zeile wieder ein, und iOS liest die Einstellung nur beim Anlegen der Tastatur. `setKeyboardAccessoryBarVisible(true)` in `platform.ts` tut deshalb nichts mehr; die Leiste bleibt in der App aus.

**Sicht (Bilder in `n3-sicht/`).**
| Bild | Zustand |
|---|---|
| `tastatur-1-na-vorschlag.png` | Werkbank `Not`, Editor, `Na` getippt: Vorschlagsliste („Nand a, b, out“) und Tastaturzeile sitzen direkt über der Tastatur, keine Formularleiste; der Vorschlag ließ sich antippen und wurde eingesetzt |
| `tastatur-2-nach-schliessen.png` | nach „Hide keyboard“ und erneutem Öffnen: Zeile wieder direkt über der Tastatur, keine Formularleiste |
| `tastatur-3-nach-schliessen-vorschlag.png` | danach `n` getippt: Vorschlagsliste erscheint wieder über der Zeile |

Beim Schließen der Tastatur geht die Zeile weg und das Blatt steht wieder unten (geprüft, kein Bild abgelegt).

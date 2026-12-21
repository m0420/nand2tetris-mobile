# N2: Sichtprüfung im iOS-Simulator

iPhone 15, iOS 27.0, Debug-Build der App (`npm run ios:sync -w web`, dann `xcodebuild` für den Simulator, dann `launch`). Chip `Not` in der Werkbank, Texteditor. Eingabe über die echte Bildschirmtastatur (Tipp auf Tasten). Alle Bilder habe ich selbst angesehen. Bilder liegen in `n2-sicht/`.

## Was gesehen wurde

| Bild | Zustand | Befund |
|---|---|---|
| `1-kopfkarte-hell.png` | Kaltstart, Hell | Der Kopfkommentar ist eine Karte („1–8 ▸ Header comment: Not gate“), Zeilen 1 bis 8 sind eingeklappt. Die Karte ist 44 pt hoch, die Zeilennummern springen von 1 auf 9. Darunter das Blatt mit dem stehenden Fehler („Line 14: expected "(" · Go to the error“) aus dem gespeicherten Entwurf. |
| `2-tippen-ruhig-hell.png` | Hell, direkt nach `n`, `d` | Beim Tippen von `nand` steht an der Zeile kein Fehlerblock, keine rote Zeile, keine Verschiebung. Die Zeile bricht nur um, weil der Kommentar dahinter steht. Das Blatt unten zeigt keinen Fehler. |
| `3-fehler-nach-pause-dunkel.png` | Dunkel, nach der Pause | Nach der Ruhezeit kommt der Fehler einmal, an der Stelle: roter Streifen, `expected "("` unter der Zeile, Blatt „Line 14“. Lesbar, Kontrast gut. |
| `4-liste-ueber-zeile-hell.png` | Hell, Tastatur eingeklappt | Die Vorschlagsliste („Nand · a, b, out“) sitzt über der Tastaturzeile, in voller Breite, Zeile mindestens 44 pt. Der Eintrag zeigt die Pins. |
| `5-tastatur-verdeckt-zeile.png` | Hell, Tastatur offen | **Befund, siehe unten.** |

Dunkel wurde nur mit Bild 3 gesehen, Hell mit 1, 2, 4 und 5. Die Kopfkarte im Dunkeln war in Bild 3 zu sehen (Karte, Rand, Kursivschrift lesbar).

## Befunde

1. **Die Tastaturzeile und die Liste liegen unter der echten Tastatur (Bild 5).** Die Seite wird nicht kleiner, wenn die Tastatur kommt, und `window.visualViewport` meldet keine Verdeckung. Dadurch bleibt `useVerdeckt()` bei 0, die Zeile sitzt bei `bottom: 0` hinter der Tastatur und ist nicht antippbar. Die Liste hängt an derselben Messung und liegt mit der Zeile darunter. Dasselbe zeigt sich an zwei weiteren Stellen: Die iOS-Formularleiste (∧ ∨ ✓) ist trotz `setKeyboardAccessoryBarVisible(false)` sichtbar, und `Keyboard: { resize: "body" }` verkleinert den Inhalt nicht. Das Plugin ist in `capacitor.config.json` als `KeyboardPlugin` eingetragen. Es sieht so aus, als greife es in diesem Simulator (iOS 27.0) nicht. Auf einem Gerät ist es nicht geprüft. H0 hatte dasselbe offen gelassen („Tastaturzeile nicht über der echten Tastatur“).
   - Die betroffenen Dateien gehören N3 (`web/src/mobil/ebenen/use_verdeckt.ts`, `web/capacitor.config.ts`) und `mobil/ui/tastaturzeile.*`, nicht mir. Ich habe sie nicht angefasst. Notiz: `n2-hinweis.md` im Notizordner.
   - Meine Seite ist so gebaut, dass sie mitzieht, sobald die Messung stimmt: Die Liste sitzt bei `calc(var(--vervollstaendigung-verdeckt) + var(--groesse-keyboard-row))` über der Tastatur, den Wert setzt `CodeMirror.tsx` aus `useVerdeckt()`. In Playwright (iPhone 15, Tastatur durch das Viewport simuliert) steht die Liste über der Zeile und über der Tastatur (`editor.spec.ts`).
2. **Die Vorschlagsliste blieb in einem Fall nach „Hide keyboard“ stehen**, als das Fenster dabei den Fokus an die Tastatur-Ebene verlor (Zustand nach `blur()`, die Tastatur kam danach auch nicht zurück). Nach einem Neustart der App war es nicht wieder zu sehen; in Playwright schließt die Liste beim Verlassen des Felds. Als offener Punkt vermerkt, nicht nachgestellt.
3. Auf `na` lag eine Rechtschreib-Wellenlinie der iOS-Tastatur (Bild 1 bis 3 vor der Korrektur). Der Editor setzte `autocorrect`, `autocapitalize` und `spellcheck` nicht. Jetzt setzt `CodeMirror.tsx` sie auf `off`, `off` und `false`, `editor.spec.ts` prüft es. Im Simulator nach der Korrektur nicht erneut angesehen.

## Nicht gesehen

- Das Blatt „Part +“ mit den Pins über der echten Tastatur: Die Taste liegt wegen Befund 1 unter der Tastatur und ließ sich nicht antippen. Das Blatt ist in Playwright (`bauteil_blatt.zustaende.tsx` im Katalog, `tastaturzeile.test.ts`, UI-Wächter) geprüft, nicht im Simulator.
- Die Taste „Next pin“ aus demselben Grund nur in Playwright.
- Das Gerät selbst.

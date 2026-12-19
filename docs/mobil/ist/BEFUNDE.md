# Ist-Zustand auf dem iPhone 15 (WebKit)

Gemessen am 2026-12-19 von `e2e/tests/mobile/ist-zustand.spec.ts` (Projekt `iphone15`, Tag `@ist`). Die Werte stammen aus Messungen im Browser, nicht aus Schätzungen. Gemessen wird der Ausgangszustand: Standardprojekt, keine geöffneten Dateien, Hochformat. Die Screenshots der Seiten liegen in diesem Ordner.

## Messregeln

- **Überlauf:** `scrollWidth` größer als `innerWidth` des Dokuments.
- **Bedienelemente unter 44 × 44 px:** sichtbare Buttons, Links, Eingabefelder, Auswahlen, Summaries, Tabs, Menüpunkte und Elemente mit `tabindex`; ohne die internen Felder des Monaco-Editors. Angegeben als "unter 44 × 44 px von Gesamtzahl".
- **Lauf-Knopf:** erster sichtbarer Lauf-Knopf der Seite (Tooltip `Run…`, auf dem Assembler `Translate all`, oder Text `Run`). "ja" heißt: er liegt beim Laden ganz im Viewport (393 × 852 pt), ohne Scrollen.
- **Editor:** erster sichtbarer Editor (Standardweg: Monaco). Antippen des Editors, dann Eingabe des Zeichens `Q`. "ja" heißt: Fokus und Zeichen erscheinen im Text. "von anderem Element verdeckt": die Mitte des Editors trifft ein anderes Element, Antippen ist nicht möglich.
- **Überlauf** prüft das Dokument, wie in der Aufgabe festgelegt. Ein Überlauf, den `overflow-x: hidden` abschneidet, kann damit unentdeckt bleiben.

## Ergebnis

| Seite | Geladen | Überlauf | Bedienelemente unter 44 × 44 px | Lauf-Knopf ohne Scrollen sichtbar | Editor fokussierbar und beschreibbar |
|---|---|---|---|---|---|
| /chip | ja | nein | 30 von 30 | ja | ja |
| /cpu | ja | nein | 36 von 36 | ja | nein (von anderem Element verdeckt) |
| /asm | ja | nein | 16 von 16 | ja | ja |
| /vm | ja | nein | 35 von 35 | ja | nein (von anderem Element verdeckt) |
| /compiler | ja | nein | 9 von 9 | ja | kein sichtbarer Editor |
| /bitmap | ja | nein | 31 von 32 | nein (kein Lauf-Knopf auf der Seite) | kein sichtbarer Editor |
| /util | ja | nein | 10 von 10 | nein (kein Lauf-Knopf auf der Seite) | kein sichtbarer Editor |
| /about | ja | nein | 5 von 5 | nein (kein Lauf-Knopf auf der Seite) | kein sichtbarer Editor |

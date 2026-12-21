# N1: Sichtprüfung im iOS-Simulator

iPhone 15, iOS 26.3, Debug-Build der App (`npm run ios:sync -w web`, dann `xcodebuild` für den Simulator ohne Signatur, dann `launch`). Chip `Mux` in der Werkbank, Tab „Schematic“. Ich habe alle Bilder selbst angesehen. Sie liegen in `n1-sicht/`.

Den Mux-Text konnte ich nicht über das Simulator-Werkzeug eintippen, weil das Editorfeld in der Web-Ansicht keine Texteingabe annahm. Deshalb sind die Bausteine mit „+ Part“ eingesetzt und noch nicht verdrahtet. Wie Drähte beim Ziehen mitlaufen, prüft die E2E-Suite (`Schaltplan stabil`, `Draht und Baustein ändern`). Im Simulator habe ich das nicht gesehen.

## Was gesehen wurde

| Bild | Zustand | Befund |
|---|---|---|
| `1-neu-hell.png` | Hell, nach „+ Part“ → `Not` | `Not` liegt ganz im sichtbaren Ausschnitt, auf einer freien Stelle unter `sel`. Es ist kurz blau hervorgehoben. Die Rahmenpins `a`, `b`, `sel` und `out` stehen dort, wo sie vorher waren. |
| `2-neu-gerollt-hell.png` | Hell, nach „+ Part“ → `And` | Im sichtbaren Ausschnitt war kein Platz frei, der ein `And` samt Drahtzone fasst. `And` kam deshalb rechts neben `Not`, und die Ansicht rollte sanft dorthin (Regel 4). Kein bestehendes Teil hat seine Lage geändert, nur der Ausschnitt ist gewandert. `Not` ist danach am linken Rand angeschnitten. |
| `3-gezogen-eingerastet-hell.png` | Hell, `And` nach oben links gezogen und losgelassen | `And` liegt auf dem Raster, die Pins treffen die Punkte. `Not`, `out` und die Ansicht stehen still. Kein Text ist markiert, keine iOS-Lupe und kein Auswahlmenü sind erschienen. |
| `4-ausgewaehlt-leiste-hell.png` | Hell, ein Tipp auf `And` | `And` hat einen blauen Rand. Unten erscheint die Leiste „Delete · Duplicate · Show in text“. Die Fläche wird um die Leiste kürzer, die Zeichnung verschiebt sich dabei nicht. |
| `5-ausgewaehlt-dunkel.png` | Dunkel, derselbe Zustand | Der Rand der Auswahl ist hellblau, „Delete“ steht rot auf dunkelrotem Grund. Alles ist lesbar, die Kontraste sind gut. |
| `6-geloescht-dunkel.png` | Dunkel, nach „Delete“ | `And` ist weg, die Leiste wieder die Werkzeugleiste. `Not` und `out` stehen an derselben Stelle. |

Weitere Beobachtungen ohne eigenes Bild:

- **Rückgängig** nach dem Löschen bringt `And` an dieselbe Stelle zurück, ohne Sprung. Die Ansicht bleibt stehen.
- **Langer Druck** auf `Not` öffnet nach dem Loslassen das Blatt „Not · Duplicate · Remove · Show in text“. Es erscheint keine iOS-Textauswahl. „Done“ schließt es.
- **Anheben und Einrasten während des Ziehens** (Schatten, Größe 1,03, Einrasten auf das Raster) konnte ich nicht fotografieren, weil das Werkzeug während einer Geste keinen Screenshot nimmt. Den Zustand „gehoben“ zeigt der Katalog (`schaltbild.zustaende.tsx`, Zustand `gehoben`). Der UI-Wächter prüft ihn.

## Befunde

1. **Großer Rollweg beim Hinzufügen in vollen Ansichten (Bild 2).** Ist im Ausschnitt kein Platz frei, kommt das Teil an die Stelle „rechts neben dem zuletzt gewählten“, und die Ansicht rollt so weit, bis es mit Rand (64 pt) ganz zu sehen ist. Auf dem schmalen Hochformat waren das etwa 180 pt. Das entspricht Regel 4 („rollt die Ansicht sanft dorthin“) und lässt alle Teile an ihrem Platz. Es fühlt sich aber nach einem großen Sprung an. Ein möglicher nächster Schritt wäre, bei vollem Ausschnitt den freien Platz zu nehmen, der dem Ausschnitt am nächsten liegt. Das habe ich nicht umgesetzt.
2. **Bis zur ersten Berührung der Fläche folgt die Sicht dem Bild.** Zwischen dem Öffnen und dem ersten Hinzufügen hat der Hinweis „Hold = 1 · Double-tap = latch“ die Fläche kürzer gemacht. Die Rahmenpins rückten dabei um 3 pt. Danach stand die Sicht.

## Nicht gesehen

- Verdrahtete Pläne mit Drähten, die beim Ziehen mitlaufen (siehe oben, dafür sorgt E2E).
- Querformat.
- Reduzierte Bewegung.

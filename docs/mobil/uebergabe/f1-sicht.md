# F1: Sichtprüfung im iOS-Simulator

iPhone 15 mit iOS 26.3, Debug-Build der App. Gebaut mit `npm run ios:sync -w web`, dann `xcodebuild` für den Simulator ohne Signatur, dann `launch`. Ich habe den Chip `Not` in der Werkbank geöffnet (Tab „Schematic“) und mit „+ Part“ ein `Nand` eingesetzt, wie schon in N1, weil das Editorfeld im Simulator keine Eingabe annimmt. Das `Nand` ist darum nicht verdrahtet. Alle Gesten liefen als Touch-Pfade des Simulator-Werkzeugs, nicht als Maus. Ich habe jedes Bild selbst angesehen. Sie liegen in `f1-sicht/`.

## Was gesehen wurde

| Bild | Zustand | Befund |
|---|---|---|
| `ring-hell.png` | Hell, ein Tipp auf `Nand` | Um das Teil stehen vier runde Knöpfe auf einem Bogen: „Delete“ (rot), „Duplicate“, „Show in text“, „Details“. Jeder hat ein Symbol und darunter sein Wort auf einem hellen Schild. Es öffnet sich kein Blatt und keine Leiste, und die Werkzeugleiste bleibt, wie sie ist. Die oberen Knöpfe liegen über `in` und `out`. Sie verdecken die Pins nur, solange der Ring offen ist. |
| `ring-gedreht-dunkel.png` | Dunkel, `Nand` oben rechts, ein Tipp | Der Bogen ist so gedreht, dass alle vier Knöpfe samt Wort auf der Fläche bleiben: „Details“ steht oben rechts, „Delete“ unten links. Der Rand der Auswahl ist hellblau, „Delete“ ist korallrot auf dunklem Grund. Alles ist gut lesbar. |
| `ausweichen-1-hell.png` | Hell, `Nand` von unten links nach oben rechts gezogen | Auf seinem Weg ist das `Nand` über die Zonen von `in` und `out` gestrichen. Beide Pins sind in ihrer Spalte um 96 pt nach oben ausgewichen und bleiben dort. Das `Nand` liegt eingerastet unter `out`, nichts überlappt. |
| `ausweichen-2-hell.png` | Hell, `Nand` weiter nach oben auf `out` gezogen | Nur `out` weicht nach oben aus. `in` und die Ansicht bleiben stehen. |
| `ausgang-dunkel.png` | Dunkel, nach viermal „Rückgängig“ | „Rückgängig“ nimmt Pin- und Teilzüge einzeln zurück. Alles gleitet an seinen alten Ort: `in`, `out` und `Nand` stehen wieder wie nach dem Einsetzen. |
| `ausweichen-dunkel.png` | Dunkel, `Nand` nach oben auf `out` gezogen | `out` weicht an den oberen Rand der Fläche aus, `in` bleibt stehen. |
| `rahmenpin-hell.png` | Hell, `in` am Finger nach unten gezogen | `in` ist nur senkrecht gewandert, in seiner Spalte, und auf dem Raster eingerastet. `Nand` und `out` stehen still. Ein „Rückgängig“ danach bringt `in` an seinen alten Platz zurück. |
| `rahmenpin-dunkel.png` | Dunkel, derselbe Zug | Wie hell. Der Pin hat nach dem Loslassen keinen Versatz und keinen Rest der Animation. |

**Wie sich das Ziehen anfühlt:** Teil und Pin kleben am Finger und rasten beim Loslassen ohne Ruck. Ein Pin im Weg gleitet weich zur Seite, und weder die Ansicht noch die anderen Teile zucken dabei. Das gilt für die synthetischen Touch-Pfade des Simulators. Eine echte Hand konnte ich nicht prüfen.

## Befunde

1. **Ausweichen hängt vom Weg ab, nicht nur vom Ziel.** Ein Pin, über den das gezogene Teil unterwegs streicht, weicht aus und bleibt dort. Er kommt nicht von selbst zurück, so verlangt es F1 Schritt 3. In `ausweichen-1-hell.png` ist deshalb auch `in` ausgewichen, obwohl das `Nand` am Ende nicht mehr bei `in` liegt. Playwright hat dieselbe Geste mit geradem Mauspfad gezogen, und dort blieb `in` stehen, weil der Pfad die Zone von `in` nicht berührte. Ich halte das für vertretbar: „Rückgängig“ nimmt es in einem Schritt zurück. Soll ein Pin nur ausweichen, wo das Teil am Ende liegt, muss F1 Schritt 3 geändert werden. Ich habe es nicht geändert.
2. **Der offene Ring liegt über benachbarten Pins.** Bei kleinen Chips wie `Not` stehen die oberen Knöpfe auf `in` und `out`. Er schließt mit einem Tipp daneben, beim Ziehen und beim Zoomen.

## Nicht gesehen

- Drähte, die beim Ziehen mitlaufen, weil der Plan unverdrahtet war. Das prüfen die E2E-Tests „Schaltplan stabil“ und „Schaltplan Rahmenpin“ sowie `fuehrung.test.ts`.
- Das Anheben während einer Geste und die Federn beim Öffnen des Rings, weil das Werkzeug während einer Geste und in den ersten 250 ms keinen Screenshot nimmt. Die Zustände zeigt der Katalog, `ui/aktionsring.zustaende.tsx` mit offen, am-rand, reduziert und dunkel. Der UI-Wächter prüft sie.
- Reduzierte Bewegung und Querformat im Simulator. Beides prüfen der Katalog und der UI-Wächter.
- VoiceOver: Die Knöpfe heißen nach ihrer Aktion (`aria-label`), und der Ring ist eine Leiste „Actions for …“. Das prüft der E2E-Test „Schaltplan Aktionsring“ über die Namen der Knöpfe, nicht mit VoiceOver selbst.

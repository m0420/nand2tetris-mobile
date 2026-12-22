# E2 Mobil-e2e ohne feste Wartezeiten

Stand 2026-12-20, Basis `mobile/main` **nach dem Merge von K3**. Modell: Sonnet, Zweig `mobile/e2-ereignis-warten`.

## Ziel

Kein `waitForTimeout` mehr in `e2e/tests/mobile/`. Ein Test wartet auf ein Ereignis der Seite oder stellt die Uhr der Seite vor. Am App-Code ändert sich nichts.

## Befund

| Stelle | Wartet heute | Worauf in Wirklichkeit |
|---|---|---|
| `ebenen.spec.ts`, `steht()` (8 Aufrufe) | 400 ms | Einschieben (CSS-Animation) und Doppeltipp-Sperre (300 ms, `ebene.tsx`) |
| `ebenen.spec.ts`, drei dieser Aufrufe (Doppeltipp, Tipp daneben, Tipp aufs Bild) | 400 ms | nichts: Ein Schließen wäre schon im Klick passiert |
| `hack_tastatur.spec.ts`, `settled()` (2) | 400 ms | Ende des Einschiebens, danach wird gemessen |
| `tastaturzeile.spec.ts`, `holdDown` | 700 ms | Zeitgeber für den langen Druck (500 ms), er öffnet das Menü noch beim Halten |
| `tastaturzeile.spec.ts`, Zeilenmenü | 400 ms | Doppeltipp-Sperre |
| `navigation.spec.ts`, Zurück mit Blatt | 500 ms | vermutlich nichts: `wischeZurueck` wartet schon auf alle Animationen |
| `werkbank.spec.ts` (kommt mit K3, 2) | 900 ms | Puls der Eingänge (600 ms, `setTimeout` und `performance.now`) |

**Probe** (Katalog, Playwright 1.64.1, je ein Lauf, Probedatei wieder gelöscht): Tipp auf „Fertig“ direkt nach dem Öffnen.

| Vorgehen | Blatt (Animation 380 ms) | Modal (Animation 220 ms) |
|---|---|---|
| sofort tippen | schließt, weil `tap()` auf Stillstand wartet | **Tipp wird verschluckt** |
| auf `animation.finished` warten | schließt | **Tipp wird verschluckt** |
| `page.clock.fastForward(300)` | schließt | schließt |

Auf Animationen zu warten reicht also nicht: Die Sperre ist eine Zeitregel ohne Ereignis. Die vorgestellte Uhr erfüllt sie ohne echtes Warten.

## Vorgehen

1. **Ein Helfer**, neu in `e2e/src/ebene.ts`:

   ```ts
   import type { Locator } from "@playwright/test";

   // Länger als jedes Zeitfenster der Gesten (Doppeltipp 300, Puls 600 ms).
   export const NACH_ALLEN_FRISTEN = 1000;

   /** Eine offene Ebene steht und nimmt Tipps an. Braucht `page.clock.install()`. */
   export async function ebeneBereit(ebene: Locator) {
     await ebene.page().clock.fastForward(NACH_ALLEN_FRISTEN);
     await ebene.evaluate((e) =>
       Promise.all(
         e
           .getAnimations({ subtree: true })
           .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
           .map((a) => a.finished),
       ),
     );
   }
   ```

2. **Uhr einrichten:** `await page.clock.install()` vor dem ersten `goto`, nur in den Dateien, die sie brauchen. Die Uhr läuft normal weiter, bis ein Test sie vorstellt.
3. `ebenen.spec.ts`: `steht()` durch `ebeneBereit(dialog)` ersetzen. An den drei Stellen „nichts passiert“ ersatzlos streichen, die folgende `expect`-Zeile bleibt.
4. `hack_tastatur.spec.ts`: `settled()` durch `ebeneBereit(sheet)` ersetzen.
5. `tastaturzeile.spec.ts`: `holdDown` bekommt das erwartete Element: drücken, `await expect(menu).toBeVisible()`, loslassen. Danach `ebeneBereit(menu)`.
6. `navigation.spec.ts`: die 500 ms streichen. Wird der Test dadurch wacklig, die Ursache belegen, nicht die Zeit zurückholen.
7. `werkbank.spec.ts`: beide `waitForTimeout(900)` durch `page.clock.fastForward(NACH_ALLEN_FRISTEN)` ersetzen.

## Nicht-Ziele

- `tests/leistung/` (5 s Ruhe, 2 s Zählfenster): Die Zeitspanne ist die Messung.
- `katalog/pruefungen.ts` (`warte(1000)`): Die Prüfung Z7 lautet „steht nach einer Sekunde noch dort“. Ein Umbau kann sie abschwächen; eigene Entscheidung.
- `src/pages/TestPanel.ts` (Abfrage alle 500 ms): nur Desktop-Tests, fällt mit E1b voraussichtlich weg.
- Kein Test-Attribut und kein Schalter im App-Code.
- XCUITests aus G1: `waitForExistence` wartet schon auf Ereignisse.

## Überschneidungen

- **K3** ändert `tastaturzeile.spec.ts`, `ebene.tsx`, `blatt.tsx`, `CodeMirror.tsx` und bringt `werkbank.spec.ts` neu. Erst danach beginnen und die Tabelle oben gegen den Stand prüfen.
- **E1a** streicht in `navigation.spec.ts` den Test zum Tracking-Banner; andere Zeilen, Reihenfolge egal.

## Abnahmekriterien

Alle Befehle aus der Repo-Wurzel.

1. Keine festen Wartezeiten.
   Prüfung: `grep -rn "waitForTimeout" e2e/tests/mobile` → keine Ausgabe.
2. Prüfungen grün.
   Prüfung: `npm test && npm test -w e2e -- --project=iphone15` → exit 0 (`npm test` schließt `npm run check` ein).
3. Stabil unter Wiederholung.
   Prüfung: `npm test -w e2e -- --project=iphone15 mobile/ebenen mobile/hack_tastatur mobile/tastaturzeile mobile/navigation mobile/werkbank --repeat-each 10 --retries 0` → exit 0.
4. Der Doppeltipp-Test schlägt ohne Sperre an.
   Prüfung: in `ebene.tsx` die Bedingung mit `beruehrung["double-tap"]` vorübergehend auf `false` setzen, `npm test -w e2e -- --project=iphone15 --grep Doppeltipp` → **rot**; zurücksetzen.
5. „Tipp daneben“ schlägt an, wenn er schließt.
   Prüfung: in `ebene.tsx` die Abdeckung vorübergehend auch bei `modal={false}` rendern, `--grep "nicht-modales"` → **rot**; zurücksetzen.
6. App-Code unverändert.
   Prüfung: `git status --short web components simulator` und `git diff --name-only mobile/main -- web components simulator` → keine Ausgabe.

## Erwartung

Gewinn ist vor allem Verlässlichkeit. An Laufzeit sind es nur einige Sekunden Wartezeit, verteilt auf parallele Tests; gemessen ist das nicht.

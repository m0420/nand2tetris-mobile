# B2 (Rückmeldung): Hinweise für das Zusammenführen

Zweig `mobile/b2-feedback`, Commit `8150303` (nicht gepusht, nicht gemergt).

Probe-Merge mit `mobile/a2-mobil-layout` (faf550a) per `git merge-tree`: textlich konfliktfrei. Der gemergte Stand wurde NICHT gebaut oder getestet. Aus dem Code gelesen ist zweierlei zu erwarten:

1. **Sprung und Grün sind unsichtbar, wenn man nicht im Segment „Test" ist.** A2 dockt die Laufleiste, das Testfeld liegt dann im verborgenen Segment. B2 schaltet nur den inneren Tab auf „Diff Table" und rollt dorthin. Nötig: `TestPanel` bekommt z. B. `onResult?: () => void` (Aufruf in `showDivergence` und beim grünen Lauf in `web/src/shell/test_panel.tsx`), die Seiten in `web/src/pages/{chip,cpu,vm}.tsx` geben `() => setSegment("test")` hinein. Bei verborgenem Panel muss das Rollen erst nach dem Umschalten passieren (`components/src/difftable.tsx`, Effekt auf `jump`).
2. **E2E „Schalter für Haptik und Animationen"** (`e2e/tests/mobile/feedback.spec.ts`) öffnet die Einstellungen über den Header. A2 blendet ihn auf dem Handy aus. Danach über die Seite „Mehr" öffnen (Knopf „Settings").

Außerdem: Ohne A2 ist die Tab-Leiste im Testfeld auf dem iPhone 15 breiter als der Schirm (ca. 417 px von 391), deshalb prüft der Test „erste Abweichung" mit `ratio: 0.99`. A2 behebt die Breite, danach kann dort wieder 1 stehen.

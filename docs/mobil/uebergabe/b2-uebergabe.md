# B2 (Rückmeldung): Hinweise für Nachbaraufgaben

- `TestPanel` meldet über `onResult`, dass ein Lauf grün wurde oder abweicht. Seiten mit `SegmentedPage` müssen darauf ihr Test-Segment zeigen (`chip`, `cpu`, `vm` tun das). Ohne den Rückruf bleiben Grün und Sprung auf dem Handy unsichtbar.
- Laufknöpfe liegen auf dem Handy im Dock, nicht in `article._test_panel`. Mobile E2E-Tests greifen sie über `.dock-item:visible`; `e2e/src/pages/TestPanel.ts` gilt nur für den Desktop.
- Die Einstellungen öffnet man auf dem Handy über den Tab „Mehr“ (Knopf „Settings“).
- Offen, nur am Gerät prüfbar: Haptik und ob Karte und gestaffeltes Grün flüssig wirken.

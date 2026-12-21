# SolveEtCalibra

**PHASE_4_HARDENING** · Nächster Schritt `P4.1 e2e/workbench.spec.ts`

## Protokoll

- **P0.1** Systemkontext, Worker-Verträge, SQLite-DDL und Zustandsautomaten erfasst.

- **P0.2** Entitäten, Vor- und Nachbedingungen, Fehler und deterministische Grenzfälle definiert.

- **P0.3** CRA, DSGVO, KI-Transparenz, SUMS und Grenzen des lokalen Rollenmodells dokumentiert.

- **P0.4** Prüfplan und Abnahmekriterien für alle acht Verträge erfasst.

- **P0.5** Gate 0 bestanden. Rollen, Lebenszyklus, Verweise und SQLite-DDL abgeglichen.

- **P1.1** Rotphase mit 25 fehlgeschlagenen Tests, darunter acht fast-check-Familien. npm audit meldete 0 bekannte Schwachstellen.

- **P1.2** CI mit Audit und Pages vorbereitet, Playwright-Fälle geladen und CycloneDX lokal erzeugt.

- **P2.1** 5 Formatprüfungen grün. A2L unterstützt ein begrenztes Profil. Unbelegte Ablagen werden abgewiesen.

- **P2.2** 23 Domänen- und Formatfälle grün. Generativer Gegenfall 251 führt bei gleichzeitiger Prüfpflicht zuerst zum Review und anschließend zur Ausreißersperre.

- **P2.3** Alle 25 Tests und Typprüfung grün. SQLite- und JSON-Rundlauf, unveränderliches Journal und Fahrzeugbindung verifiziert. Statuswerte beziehen sich auf die getestete Implementierung.

- **P2.4** 27 Tests und Typprüfung grün. Worker, relationales Abbild, Mehrkern-Vorschau, Ausgaben und Beispieldaten vorbereitet. Browserprüfung noch offen.

- **P3.1** Statischer Produktionsbuild, 27 Fachtests und 4 Chromium-Fälle grün. OPFS, lokale Speicherung, Offline-Reload, Export, Rollen, Importfehler, Delta und Mobilbreite geprüft.

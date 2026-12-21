# SolveEtCalibra

**PHASE_4_HARDENING** · Nächster Schritt `P4.9 src/engine.worker.ts`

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

- **P4.1** 9 lokale Browserfälle bestanden. Erster GitHub-Build mit Audit und SBOM grün. Pages-Deployment meldet HTTP 404. Aktivierung noch offen.

- **P4.2** 36 Unit-, Property- und Integrationstests grün. COMPU_TAB, sichere Zahlen, Startadressen, In-Memory-Immutabilität und Trennung der historischen Stichprobe geprüft.

- **P4.3** 11 Playwright-Fälle lokal bestanden. Simuliert fehlendes OPFS mit realem IndexedDB, verifiziert gültigen HEX-Import und 1.024 Werte in der Worker-Vorschau.

- **P4.4** CycloneDX enthält zusätzlich SQLite 3.54.1 und den WASM-Hash. Lizenztexte der ausgelieferten Bibliotheken und Schriften im Build gebündelt.

- **P4.5** Sauberer Build, 39 Fachtests und 11 Chromium-Tests bestanden. SBOM mit 135 Komponenten und npm audit ohne gemeldeten Befund. Nächster Schritt ist die Kontrolle der Pages-Quelle und des Deployments. Offene Qualifikation siehe docs/VALIDATION.md.

- **P4.6** GitHub-Lauf 50861482794 bestand einschließlich Pages. Öffentliche Anwendung mit OPFS, drei Varianten und 14 Parametern in Basis geprüft. Nächster Schritt ist die Erweiterung des A2L-Profils und der Konformitätsfälle.

- **P4.7** 42 Fachtests und 12 Browserfälle bestanden. Gleichnamige Parameter in getrennten Modulen, MOD_PAR-Felder und gezielte A2L-Serialisierung geprüft.

- **P4.8** 42 Fachtests und 13 Browserfälle nach Neuinstallation grün. Lastmessung über scripts/measure.mjs wiederholbar. 60 FPS nicht durchgehend erreicht. Nächster Schritt ist die Begrenzung des Datentransfers zwischen Worker und UI mit Messung auf Referenzhardware.

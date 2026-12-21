# SolveEtCalibra

[Anwendung öffnen](https://upgrade92.github.io/SolveEtCalibra/) · [Prüfbericht](docs/VALIDATION.md) · [Builds und Prüfergebnisse](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml)

Lokale Kalibrierwerkstatt für xCU-Daten. Die statische Browseranwendung trennt A2L-Struktur und Rohwerte, verwaltet Delta-Varianten und hält Änderungen bis zum Fahrzeugstand in einem SHA-256-Journal fest.

**Entwicklungsstand 0.1.0** · Enthält das synthetische Beispiel Orion GT. Keine Verbindung zu einem Fahrzeug, keine Qualifikation für Serienfreigaben. Die Anwendung bildet Rollen lokal ab. Für unabhängige Freigaben sind externe Identitäts- und Integritätsnachweise erforderlich.

## In fünf Minuten ausprobieren

1. Im Projekt **Orion GT** die Variante **Basis · ECM_01** öffnen. Unter **Kalibrierdaten** beispielsweise die Leerlaufdrehzahl auswählen. Einen neuen Rohwert und eine Begründung eingeben, dann speichern. Im Audit-Log stehen Kommentar, Vorgänger und Hash.
2. Unter **Varianten** den Winterzweig vergleichen. Die Leerlaufdrehzahl ist in beiden Zweigen geändert. Als Calibration Pilot eine der beiden Seiten wählen und die Entscheidung begründen.
3. In **Prüfung** die CB Warning lesen. Im Rollenmenü zur Type Approval Authority wechseln und nach Prüfung den konkreten Stand bestätigen. Zurück als Calibration Pilot den befundfreien Stand freigeben. Änderungen lösen eine erneute Prüfung aus.
4. Unter **Fahrzeug** eine ID angeben und die freigegebenen Motor- und Getriebestände bündeln. Unter **Export** das Projekt und die Prüfsumme getrennt sichern. Die SUMS-Druckansicht befindet sich im **Audit-Log**.

Für eigene Daten zuerst über **Import** eine A2L-Datei auswählen. Eine weitere xCU anlegen, den aktiven Stand migrieren oder als Administrator ein neues Projekt beginnen. Erst danach HEX oder S-Record auswählen. Bei einer Migration die Klassen ADDED, REMOVED und TYPE_CHANGED kontrollieren. Für reine Wertänderungen gelten die zugewiesenen Parameter- und Gruppenrechte. Pro Browserprofil und Origin ist ein Projekt aktiv. Projektwechsel durch Import ersetzt das gesamte lokale Journal nach Bestätigung.

## Lokal bauen und prüfen

Node.js 24 mit npm und ein aktueller Browser mit Web Crypto, Web Locks, WebAssembly und IndexedDB werden benötigt.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Den vom Preview-Server ausgegebenen localhost-Link öffnen. Der Build in `dist/` enthält relative Pfade, lokale Schriften, Worker, SQLite WASM, Lizenztexte und den Offline-Cache. HTTPS oder localhost verwenden. Nach vollständiger Installation des Service Workers funktioniert der Neustart ohne Netzwerk. Für Entwicklungsarbeit gibt es `npm run dev`. Das Offline-Verhalten am Produktionsbuild testen.

```sh
npx playwright install --with-deps chromium
npm run e2e
npm audit --audit-level=high
```

Playwright prüft die gebaute Anwendung unter `/SolveEtCalibra/`. Für eine vorhandene Chromium-Installation kann PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH gesetzt werden. Das Testverfahren und die Ausführungsgrenzen stehen im [Prüfbericht](docs/VALIDATION.md).

## Leistung prüfen

Das Projekt und die Umrechnungstabellen bleiben im Worker. Die Parameterliste zeigt acht Zeilen und die Details einer Auswahl. Die Prüfung lädt je 50 Befunde nach. Für den Audit-Druck werden alle Treffer des aktuellen Filters geladen.

Nach dem Produktionsbuild misst `node scripts/measure.mjs` die Antwortgrößen und in separaten Durchläufen die Bildabstände. Mit `MEASURE_PHASES=1` erfasst das Skript für jeden Schritt die Zeit bis zur Antwort, zur Aktualisierung der Seite und zum folgenden Animationsframe. Die [Messwerte und Grenzen](docs/VALIDATION.md#messung-des-worker-protokolls) zeigen auch den Test mit 100.000 Parametern.

## GitHub Pages

[Pages-Einstellungen](https://github.com/Upgrade92/SolveEtCalibra/settings/pages) öffnen und als Veröffentlichungsquelle **GitHub Actions** wählen. Der [Workflow](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) prüft Pushes auf main und Pull Requests. Er veröffentlicht bei erfolgreicher Prüfung von main oder manuellem Start auf main das Verzeichnis dist. Zieladresse nach erfolgreichem Deploy ist [upgrade92.github.io/SolveEtCalibra/](https://upgrade92.github.io/SolveEtCalibra/). Auch ohne Pages steht der gebaute Stand im erfolgreichen Prüfjob als Artefakt zur Verfügung.

Bei jedem Build entsteht `sbom.cdx.json` mit npm-Abhängigkeiten, SQLite-Laufzeitversion und Prüfsumme des WASM-Moduls. Die CI archiviert die Stückliste getrennt von den statischen Dateien. Private Kalibrierungen gehören weder in dieses öffentliche Repository noch in CI-Artefakte.

## Unterstütztes Datenprofil

| Bereich | Geprüftes Verhalten und Grenzen |
| --- | --- |
| A2L | UTF-8, ein PROJECT, explizite Modulauswahl bei mehreren MODULE-Blöcken, Blockstruktur, Kommentare, CHARACTERISTIC, AXIS_PTS, MOD_PAR mit Version, EPK, Adressen, Systemkonstanten und Speichersegmenten, Funktionsgruppen, MOD_COMMON-Byteordnung und direkte RECORD_LAYOUT mit einer Position. Der Export behält den Projektrahmen und das ausgewählte Modul einschließlich Kommentaren. Die TypeScript-Schnittstelle serializeA2L unterstützt zusätzlich validierte Feldänderungen in den fünf Kernblöcken. |
| Werte | Skalare und feste Blöcke, flach indizierte Tabellen und Achsen bei bekannter Länge. Vorzeichenbehaftete und vorzeichenlose 8-, 16-, 32- und begrenzt 64-Bit-Werte, IEEE Float32 und Float64. Nur exakt darstellbare, endliche Werte. |
| Umrechnung | Identität, LINEAR, linear invertierbare RAT_FUNC, numerische COMPU_TAB mit TAB_INTP und TAB_NOINTP. Bei fehlender Byteordnung gilt MSB_LAST. |
| Grenzen | Kein vollständiger ASAM-Validator. Includes, indirekte oder dynamische Layouts, eingebettete STD_AXIS, Bitmasken, verbale Tabellen und beliebige Formelauswertung sind nicht freigegeben. Erweiterungsblöcke können im Quelltext erhalten bleiben, ohne semantisch ausgewertet zu werden. |
| Intel HEX / S-Record | HEX 00–05 und S0–S3, S5–S9 mit Längen-, Adress-, Zähl- und Prüfsummenkontrollen. Die Kalibrierung übernimmt nur vollständige definierte Werte. Export erzeugt ein neues Parameterabbild ohne fremde Firmwarebytes oder ursprüngliche Startmetadaten. |
| Portabilität | Kanonisches JSON und SQLite-Datenbankabbild mit validiertem Replay. Für Wechsel der SQLite-Engine JSON verwenden. Abweichende DB-Abbilder werden abgelehnt. |
| Audit | JSON mit Journal, CSV und Markdown als Zusammenfassungen. PDF über Browserdruck. Der lokale SHA-256-Vergleich erkennt keine vollständige Neuschreibung ohne vertrauenswürdige Referenz. |
| Größen | Maximal 100.000 aufgelöste Parameter, acht Millionen Zeichen A2L, 16 MB Bildtext, zwei Millionen adressierte Bytes, 64 MiB Snapshots, 50.000 Ereignisse beim Replay. Diese Eingabegrenzen sind keine Zusage über Laufzeiten oder Gerätespeicher. |

A2L-Dateien vor realer Nutzung unabhängig gegen die [ASAM-Spezifikation](https://www.asam.net/standards/detail/mcd-2-mc/) und Referenzdaten prüfen. Grenzwerte und statistische Befunde sind Entscheidungshilfen. Das System enthält keine fahrzeugspezifische Sicherheitsvalidierung.

## Entwurf und Nachweise

- [Architektur](docs/ARCHITECTURE.md) und [formale Spezifikation](docs/FORMAL_SPECIFICATION.md)
- [Teststrategie](docs/TEST_STRATEGY.md), [Gate 0](docs/GATE_0.md) und [Prüfbericht](docs/VALIDATION.md)
- [EU-Einordnung](docs/EU_COMPLIANCE.md), [technische Dokumentation](docs/TECHNICAL_DOCUMENTATION_EU.md) und [Sicherheitsmeldungen](SECURITY.md)
- [Fortschritt](PROGRESS.md) und [maschineller Arbeitsstand](docs/AGENT_STATE.json)

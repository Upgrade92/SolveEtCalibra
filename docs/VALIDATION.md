# Prüfbericht · Entwicklungsversion 0.1.0

Prüfbeginn 21.12.2026 · Letzte Prüfung 01.01.2027 · Lokale Prüfung im Linux-Arbeitsbereich mit Node 24.24.0, npm 11.21.3 und Chromium 158.0.8127.0. Die Prüfungen verwenden ausschließlich synthetische Eingaben. Die lokalen Ergebnisse gelten für den hier dokumentierten Quellstand. Die einzelnen Remote-Läufe sind in [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) unabhängig nachvollziehbar.

## P4.34 · Störung und Rücknahme im synthetischen Pilotversuch

[Prüfanleitung](PILOT_RUNBOOK.md) · [Prüfplan](../contracts/e8/runbook-plan.json) · [Modultests](../tests/pilot-runbook.test.ts) · [Browserfälle](../e2e/pilot-runbook.spec.ts) · [Zweiter Leser](../scripts/check-runbook.py)

- Der Starttest von `0.1.1-rc.1` scheitert im Beispiel `INC-291`. Die Kalibrierung stoppt nach 45 Sekunden. Die Pilotleitung eskaliert nach 120 Sekunden an den Betrieb. Erst die Nachprüfung der Version `0.1.0` durch QA schließt den Lauf nach 1.080 Sekunden ab. Das Datenalter beträgt 120 Sekunden. Der Lauf ist an `CR-291` Version 3, `BLD-291`, `DR-01` und den vollständigen Inhalt der Referenzlieferung gebunden.
- Alle 15 Vertauschungen zweier Ereignisse und alle 15 Vertauschungen zweier Zeitpunkte scheiterten. Rollenwechsel, fehlende Schritte, falsche Version, kopierter Beleg, manipulierte Zeiten, gesperrtes Archiv und Verwechslung mit einer für sich gültigen Lieferung `DR-02` verhinderten den Abschluss.
- In einer ergänzenden lokalen Reihe wurden alle 181 ganzzahligen Reglerwerte von 60 bis 240 Sekunden erzeugt und als Datei wieder eingelesen. 121 fristgerechte Werte bestanden. Die übrigen 60 endeten mit `ESCALATION_LATE`. Sechs weitere Störfälle ergaben den jeweils erwarteten Stopp. Alle 187 Wiederholungen reproduzierten den ursprünglichen Bericht.
- Die unabhängige Python-Auswertung und `npm run --silent check:runbook -- examples/e8/pilot-runbook.json` ergaben für den unveränderten Referenzfall bytegleiche JSON-Ausgaben. Die Browserprüfung wechselte von DE in eine frische englische Offline-Sitzung bei 320 px und verglich die gespeicherten Berichte. Browser und CLI verwendeten denselben TypeScript-Prüfer. Nach ungültigem Import war kein früherer Bericht mehr verfügbar.
- In Chromium fand axe-core 4.14.1 mit den Prüfgruppen für WCAG A und AA bis 2.2 in DE und EN bei 1.366 px im Referenzfall sowie bei 320 px im verspäteten Fall mit geöffneten Belegen keine automatischen Befunde. Tastatur, Fokus, Browserverlauf und Rückkehr zum Entwurf wurden zusätzlich geprüft. Die native Screenreader-Prüfung steht aus.
- `npm test` bestand mit 1.258 Tests in 62 Dateien. Davon liefen 620 Vertragsprüfungen in 18 Dateien zusätzlich über `npm run check:contract`. `npm run build` prüfte Typen, zehn Videos und 136 Komponenten im CycloneDX-Nachweis. `npm audit --audit-level=high` meldete keine Schwachstellen. `npm run e2e` bestand mit 214 Browserfällen. SQLite-DDL, Fremdschlüssel, Integrität, lokale Links und Aufgabenstand zusätzlich geprüft.
- Alle Zeiten sind simuliert. Die Prüfung umfasst keine Installation, Betreiberidentitäten, echte Systemrücknahme oder Betriebsfreigabe. UX.06 bleibt bei 0 von 5 Feldsitzungen. Der unabhängige Gegenimport in INCA oder CANape ist offen.

## UX.07 · Ein Lernzentrum und Rückkehr zum Entwurf

[Bedienung](LEARNING_CENTRE.md) · [Navigation](../e2e/in-app-navigation.spec.ts) · [Medienprüfung](../tests/learning-centre.test.ts) · [Aufnahmen](demos/README.md)

- Sechs Folgen mit englischer Oberfläche und vier Kurzvideos mit deutscher Oberfläche neu aufgezeichnet. `npm run check:learning` und `npm run record:demos -- --check` spielten alle Abläufe erneut ab. 69 + 50 Kapitel mit deutscher und englischer Anweisung ergeben 15:07 Minuten. Die Dateigrößen und Prüfsummen aller zehn WebM-Dateien stimmen mit den Aufnahmeverzeichnissen überein.
- Der Test öffnet aus dem Entwurf `839` per Tastatur die Folge, wechselt zum Kurzvideo und zum Winterversuch, ergänzt `THM_01` und kehrt nach dem Sprachwechsel mit unverändertem Kommentar zurück. Derselbe Projekt-Worker bleibt aktiv. Weitere Gegenproben betreffen Suche, Vor und Zurück, bewusstes Öffnen eines zweiten Tabs, Übergabeformular, mobile Offline-Kopie und mehrdeutige Links.
- Beim ersten Gesamtlauf scheiterte ein Zugriff des JSON-Wiederherstellungstests auf die OPFS-Datei. Der Test wartet jetzt auf den sichtbaren Journaleintrag und das geleerte Kommentarfeld. Je vier Wiederholungen mit JSON und SQLite bestanden. Der Produktivcode der Speicherung blieb unverändert.
- Lokaler Gesamtlauf mit zwei parallelen Testprozessen. `npm test` bestand mit 1.248 Tests in 61 Dateien, `npm run build` mit Typprüfung, Medienprüfung und 136 Komponenten im CycloneDX-Nachweis. `npm audit --audit-level=high` meldete keine Schwachstellen. `npm run e2e` bestand mit 211 Browserfällen. SQLite-DDL, Fremdschlüssel, Integrität, lokale Dokumentverweise und Aufgabenstand zusätzlich geprüft.
- Die Entwürfe bleiben im laufenden Dokument erhalten. Schließen und Neuladen sind keine Wiederherstellung. Native Screenreader und Zielbrowser stehen zur manuellen Gegenprobe aus. Die Feldprüfung UX.06 bleibt bei 0 von 5. Der unabhängige Gegenimport in INCA oder CANape ist offen.

## E7.1c · Rücklesungen je Werkzeugversion

[Anleitung](READBACK_CORPUS.md) · [Prüfsatz](../examples/e7/readback-corpus) · [Vertragstests](../tests/readback-corpus.test.ts) · [Browsertests](../e2e/readback-corpus.spec.ts) · [Zweiter Leser](../scripts/check-readback-corpus.py)

| Prüfung | Lokaler Befund am 01.01.2027 |
| --- | --- |
| `npm test -- --maxWorkers=2` | 1.246 von 1.246 Tests in 61 Dateien bestanden. Die neue Suite umfasst 18 Fälle. Vor der Implementierung fehlte das Prüfmodul. |
| `npm run check:contract -- --maxWorkers=2` | 610 von 610 Tests in 17 Dateien bestanden. Im Gesamtlauf enthalten. |
| `npm run build` | Typprüfung, Build, sechs Lernfolgen, Offline-Paket und CycloneDX mit 136 Komponenten erfolgreich. Vite meldet weiterhin eine JavaScript-Datei über 500 kB. |
| `npm run --silent check:readback-corpus` | Drei Pflichtläufe bestanden, 31/31 Treffer und Exit 0. Mit beiden Dateien aus `shift` nur 2/3 Läufe und 30/31 Treffer. Lauf 03 stoppt wegen `DIFFERENCE · axes` mit Exit 2. Ungültiger Aufruf und Verzeichnis mit Unterordner ergeben Exit 1. |
| Python-Gegenprobe | Der getrennte Leser bestätigt die drei synthetischen Quellen, die 31 Übereinstimmungen und genau eine Abweichung bei `Torque[4]` in Lauf 03. |
| `npm run e2e -- --workers=2` im Git-Archiv | 207 von 207 Browserabläufen bestanden. Darunter drei neue Abläufe mit Browser-/CLI-Vergleich, fünf Gegenproben, Tastatur, axe, DE/EN, Offline-Neustart bei 320 Pixeln und verworfenen Altbefunden. Kein Projektzugriff während der lokalen Prüfung. |

`fieldAcceptance` bleibt offen. Der synthetische Korpus belegt weder eine externe Werkzeugausführung noch die Herkunft realer Eingaben. Die Feldprüfung UX.06 bleibt zurückgestellt.

## SEO.01 · Suchmetadaten und Sitemap der Werkstatt

[Auslieferung und optionale Google-Einrichtung](SEO.md) · [Modultests](../tests/seo.test.ts) · [Browsertests](../e2e/seo.spec.ts) · [Versionswechsel](../e2e/update.spec.ts)

| Prüfung | Lokaler Befund am 01.01.2027 |
| --- | --- |
| `npm test -- --maxWorkers=2` | 1.228 von 1.228 Tests in 60 Dateien bestanden. Die fünf SEO-Fälle prüfen Sitemap, kanonische Adresse, Vorschau, strukturierte Angaben und den optionalen Bestätigungswert. |
| `npm run build` | Typprüfung, Offline-Build und CycloneDX mit 136 Komponenten erfolgreich. Vite meldet weiterhin eine JavaScript-Datei über 500 kB. |
| Auslieferungsdateien | Nur `index.html` als HTML-Dokument. Die einzige Adresse in der Sitemap stimmt mit Canonical, Open Graph und JSON-LD überein. Das PNG zeigt die Werkstatt mit den synthetischen Daten von Orion GT bei 1200 × 630 Pixeln. Kein Verweis auf die entfernten Seiten im Build. |
| Google-Bestätigung | Ein isolierter Build mit einem künstlichen Prüfwert erzeugte den optionalen Tag. Im regulären lokalen Build fehlt er. Im lokalen Test erfolgte keine Anmeldung oder Einreichung. |
| `npm run e2e -- --workers=2` im Git-Archiv | 204 von 204 Browserabläufen bestanden. Geprüft wurden unter anderem der HTML-Inhalt ohne JavaScript, die drei Footer-Links in DE und EN, HTTP 404 für entfernte Dokumente und Bilder sowie der Offline-Zugriff auf Werkstatt, XML und PNG. |
| Wechsel vom vorherigen Build | Beide Sprachseiten kamen zuvor mit HTTP 200 aus dem Offline-Cache. Nach dem Wechsel lieferten beide Verzeichnisse und beide expliziten HTML-Dateien HTTP 404. Ein offener Entwurf blieb erhalten. Die aktualisierte Sitemap enthielt offline genau eine Adresse. |

Nach [Auslieferung 58](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/53103290382) wurde der erwartete Bestätigungs-Tag genau einmal im Kopf der öffentlichen Startseite gefunden. Die Einrichtung ist laut Projektinhaber abgeschlossen. Eine Indexierung durch Suchmaschinen bleibt offen.

## E7.1b · Vollabbild mit getrennter Rücklesung abgleichen

[Anleitung](IMAGE_READBACK.md) · [Prüfsatz](../examples/e7/image-readback) · [Modultests](../tests/image-readback.test.ts) · [Browserabläufe](../e2e/image-readback.spec.ts) · [Zweiter Leser](../scripts/check-image-readback.py)

| Prüfung | Lokaler Befund am 31.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.223 von 1.223 Tests in 59 Dateien bestanden. Davon 48 neue Prüfungen zu E7.1b. Die erste Ausführung schlug wegen des noch fehlenden Prüfmoduls fehl. |
| `npm run check:contract -- --maxWorkers=1` | 592 von 592 Tests in 16 Dateien bestanden. Diese Prüfungen sind auch im Gesamtlauf enthalten. Der Vertrag E7.1a bleibt unverändert. |
| `npm run check:image-readback` | Referenzlauf `IR-42` mit 14 von 14 Treffern und Exit 0. Bei 2000 statt 1500 rpm trotz 300 Nm an `0x00010008` genau ein abweichendes Feld `axes`, 13 Treffer und Exit 2. Fehlende Datei und unvollständiger Aufruf ergeben Exit 1. |
| `python3 scripts/check-image-readback.py` | BIN mit 48 Byte anhand fester Positionen unabhängig gelesen. Alle 14 Zellen einschließlich Achsen und beider Masken stimmen überein. Im zweiten Satz weicht nur die Drehzahl für `Torque[4]` ab. |
| Gegenproben | Eine abweichende Adresse, eine fehlende Zelle, ein vertauschter Stand und ein zurückgegebener Vollabbildbericht stoppen. Ein geändertes Fremdbyte mit gültiger HEX-Satzprüfsumme ändert den Zellbericht nicht, scheitert aber an der Bildbindung. Ein tatsächlich geänderter Achsenwert stoppt selbst bei gleichlautendem Plan und Beleg. Reihenfolge von MiB-Blöcken und kurzer Schlussblock geprüft. |
| `npm run build` | Typprüfung, Produktionsbuild, Offline-Dateien und CycloneDX mit 136 Komponenten erfolgreich. Vite meldet einzelne JavaScript-Dateien über 500 kB nach der Minifizierung. |
| `npm run e2e -- --workers=2` | Alle 199 Browserabläufe bestanden. Vier neue Tests prüfen die Beispieldownloads gegen die CLI, fünf Gegenproben, Sprachwechsel, automatisierte Zugänglichkeitsprüfungen, 320 Pixel Breite, lokale Auswahl ohne ausgehende Anfragen oder Projektdatenbank und den erhaltenen Entwurf mit Rohwert 832 im Editor. |
| Ergänzende Prüfungen | `npm run check:exchange`, alle 14 Python-Prüfskripte und Prettier bestanden. Lernfolge 02 nach der Änderung am Importdialog neu aufgezeichnet. Alle sechs Lernfolgen und vier Kurzvideos mit `npm run check:learning` und `npm run record:demos -- --check` geprüft. |

**Abnahmegrenze.** Die Ergebnisse gelten für den synthetischen Satz `LAB`. Browser und CLI verwenden denselben Prüfcode. Der Python-Leser ist ein zweites Verfahren für dieses Beispiel. Der tatsächliche Lauf in einer benannten INCA- oder CANape-Version, die unabhängige Fachstelle und die freigegebenen Originale bleiben offen.

## A2L.07b · BIN-Dateien mit bestätigter Adresszuordnung

[Anleitung](PARTIAL_IMAGE.md#bin-mit-expliziter-zuordnung) · [BIN-Karte](../examples/partial-image/orion.bin.map.json) · [Modultests](../tests/partial-binary.test.ts) · [Browserabläufe](../e2e/partial-image.spec.ts) · [Lasttest](../scripts/measure-partial-image.mjs)

| Prüfung | Lokaler Befund am 31.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.175 von 1.175 Tests in 58 Dateien bestanden. Die ersten 31 BIN-Fälle scheiterten vor der Umsetzung. Mit drei weiteren Grenzfällen bestehen alle 34. Der separate Vertragslauf bestand mit 544 von 544 Tests. |
| `npm run check:exchange` | Der [Python-Leser](../scripts/read-exchange.py) ordnet die 48 BIN-Bytes ohne die Segmentkarte anhand von fünf festen Abschnitten zu. Die sieben Bereiche des BIN-Berichts ergeben dieselben Adressen und Bytes. Python und GNU objcopy prüfen die Satzformate. HEX, S19 und BIN stimmen bei allen 14 Zellen, Rohwerten, Einheiten und Bereichen überein. |
| Gegenproben | Jedes der 48 Bytes einzeln geändert, alle 47 inneren Schnittpositionen, leere Datei, Zusatzbyte und vertauschte gültige Drehmomentwerte geprüft. Fehlende oder mehrdeutige Zuordnung, falsche Basis, Segmentübertritt, überlappende Bereiche und Überschreitung der 32-Bit-Grenze stoppen. Belegte Null- und FF-Bytes bleiben von Lücken getrennt. |
| `node --max-old-space-size=128 scripts/measure-partial-image.mjs --bin` | 33.554.368 Byte, 39 Blöcke und 32 MiB kartierter Umfang. Ein Lauf dauerte 1.221 ms bei 172.904 KiB maximalem RSS des gesamten Node-Prozesses. Der kompakte JSON-Bericht umfasste 4.314 Byte. Der HEX-Vergleich mit 68.067.300 Byte dauerte 2.894 ms. Beide Läufe wiesen ein zusätzliches kartiertes Byte ab. |
| Offline-Laststichprobe | Eine lokal ausgewählte BIN-Datei mit 33.554.368 Byte ergab in Chromium nach 881 ms 14 Zellen und fünf Seiten mit 39 Dateibereichen. Der Entwurf 832 blieb nach dem Schließen des Dialogs erhalten. Projekt-JSON vor und nach der Diagnose und nach Offline-Neustart bytegleich (17.508 Byte). Die Zeiten sind Einzelmessungen. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX mit 136 Komponenten bestanden. Der Hinweis auf das Hauptpaket über 500 kB bleibt. Lernfolge 02 neu aufgezeichnet und alle zwölf Schritte gesichtet. `npm run check:learning` und `npm run record:demos -- --check` bestanden. |
| `npm run e2e -- --workers=2` | 195 von 195 Chromium-Fällen bestanden. Drei neue Abläufe prüfen die Dateipositionen 37 und 38 für 300 Nm an `0x00010008`, die lokale Dateiauswahl, EN/DE, Entwurf, JSON, Abbruch ohne Altbefund und Tastaturbedienung bei 320 px. Keine Treffer in den geprüften axe-Regeln im geöffneten Dialog. |
| Ergänzende Prüfungen | 13 Python-Prüfskripte, Prettier, SQLite-DDL, INV-01 bis INV-08, lokale Dokumentverweise und Aufgabenliste abgeglichen. |

**Abnahmegrenze.** Synthetisches Profil `A2L.07b/1`. Das Verfahren bestätigt die Übereinstimmung mit der vorgegebenen Karte. Die Herkunft der Eingaben und eine unabhängige Rücklesung an freigegebenen Originalen im Zielwerkzeug sind offen. Keine Schreib- oder Fahrzeugfreigabe.

## A2L.07 · Vollständige Abbilder schreibgeschützt prüfen

[Anleitung](PARTIAL_IMAGE.md) · [Orion-Dateisatz](../examples/partial-image) · [Modultests](../tests/partial-image.test.ts) · [Browserabläufe](../e2e/partial-image.spec.ts) · [Lasttest](../scripts/measure-partial-image.mjs)

| Prüfung | Lokaler Befund am 31.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.141 von 1.141 Tests in 57 Dateien bestanden, darunter 28 neue Fälle. Separater Vertragslauf mit 544 von 544 Tests in 15 Dateien bestanden. |
| `npm run check:exchange` | Der [Python-Leser](../scripts/read-exchange.py) und GNU objcopy bestätigen 48 belegte Adressen über den Wechsel der Satzfamilie hinweg. Aus festen Adressen separat berechnete Rohwerte und physikalische Werte stimmen für alle 14 Zellen überein. Boot hat 16 Fremdbytes und 48 Lücken. Cal hat 24 Parameterbytes, 8 Fremdbytes und 16 Lücken. |
| Abbruch ohne Teilbericht | Für jedes Format alle 24 Parameterbytes einzeln entfernt. Auch der Verlust einer Null, eine falsche Basis, eine überlappende Belegung im Firmwarebereich, eine fehlende oder falsche Kennung und eine verschobene indirekte Adresse bei gleichen Werten stoppen. Vorherige Importtickets sind ungültig. Keine Projektbuchung. |
| Laststichprobe | `node --max-old-space-size=128 scripts/measure-partial-image.mjs` las 68.067.300 Byte HEX-Text mit 31 MiB zusätzlicher Firmware in 2.567 ms. Kompakter JSON-Bericht mit 2.324 Byte. Spitzenwert des gesamten Node-Prozesses 182.048 KiB RSS. Eine Karte mit 32 MiB plus einem Byte Adressumfang stoppt. Einzelmessung ohne Leistungszusage für Browser. |
| `npm run build` | Die Aktualitätsprüfung stoppte zunächst bei Folge 02. Nach `npm run record:learning -- --episode=02` alle zwölf Schritte gesichtet. VP9 mit 1280 × 1000 Pixeln, 120 s. Typprüfung, Vite, Offline-Paket, sechs Lernfolgen und CycloneDX mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. Vite weist auf die Größe des Hauptbündels von rund 515 kB hin. |
| `npm run e2e -- --workers=2` | 192 von 192 Chromium-Fällen bestanden. Drei neue Abläufe prüfen Offline-Neustart, Sprachwechsel, Entwurfserhalt, unveränderte JSON-Inhalte, lokale Dateien, Wechsel zwischen Erfolg und Fehler sowie Bedienung bei 320 px. In der geprüften Dialogansicht meldete axe keine Befunde für die ausgewählten Regeln. |
| Weitere Prüfungen | Alle 13 Python-Prüfskripte, Prettier, vier Kurzführungen und sechs Lernabläufe im Prüfmodus bestanden. |

**Abnahmegrenze.** Synthetische Daten im Profil `A2L.07/1`. Der Bericht gibt weder fremde Byteinhalte noch eine Aussage über die Echtheit des gesamten Abbilds aus. Für den Einsatz beim Betreiber fehlen freigegebene Originale und die unabhängige Rücklesung in der vereinbarten Zielversion. Die UX.06-Feldprüfung bleibt zurückgestellt.

## E7.2c · Unabhängige Gegenprüfung

[Anleitung](INDEPENDENT_REVIEW.md) · [Sollbefund](../examples/e7/review/boreal/reference.json) · [Zweitbefund](../examples/e7/review/boreal/reading.json) · [Modultests](../tests/independent-review.test.ts) · [Browserabläufe](../e2e/independent-review.spec.ts)

| Prüfung | Lokaler Befund am 31.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.113 von 1.113 Tests in 56 Dateien bestanden. Die 34 neuen Fälle sind in den 544 bestandenen Vertragstests aus 15 Dateien enthalten. |
| Getrenntes Verfahren | Der [Leser](../scripts/read-independent.py) unter Python 3.12.16 mit `-I -O` erhält Paket und zwei Mitteilungen, ohne Soll oder TypeScript-Bericht. Die dokumentierte CLI-Folge reproduziert den gespeicherten Zweitbefund bytegenau. 22 Zellen, drei Freigaben, beide Auswirkungen und keine Abweichungen. |
| Adresse und Betriebspunkt | Bei 300 Nm ergibt `0x1000A` gegenüber `0x10008` einen Stopp. Der isolierte Lesetest verschiebt das gesamte Kennfeld in die nächste HEX-Bank. Die alten Rückleseadressen stoppen, mit verschobenen Adressen erkennt der Leser `Torque[4]` an `0x20008`. Vertauschte Achsen, falsche XML-Werte, geänderte Byteprüfsumme und unzulässiges Layout stoppen. |
| Auswirkungen und Historie | RV-17 trifft V-17A und V-17B, RV-16 trifft ausschließlich V-16. Beide Zuordnungen umfassen Auftrag, Prüfung und Freigabe. Der historische SHA-256-Wert bleibt `b49dc6551d21a4a9da97df58619bcb0e368377df66b72c5e704cb39bc441d9d7`. |
| Widersprüche | Fehlende Sollzelle, vom Soll abweichende Leser trotz gegenseitiger Übereinstimmung, doppelte Kennungen, neue Prüfsummen bei widersprüchlichem Inhalt, falsche Reihenfolge der Zeitpunkte und mehrfach eingesetzte Prüfer stoppen. Kein bestätigter Teilbestand. |
| `npm run build` | Typprüfung, Vite, Offline-Paket, sechs Lernfolgen und CycloneDX mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. Vite meldet den Größenhinweis für das Hauptbündel mit rund 510 kB. Die neue Ansicht wird separat geladen. |
| `npm run e2e -- --workers=2` | 189 von 189 Fällen bestanden. Drei neue Browserabläufe prüfen Sprachwechsel, Gegenfälle, Text- und JSON-Ausgabe, lokale Prüfung im Offline-Browser bei 320 px und Ergebnisgleichheit mit der CLI. Keine automatischen axe-Befunde oder horizontaler Überlauf in den geprüften Ansichten. |
| Ergänzende Kontrollen | Beide JSON-Schemas nach Draft 2020-12 und die Beispiele geprüft. Alle 13 bestehenden Python-Prüfskripte, Austauschprüfung, Prettier, vier Kurzführungen und sechs Lernabläufe im Prüfmodus, interne Dateiverweise, Invariantenverweise und SQLite-Schemaprüfung bestanden. |

**Abnahmegrenze.** Die technische Vorprobe verwendet ein synthetisches Kennfeldprofil. Die Anwendungsoberfläche und die Node-CLI zählen als ein Verfahren. Eine unabhängige fachliche Stelle muss beim Betreiber die Originale, die unabhängige Sollfestlegung und die tatsächliche Durchführung belegen. Das Ergebnis ist keine Fahrzeugfreigabe. UX.06 bleibt bei null von fünf Feldsitzungen zurückgestellt.

## E7.2b · Portables Nachweispaket und Widerruf

[Anleitung](EVIDENCE_PACKAGE.md) · [Prüfsatz](../examples/e7/packages/boreal) · [Modultests](../tests/evidence-package.test.ts) · [Browsertests](../e2e/evidence-package.spec.ts) · [Zweiter Leser](../scripts/check-evidence-package.py)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.079 von 1.079 Tests in 55 Dateien bestanden. Die 29 neuen Fälle sind auch in den 510 bestandenen Vertragstests aus 14 Dateien enthalten. |
| Getrennte Übergabe | Zwei Planstände, fünf Dateien, 22 Zellen und drei Freigaben ohne Stammprojekt aus einem leeren Verzeichnis und einem zweiten Browserprofil geprüft. Der Browser ordnet die Dateien auch bei umgekehrter Auswahl zu. Die Paketbytes und die CLI-Ergebnisse stimmen überein. |
| Widerruf | `RV-17` betrifft `V-17A` und `V-17B`, `WO-17`, `QA-17` und `REL-17A` sowie `REL-17B`. V-16 bleibt ausgenommen. Ein Widerruf des früheren Berichts ergibt die umgekehrte Fahrzeugmenge. Der gleichnamige Bericht aus Solstice übernimmt den Boreal-Widerruf nicht. |
| Gegenproben | Fehlende, doppelte, umbenannte oder zusätzliche Einträge, fremde Empfänger und Änderungen mit neu berechnetem Verzeichnis stoppen. Gleiches gilt für unzulässige Zeitfolgen, widersprüchliche Entscheidungen, fehlende Prüfungen und mehrdeutige Zuordnungen. Unvollständige Eingaben entwerten frühere Anzeigen. |
| Python-Gegenprüfung | Der separate Leser prüft die fünf Dateien und beide HEX-Änderungen. Er verfolgt die drei Freigaben bis zum Auftrag und bestätigt beide Auswirkungsmengen sowie dieselbe Historie vor und nach Widerruf. Ihr SHA-256-Wert ist `b49dc6551d21a4a9da97df58619bcb0e368377df66b72c5e704cb39bc441d9d7`. |
| `npm run build` | TypeScript, Vite, Offline-Paket, sechs Lernfolgen und CycloneDX mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| Offline-Vorlauf | Im ersten Gesamtlauf bestanden 185 von 186 Fällen. A2L.05 trennte die Verbindung, während der erste Worker SQLite lud. A2L.04 und A2L.05 warten jetzt vor dem Netzwechsel auf den Editor und starten ihn zusätzlich offline neu. Beide Abläufe bestanden je drei Wiederholungen mit unverändertem Zeitlimit. |
| `npm run e2e -- --workers=2` | 186 von 186 Browserfällen im erneuten Gesamtlauf bestanden. Vier neue Fälle prüfen Wiederholung, Export, Gegenproben und Übernahme im getrennten Offline-Profil bei 320 px. |
| Weitere Prüfungen | Vier JSON-Schemas mit Draft 2020-12 und zugehörigen Eingaben geprüft. Alle 13 Python-Prüfskripte, `npm run check:exchange`, Prettier, interne Verweise, acht Invarianten und die SQLite-Schemaprüfung bestanden. Keine automatischen axe-Befunde oder horizontaler Überlauf in den geprüften Ansichten. |

**Abnahmegrenze.** Synthetische Daten und Rollen. Das Profil wertet eine separat bestätigte Widerrufsmitteilung pro Lauf aus. Es prüft keine Absenderidentität und fragt keinen aktuellen Widerrufsstand ab. Die fachliche Gegenprüfung mit unabhängig festgelegten Sollbefunden beim Betreiber bleibt offen.

## E7.2a · Projektübergreifender Prüfplan

[Anleitung](EVIDENCE_PLAN.md) · [Prüfsätze](../examples/e7/plans) · [Modultests](../tests/evidence-plan.test.ts) · [Browsertests](../e2e/evidence-plan.spec.ts) · [Zweiter Leser](../scripts/check-evidence-plan.py)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.050 von 1.050 Tests in 54 Dateien bestanden. Die 29 neuen Fälle sind auch in den 481 bestandenen Vertragstests aus 13 Dateien enthalten. |
| Vorwärts- und Rückwärtssuche | Boreal verknüpft 8 Belege und 11 Zellen mit zwei Fahrzeugen. Solstice verknüpft 7 Belege und 2 Zellen mit einem Fahrzeug. Alle drei Pfade führen in sieben Schritten zurück zum jeweiligen Auftrag. Vertauschte Reihenfolge der Quelldaten ohne Einfluss. |
| Grenzen der Zuordnung | `BENCH-02` aus dem anderen Projekt stoppt in beiden Tauschrichtungen mit `CONTEXT`. Eine neu erzeugte Projektkennung mit alter Rücklesung stoppt. Nach vollständiger Zuordnung stimmt die Kette. Fehlende, doppelte, zusätzliche und versionsfremde Belege verhindern die Ausgabe sämtlicher Pfade. |
| Fachliche Gegenproben | Auch mit erneuerten Inhaltsprüfsummen stoppen eine verdeckte zweite Änderung, falsche Einheit, überschrittener Zielwert, Achsentausch, ungültige Berichte und abweichende Fahrzeugkonfigurationen. `CR-291` behält beim Widerruf die historische Entscheidung. Erneute Prüfung nur für B und C. |
| Zweites Verfahren | Der Python-Leser bestätigt im HEX-Abbild 280 → 300 Nm und im S-Record-Abbild 120 → 150 roh bzw. 144 → 225 l/h. Er prüft Nachbarbytes und sichtbare XML-Werte und rekonstruiert die drei Prüfpfade. Seine Berichte stimmen mit beiden CLI-Ausgaben überein. |
| `npm run build` | TypeScript, Vite, Offline-Paket, sechs Lernfolgen und CycloneDX mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | 182 von 182 Browserfällen bestanden. Drei neue Abläufe prüfen Sprachwechsel und Richtungswechsel, eigene Dateien, Offline-Betrieb bei 320 px, Stopp ohne alte Pfade sowie bytegleiche Downloads und CLI-Vergleich. |
| Weitere Kontrollen | Zwei JSON-Schemas und vier Eingaben mit Draft 2020-12 geprüft. Alle zwölf Python-Prüfskripte, `npm run check:exchange`, Prettier, interne Verweise, acht Invarianten und die SQLite-Schemaprüfung bestanden. In den geprüften Ansichten keine automatischen axe-Befunde und kein horizontaler Überlauf. Die korrigierte Versionsspalte hat eine eigene Prüfung der Zeilenhöhe. |

**Abnahmegrenze.** Synthetische Originale, lokale Stichtagsprüfung. `fieldAcceptance` bleibt `open`. Für eine fachliche Abnahme fehlen unabhängig bestätigte Sollzuordnungen und der reale Gegenimport beim Betreiber. Die projektabhängige Widerrufsauswertung im portablen Paket folgt in E7.2b.

## E7.1a · Unabhängigen Gegenimport vorbereiten

[Versuchsanleitung](TOOL_READBACK.md) · [Prüfpaar](../examples/e7/readback) · [Modultests](../tests/tool-readback.test.ts) · [Browsertests](../e2e/tool-readback.spec.ts) · [Python-Gegenprüfung](../scripts/check-readback.py)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 1.021 von 1.021 Tests in 53 Dateien bestanden. Die 64 neuen Fälle gehören auch zu den 452 bestandenen Tests von `npm run check:contract`. |
| Grundfall und Achsentausch | Originale und Rücklesung passen in 11 von 11 Zellen. Bei vertauschten Achsen meldet `Torque[4]` an Position 10 trotz 300 Nm und passender Dateiprüfsumme `AXES`. 10 von 11 Zellen stimmen überein. |
| Weitere Gegenproben | Eine abweichende Adresse, fehlende Rohwerte, andere Qualitätsangaben, verlorene Prozessdaten, fremde Zuordnungen und der zurückgegebene `sec-data`-Block stoppen. Dasselbe gilt für eine alte Erfassung mit neuem Beleg, eine geänderte Werkzeugversion und ein geändertes zweites Modul. |
| Grenzen und Bedeutung | Nach dem Wechsel von 1.500 auf 1.650 rpm im S-Record-Prüffall widersprechen eine Stützstelle und zwei Drehmomentzellen der alten Rücklesung. Die Codes 22 und 23 bleiben trotz gleicher Anzeige „Hot“ unterscheidbar. Ein zusätzlicher generierter Block mit 512 Zellen stimmt vollständig überein. 513 Zellen scheitern bei der Planprüfung. |
| Zweites Verfahren | `python3 scripts/check-readback.py` prüft die 20 HEX-Bytes und die sichtbaren XML-Werte ohne Verwendung der `sec-data`-Anweisung. Beide Befunde und die sechs Dateiprüfsummen je Lauf stimmen mit den Berichten des TypeScript-Prüfers überein. |
| `npm run build` | TypeScript, Vite, Offline-Paket, sechs Lernfolgen und CycloneDX mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | Im ersten lokalen Gesamtlauf bestanden 178 von 178 Fällen. Die neuen Fälle prüfen sieben bytegleiche Eingaben je Versuch, den Abgleich mit der CLI, den Austausch der Eingaben und eine Offline-Sitzung bei 320 px mit Sprachwechsel. |
| Getrennte Downloadprüfungen | Der [erste GitHub-Lauf](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/52758521359) stoppte vor der Veröffentlichung nach 177 bestandenen Fällen. Der gemeinsame Downloadtest überschritt beim Warten auf ein Downloadereignis das Zeitlimit. Referenzlauf und Achsentausch erhalten seither je einen frischen Browserkontext. Die fünf Fälle bestanden lokal dreimal mit zwei Workern (15/15) und erneut mit einem Worker (5/5). Alle Bytevergleiche und das Zeitlimit von 30 Sekunden blieben erhalten. |
| Weitere Kontrollen | Nach Korrektur des kurzzeitigen Kontrastverlusts beim Sprachwechsel keine automatischen axe-Befunde und kein horizontaler Überlauf in den geprüften Ansichten. Die drei JSON-Schemas und fünf zugehörigen Eingaben wurden zusätzlich mit einem Draft-2020-12-Validator geprüft. Alle elf Python-Prüfskripte, `npm run check:exchange`, Prettier, interne Links, acht Invarianten und die SQLite-Schemaprüfung bestanden. |

**Abnahmegrenze.** Synthetisches Prüfpaar, kein Herstellerlauf. `fieldAcceptance` bleibt `open`. Für E7.1 fehlen freigegebene Originale, der Nachweis der getrennten Rücklesung aus der konkreten Zielversion und die fachliche Gegenprüfung beim Betreiber.

## A2L.06 · Kompatibilitätsbericht

[Bedienung und Grenzen](A2L_COMPATIBILITY.md) · [Sollbestände](../examples/a2l-compatibility) · [Modultests](../tests/a2l-compatibility.test.ts) · [Browserabläufe](../e2e/a2l-compatibility.spec.ts) · [Unabhängige Gegenrechnung](../scripts/check-compatibility.py)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 957 von 957 Tests in 52 Dateien bestanden, davon 45 neue Fälle. Ein Journaltest hatte im ersten Lauf das Zeitlimit überschritten. Alle sieben Journaltests bestanden einzeln und im vollständigen Wiederholungslauf bei unverändertem Zeitlimit. |
| `python3 scripts/check-compatibility.py` | Drei synthetische Sollbestände mit fünf Objekten und 23 Speicherzellen geprüft. Der zweite Leser bestätigt die Quellprüfsummen, 6 Zellen im Mischfall, 11 im Kennfeld und 6 in der indirekten Kennlinie. Die Modultests legen ihm auch die erzeugten Berichte vor. |
| Getrennte Anteile | Im Mischfall sind 1 von 3 Objekten (33,3 %) und 3 von 6 Zellen (50 %) schreibbar. Zwei Zellen sind nur lesbar, eine ist abgewiesen. Die reguläre Übernahme bleibt gesperrt. Die Diagnose speichert keine Änderung und entwertet eine frühere Importvorschau. |
| Gegenproben | Andere Adresse bei gleicher Anzahl, geänderte Quelldatei, falsches Modul, doppelte, fehlende oder zusätzliche Einträge verhindern Prozentangaben. Gleiches gilt bei unbekanntem Block, fehlendem Sollbestand oder Parserabbruch. Ein synthetischer Grenzlauf mit 100.000 Zellen blieb ohne Referenz offen. Bei 100.001 stoppte die Auflösung mit `SIZE`. |
| `npm run check:exchange` und Zusatzprüfungen | Die bisherigen Rundläufe für A2L.01–05, alle zehn Python-Prüfskripte, Prettier, interne Dokumentverweise, acht Invarianten und die SQLite-Schemaprüfung bestanden. |
| `npm run record:learning -- --episode=02` und `npm run build` | Lernfolge 02 neu aufgezeichnet (12 Schritte, 120 Sekunden). Alle sechs Lernfolgen, TypeScript, Vite und die CycloneDX-Stückliste mit 136 Komponenten einschließlich SQLite 3.54.1 geprüft. |
| `npm run e2e -- --workers=2` | 174 von 174 Browserfällen bestanden. Vier neue Abläufe prüfen Offline-Betrieb, Sprachwechsel mit offenem Entwurf, JSON-Export, eigene Dateien, Importstopp und den Modulwechsel von der zweiten Ergebnisseite bei schmaler Ansicht. |
| Zusätzliche Oberfläche | Im Offline-Dialog bei 1280 px auf Deutsch und 320 px auf Englisch kein horizontaler Überlauf und keine automatischen axe-Befunde in den geprüften Zuständen. Die manuelle Feldprüfung bleibt offen. |

**Abnahmegrenze.** Die Ergebnisse gelten für das lokale Profil `A2L.06/1`. Die Feldabnahme erfordert mindestens drei freigegebene Quellen je Zielversion und separat erfasste Sollbestände. Die Rücklesung in der vereinbarten INCA- oder CANape-Version steht aus.

## A2L.05 · Formelauswertung mit FORMULA und FORMULA_INV

[Bedienung und Grenzen](A2L_FORMULA.md) · [Prüfvektoren](../examples/a2l-formula) · [Modultests](../tests/a2l-formula.test.ts) · [Browserabläufe](../e2e/a2l-formula.spec.ts) · [Unabhängige Rechnung](../scripts/check-exchange.mjs)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 912 von 912 Tests in 51 Dateien bestanden. 100 neue Fälle prüfen unter anderem Rechenreihenfolge, Aufwand, Definitionsbereich, Vorzeichen, Monotonie und die Rückrichtung für sämtliche 8- und 16-Bit-Codes der verwendeten Methoden. |
| Gegenproben | Eine an genau einem inneren Rohcode falsche Inverse, Division durch null, nicht endliche Zwischenwerte, verlorene Dezimalstellen und 0 hoch 0 stoppen. 144,001 l/h ergibt keinen Vorschlag. Das ursprüngliche Problem mit `1e-999` als stiller Null ist im Browser reproduziert und behoben. |
| Schreibgrenzen | Bei fehlender Inverser oder zu breitem Speichertyp bleiben nur Lesedaten. Alte und gesperrte Bestätigungen, direkte Projektbefehle und Exportversuche scheitern. Die Bereichsprüfung weist 150,25 °C bei einer Obergrenze von 150 °C schon beim Einlesen des Parameterabbilds ab. |
| `npm run check:exchange` | Python `Decimal` prüft beide Richtungen für 256 Fördermengen und 761 Temperaturwerte. CDFX-Werte, Einheiten, Rohcodes und Adressen stimmen. GNU `objcopy` und der getrennte Leser bestätigen bei HEX und S19 genau ein geändertes Byte an `0x3000` von `78` auf `96`. Die abweichende Temperatur des Patch-Ziels und beide Nachbarbytes bleiben erhalten. |
| Wiederanlauf | Eingebettete Achse, Bitmaske, Änderung beider Formeltexte, CDFX-Zuordnung, JSON, SQLite und Journal-Replay geprüft. |
| `npm run record:learning` und `npm run build` | Alle sechs englischen Lernabläufe ausgeführt. Folgen 01 und 02 neu aufgezeichnet. Vier Aufnahmen mit unverändertem Quellnachweis erhalten. TypeScript, Vite, Offline-Paket, sechs Medienprüfungen und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | 170 von 170 Browserfällen bestanden. Drei neue Abläufe prüfen Sprachwechsel und Entwürfe, fehlende und falsche Rückformeln, Sollwertübernahme, Offline-Neustart sowie HEX- und CDFX-Ausgaben. |
| Zusätzliche Kontrollen | Nach Offline-Neuladen zeigen die deutsche Beispielauswahl, beide Vorschauen, das Sollwertfeld und die englische Vorschau bei 320 px keinen horizontalen Überlauf und keine automatischen axe-Befunde. Neun Python-Prüfungen, Formatierung, acht Invarianten in vier Dokumenten, lokale Verweise und SQLite-DDL bestanden. |

**Abnahmegrenze.** Synthetische Daten im lokalen Formelprofil. Der Nachweis gilt für die diskreten Codes der geprüften Typen und die vereinbarten Grenzen. E7.1 erfordert die Rücklesung freigegebener Originale in einer benannten Zielversion. Der Kompatibilitätsbericht für drei Quellen folgt als A2L.06. UX.06 bleibt bei 0 von 5 Feldsitzungen zurückgestellt.

## A2L.04 · Dynamische und indirekte Speicherlayouts

[Bedienung und Grenzen](A2L_DYNAMIC_LAYOUT.md) · [Testvektoren](../examples/a2l-dynamic) · [Modultests](../tests/a2l-dynamic-layout.test.ts) · [Browserfälle](../e2e/a2l-dynamic-layout.spec.ts) · [Gegenrechnung](../scripts/check-exchange.mjs)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 812 von 812 Tests in 50 Dateien bestanden, darunter 39 neue Fälle für A2L.04. Dieselbe A2L ergibt bei 2 von 4 Punkten den Wertebeginn `0x2008` und bei 3 von 4 Punkten `0x200A`. |
| Belegung und Grenzen | Alle 24 Kombinationen von 1–4 X-Punkten, 1–3 Y-Punkten und zwei Speicherreihenfolgen für ein statisches 4 × 3-Feld geprüft. Kompakte Ablage, Ausrichtung, Reserven, 8-, 16- und 32-Bit-Zähler, beide Bytefolgen und absolute Zeiger geprüft. |
| Gegenproben | Jedes einzelne Byte der drei Abbilder einmal entfernt. Alle 52 Lücken stoppen Auflösung, Werteimport und Patch. Auch überlappende Felder, falsche Zähler, mehrdeutige Segmente sowie ein geänderter Zeiger auf identische Daten sperren die betroffene Operation. |
| `npm run check:exchange` | Python und GNU Binutils prüfen beide Bildformate für alle drei Fälle. CDFX-Dimensionen, Drehzahlen, Drehmomente und Adressen stimmen. Die Änderung 200 → 520 belegt direkt `02 08`, indirekt `08 02`. Exakt zwei Datenbytes wechseln. Abweichende Füll- und Fremdbytes der Patch-Datei bleiben erhalten. |
| Übernahme und Historie | Quellen und Werte werden in einem Ereignis übernommen. Geprüft sind auch `/include`, abgelaufene Vorschau, Berechtigungen, Migration mit demselben Quelltext, JSON, SQLite und Journal-Replay. Der frühere Stand bleibt reproduzierbar. |
| `npm run record:learning` | Alle sechs englischen Lernfolgen durchlaufen. Aufnahme und Quellnachweis von 01 und 02 aktualisiert. Die übrigen vier Dateien mit unveränderten Quellnachweisen bleiben erhalten. |
| `npm run build` | TypeScript, Vite, Offline-Paket, sechs Lernfolgen und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | 167 von 167 Browserfällen bestanden. Drei neue Abläufe prüfen Migration, DE/EN, Entwurfserhalt, Offline-Neustart nach Wertänderung, Freigabe und den gesperrten sowie den zulässigen Download. |
| Zusätzliche Kontrollen | Nach Offline-Neuladen im deutschen Importdialog bei 1280 px und der englischen Vorschau bei 320 px kein horizontaler Überlauf und keine Befunde im automatischen axe-Lauf. Neun Python-Prüfungen, Formatierung, Dokumentlinks, INV-01 bis INV-08 und SQLite-DDL geprüft. |

**Abnahmegrenze.** Synthetische lokale Probe. Die Zeigerprüfung gilt für absolute `PWORD`- und `PLONG`-Ziele im selben eindeutigen Datensegment. Für E7.1 fehlen freigegebene Eingangsdaten und der Gegenimport in einer benannten Version von INCA oder CANape. UX.06 bleibt mit 0 von 5 Beobachtungen zurückgestellt.

## A2L.03 · Zwei Werte im selben Speicherwort

[Anleitung und Sollwörter](A2L_BIT_MASK.md) · [Testdaten](../examples/a2l-mask) · [Modultests](../tests/a2l-bit-mask.test.ts) · [Browserfälle](../e2e/a2l-bit-mask.spec.ts) · [Gegenrechnung](../scripts/check-exchange.mjs)

| Prüfung | Lokaler Befund am 30.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 773 von 773 Tests in 49 Dateien bestanden. Die 52 neuen Fälle prüfen direkte vorzeichenlose Einzelwerte, beide Bytefolgen, identische und versetzte Adressen, verteilte Masken, Segmentgrenzen, Eingabelimits, Rechte und Wiederanlauf. |
| Feldgrenzen | Alle 256 möglichen Startbytes eines Worts mit den Masken `0x0A` und `0x50` gelesen, unverändert ausgegeben und jeweils einzeln sowie gemeinsam gepatcht. Auch das oberste Bit von 32- und 64-Bit-Wörtern geprüft. Nicht exakt darstellbare Feldwerte werden abgewiesen. |
| `npm run check:exchange` | Python und GNU Binutils mit HEX und S19. Adresse `0x1234`, Feldwerte 3 und 6, physische CDFX-Werte 30 % und 6. Nach Änderung beider Felder im Parameterabbild `A6 5B → A2 6B`, im getrennten Original `C6 5A → C2 6A`. Beide Einzeländerungen und der unveränderte Durchlauf entsprechen dem Speicherplan. Vorherige Beispiele E4, A2L.01 und A2L.02 ebenfalls bestanden. |
| Journal und Berechtigung | Bei einem Merge bleiben die unbelegten Bits am Ziel. JSON, SQLite und Replay reproduzieren die beiden Zweige. Eine Änderung der Maske verwirft den Feldwert. Bei Schemawechsel entfällt der Originalnachweis. Ein Schreibrecht für `FanDuty` schließt `HeatLevel` nicht ein. Die regulierte Heizstufe in der Gegenprobe löst eine eigene Prüfpflicht aus. |
| `npm run record:learning` | Alle sechs englischen Lernfolgen mit 69 Kapiteln durchlaufen. Die ersten beiden Aufnahmen und ihre Quellnachweise sind aktualisiert. Die vier Folgen mit unverändertem Quellnachweis behalten die vorherigen Dateien. |
| `npm run build` | TypeScript, Vite, Prüfung der sechs Lernfolgen, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | 164 von 164 Browserfällen bestanden. Neue Fälle mit gesperrtem Bildexport, begründeter Fehlermeldung, DE/EN, unzulässigem Rohwert, Offline-Neustart, Prüfung des Downloads und Erhalt eines Entwurfs bei Maskenkollision. |
| Offline-Zusatzprobe | Nach Abschalten des Netzes und Neuladen die eingebetteten Dateien importiert, beide Felder bearbeitet, HEX, S19 und CDFX heruntergeladen, freigegeben und beide Zielkopien erzeugt. Die vier Nutzbytes lauten jeweils `AB C2 6A CD`. Im geöffneten Importdialog auf Deutsch bei 1.280 px und auf Englisch bei 320 px kein horizontaler Überlauf und keine Befunde der geprüften axe-Regeln. |
| Weitere Prüfungen | Neun Python-Prüfer zu E6 bis E8, Prettier, acht Invarianten in vier Dokumenten, lokale Verweise und SQLite-DDL bestanden. |

**Vorläufe.** Die sechs ersten Positivtests scheiterten im bisherigen Parser mit `SCHEMA`. Beim Einbau wurden eine unvollständige Vergleichsabfrage im Test und ein überzähliger JSX-Abschluss korrigiert. Die Formatprüfung verlangte einen weiteren Zeilenumbruchabgleich im neuen Browserfall.

**Abnahmegrenze.** Synthetisches lokales Profil. Keine Freigabe für signierte Ziele, maskierte Blöcke, `BIT_OPERATION` oder Fahrzeugprogrammierung. Eine unabhängige Rücklesung in der Zielversion von INCA oder CANape steht aus. Die Feldprüfung UX.06 bleibt mit 0 von 5 Beobachtungen zurückgestellt.

## A2L.02 · Eingebettete Achsen mit fester Länge

[Anleitung und Speicherplan](A2L_STD_AXIS.md) · [Testdaten](../examples/a2l-std) · [Modultests](../tests/a2l-std-axis.test.ts) · [Browserfälle](../e2e/a2l-std-axis.spec.ts) · [Gegenprüfung](../scripts/check-exchange.mjs)

| Prüfung | Lokaler Befund am 29.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 721 von 721 Tests in 48 Dateien bestanden. 38 neue Fälle prüfen unter anderem Feldposition, Achsenrichtung, Bytefolge, Segment- und Zellgrenzen, gemischte Achsen, Prüfung von Teilimporten, Rollen und Wiedergabe. |
| Betriebspunkt | Drei Drehzahlen und zwei Temperaturen ab `0xFFF8` belegen acht Bytes vor den Werten ab `0x10000`. `Torque[4]` enthält 300 Nm bei 1.500 rpm und 30 °C. Nach Änderung von `Torque.X[1]` auf den Rohwert 165 liegt derselbe Wert bei 1.650 rpm. Bei Auswahl der Temperaturachse behält das Kennfeld die Einheit Nm. |
| `npm run check:exchange` | Python und GNU Binutils bestätigten für HEX und S19 jeweils elf Adressen und 20 Kalibrierbytes. Die eingebetteten CDFX-Achsen stimmen mit den physischen Stützstellen überein. Nach Änderung von Drehzahl und Drehmoment sind in beiden Originalabbildern drei Datenbytes geändert und 19 erhalten. E4 und A2L.01 ebenfalls bestanden. |
| Gegenproben | Eine abweichende Achse bei isolierter Übernahme von `Torque[4]` sperrt die Patch-Kopie mit `PATCH_AXIS`. Bei unvollständigen Achsenbytes oder dynamischem Zähler entsteht keine übernehmbare Vorschau. Die vorherige Eingabe bleibt erhalten. |
| `npm run record:learning` | Alle sechs Folgen mit 69 Kapiteln durchlaufen. Die ersten beiden Aufnahmen und ihre Quellnachweise sind aktualisiert. Der Quellstand der übrigen vier Folgen ist unverändert. |
| `npm run build` | TypeScript, Vite, Prüfung der sechs Lernfolgen, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | 162 von 162 Browserfällen bestanden. Die zwei neuen Browserfälle prüfen Struktur und Werte, Bearbeitung der Drehzahl, Offline-Neustart, CDFX- und HEX-Export sowie Fehlermeldungen auf Deutsch und Englisch. |
| Offline-Zusatzprobe | Nach dem Offline-Neuladen im frischen Chromium-Profil beide Beispieldateien importiert, Drehzahl und Drehmoment geändert und freigegeben. Bei HEX und S19 jeweils den Stopp mit `PATCH_AXIS` und danach die geprüfte Kopie mit drei geänderten Datenbytes bestätigt. Im geöffneten Importdialog auf Deutsch bei 1.280 px und auf Englisch bei 320 px kein horizontaler Überlauf und keine Befunde der geprüften axe-Regeln. |
| Weitere Prüfungen | Neun Python-Prüfer zu E6 bis E8, Prettier, acht Invarianten in vier Dokumenten, lokale Verweise und SQLite-DDL bestanden. |

**Vorläufe.** Der alte Parser wies alle sieben ersten Positivfälle am `RECORD_LAYOUT` ab. Im ersten Browserlauf fehlte dem Test die Kennung im zugänglichen Zellnamen. Ein weiterer Test deckte die falsche Einheit über dem Kennfeld bei Auswahl einer Achse auf. Nach Korrektur von Selektor und Einheitenzuordnung bestehen die betreffenden Fälle.

**Abnahmegrenze.** Nur direkt adressierte `CURVE` und `MAP` mit explizit festen Anzahlen für die eingebetteten Achsen. Dynamische Zähler, Zeiger und implizite Füllbytes bleiben gesperrt. Die unabhängige Gegenrechnung am synthetischen Beispiel deckt keinen Gegenimport in ein Herstellerwerkzeug ab. E7.1 und die zurückgestellte Feldprüfung UX.06 mit 0 von 5 Beobachtungen bleiben offen.

## A2L.01 · Lokale Dateisätze mit `/include`

[Anleitung und Grenzen](A2L_INCLUDES.md) · [Auflösung](../tests/a2l-includes.test.ts) · [Projekt und Replay](../tests/a2l-project.test.ts) · [Browserfälle](../e2e/a2l-includes.spec.ts) · [Gegenprüfung](../scripts/check-exchange.mjs)

| Prüfung | Lokaler Befund am 29.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 683 von 683 Tests in 47 Dateien bestanden. 33 neue Fälle prüfen unter anderem verschachtelte Fragmente, Quellorte im zweiten Modul, doppelte und mehrdeutige Pfade, falsche Zeichenkodierung, Grenzwerte und abgewiesene Eingaben. |
| Referenzfall | Die [vier Quellen](../examples/a2l) und die [E4-Einzeldatei](../examples/e4/bench.a2l) ergeben dieselben elf Parameter und Adressen. `Torque[4]` enthält nach Import von `values.hex` den Rohwert 300. Die Deklaration führt zu `parameters.inc`, Zeile 1. CDFX mit abweichender A2L-Prüfsumme wird abgewiesen. |
| `npm run check:exchange` | Python und GNU Binutils bestätigten für beide Beschreibungen in HEX und S19 jeweils 20 Kalibrierbytes sowie sechs Bytes vor und nach dem Patch. Die beiden Nachbarbytes blieben erhalten. |
| Projekt | Vorschau ohne Originaltext, Rollenprüfung und Verfall alter Vorschau-IDs bestanden. Replay, JSON, SQLite und CLI geprüft. Originaldownload einschließlich UTF-8-BOM und CRLF bytegleich. Geänderter Text mit altem Dateihash und vertauschte Originaleinträge wurden abgewiesen. |
| `npm run record:learning` | Alle sechs Folgen mit 69 Kapiteln durchlaufen. Aktualisiert sind die beiden Folgen mit geänderten Quelldateien. Die übrigen vier behalten bei identischem Quellnachweis ihre bisherigen Aufnahmen. |
| `npm run build` | TypeScript, Vite, Prüfung der sechs Lernfolgen, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e -- --workers=2` | 160 von 160 Browserfällen bestanden. Vier neue Fälle prüfen Vorschau, Ordner, Modulwahl, Erhalt des offenen Entwurfs nach Fehler, Neuladen und Downloads. Im englischen Importdialog bei 320 CSS-Pixeln meldete axe-core keine Verstöße in den geprüften Regeln. Kein horizontaler Überlauf. |
| Offline-Zusatzprobe | In einem frischen Chromium-Profil nach Bereitschaft des Service Workers die Netzwerkverbindung abgeschaltet und die App neu geladen. Beispiel und HEX importiert, nochmals neu geladen, `Torque[4]` mit Rohwert 300 in `parameters.inc`, Zeile 1 gefunden. Alle vier Originaldownloads stimmten byteweise mit den Beispieldateien überein. |
| Weitere Prüfungen | Alle neun Python-Prüfer zu E6 bis E8, Prettier, acht Invarianten in vier Dokumenten, lokale Verweise und SQLite-DDL bestanden. |

**Vorläufe.** Der erste Modultest fand noch keinen Resolver. Im ersten Browserlauf erfasste der Selektor für xCU auch die Zielauswahl. Ein zweiter Test mischte Dateipfade und Speicherpuffer in einer Dateiauswahl. Nach präziser Feldwahl und einheitlicher Übergabe der Testdateien bestanden alle vier Fälle im gezielten Lauf. Nach einer Unterbrechung wurde der gesamte Browserlauf von vorn gestartet.

**Abnahmegrenze.** Die Ergebnisse gelten für das beschriebene lokale Profil und synthetische Eingaben. Eine unabhängige A2L-Auswertung mit freigegebenem Korpus in einer benannten Version von INCA oder CANape bleibt für E7.1 offen. Für `#include` ist kein Lieferantenprofil belegt. UX.06 bleibt zurückgestellt, 0 von 5 Feldsitzungen.

## UX.05a · Werkstatt vor der Feldprüfung

[Beispiel und Bedienung](WORKSPACE.md#das-neue-beispiel-öffnen) · [Fachliche Gegenproben](../tests/workshop.test.ts) · [Browserfälle](../e2e/workshop.spec.ts) · [Zugänglichkeit](../e2e/accessibility.spec.ts)

| Prüfung | Lokaler Befund am 29.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 650 von 650 Tests in 45 Dateien bestanden. Sechs neue Fälle prüfen Rolle, Pflichtbegründung, veraltete Anfragen, Sperre über Varianten hinweg, erneutes Review nach einer Korrektur, Wiederherstellung, Beispieldaten, Achsen und Revisionsbindung. |
| Review und Projektdaten | Die Ablehnung bleibt nach dem Neuladen und dem Rückimport aus JSON und SQLite erhalten. Ein geänderter Kommentar oder eine umgeschriebene Entscheidung wird erkannt. Die CLI meldet die Sperre ohne Freitext. Das bisherige SQLite-Schema ist bytegleich erhalten. Erst die Ablehnung erfordert Version 2. |
| Aktualisierung des Bestands | In einem isolierten Browserprofil mit dem bisherigen Stand [2fca3f6](https://github.com/Upgrade92/SolveEtCalibra/commit/2fca3f6f66a540657083401af5dacf348cf86977) `IdleSpeed` auf 857 gesetzt und gespeichert. Unter derselben lokalen Adresse die neue Version geladen und einen Entwurf mit 861 angelegt. Nach Öffnen des neuen Beispiels mit zwölf Kennfeldzellen in einem eigenen Tab blieben der Entwurf und sein Kommentar im ursprünglichen Tab erhalten. Die SHA-256-Prüfsumme der gespeicherten OPFS-Projektdatei war vor und nach dem Wechsel identisch. |
| `npm run build` | TypeScript, Vite, Prüfung der sechs Lernfolgen, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. TypeScript und Prettier nach der letzten Teständerung erneut geprüft. |
| `npm run record:learning` und `npm run record:demos` | Sechs englische Folgen mit 69 Kapiteln und vier deutsche Kurzvideos mit 50 Kapiteln neu aufgenommen. `ffprobe` bestätigte jeweils 1280 × 1000 Pixel, 90 bis 150 Sekunden für die Folgen und 51 bis 56 Sekunden für die Kurzvideos. Dateigröße und SHA-256 aller Lernfolgen stimmen mit dem Verzeichnis überein. |
| `npm run e2e -- --workers=2` | 156 von 156 Browserfällen bestanden. Geprüft sind unter anderem die gruppierte Navigation, die kurze Fußzeile, Bedienhinweise per Tastatur und Touch, die Ablehnung mit anschließender Korrektur, die direkte Zellwahl, Aufgabenfilter sowie die Trennung von Entwurf und neuem Beispiel. |
| Zugänglichkeit | `axe-core` in DE und EN bei 320 und 1280 CSS-Pixeln für Kennfeld, offenes Review, abgelehnte Revision und Aufgaben. Alle 16 Kombinationen ohne gemeldeten Verstoß und ohne horizontalen Seitenüberlauf. Die geöffnete Auswahl mit langem Variantennamen wurde bei 320, 390, 600, 995 und 1440 Pixeln geprüft. |
| Weitere Gegenproben | `npm run check:exchange` bestätigte in HEX und S19 jeweils 20 Kalibrierbytes sowie sechs Bytes vor und nach dem Patch. Die neun Python-Prüfer für die Vertragsbeispiele, der Abgleich der acht Invarianten in vier Dokumenten, die internen Verweise und die SQLite-DDL bestanden. |

**Befunde aus den Vorläufen.** Die erste Modulprüfung zeigte einen fehlenden historischen Vorlagenschritt im E6-Beispiel und einen Fehler beim Vergleich von WebVTT-Text mit `&`. Die historische Vorlage ist wieder Teil des Vertragsfalls, die Anzeige wird gegen den dekodierten Text geprüft. Das erweiterte Beispiel besitzt eigene E3-Belege.

Im ersten Browserlauf bestanden 147 von 155 Fällen. Drei Tests suchten Verweise noch in der alten Fußzeile, ein Test beobachtete nur das native `disabled` und die Prüfung eines Untertitels berücksichtigte die Kodierung nicht. Zwei Pilotabläufe erkannten eine fehlende Formularübermittlung. Die Bestätigung ist wieder eine explizite Absendeaktion. Die Prüfung langer Namen startet nach der Variantenanlage am Kopf der Seite. Die zusätzliche Sicht- und Zugänglichkeitsprüfung führte zu getrennten Flächen für Rollenwahl und Suche sowie zu lesbaren Aufgabenanzahlen für Hilfsmittel. Ein weiterer Browserfall sichert diese Korrekturen.

**Abnahmegrenze.** Die Rollen sind lokal simuliert. Native Screenreader, echter Browserzoom und die fünf beobachteten Erstnutzungen für UX.06 bleiben offen. Bisher liegen 0 von 5 Beobachtungsprotokollen vor.

## UX.06 · Erstnutzung für CR-291 vorbereiten

**Feldprüfung offen · 0 von 5 Personen.** Diese Prüfung belegt den Ablauf und die Berechnung. Es liegen keine Erstnutzungsprotokolle vor. Die folgenden Probeläufe und Gegenbeispiele sind synthetisch und zählen nicht als fachliche Abnahme.

[Moderationsanleitung](FIRST_USE.md) · [Wertung](../src/first-use/study.ts) · [Modultests](../tests/first-use.test.ts) · [Browserfälle](../e2e/first-use.spec.ts) · [Prüfer](../scripts/check-first-use.mjs)

| Prüfung | Lokaler Befund am 29.12.2026 |
| --- | --- |
| Modultests | `npm test -- --maxWorkers=1` bestand alle 644 Fälle in 44 Dateien. Sieben neue Fälle prüfen den unveränderten Aufgabentext, den Rückweg, die Belegzeit, Hilfe, Abbruch, falsche Freigaben, Dateifehler und die getrennte Wertung. |
| `npm run check:contract -- --maxWorkers=2` | 388 von 388 Vertragsfällen in elf Dateien bestanden. In der Gesamtsuite enthalten. |
| `npm run build` | TypeScript, Vite, Prüfung der sechs Aufnahmen, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. Mit derselben synthetischen Commit-ID waren alle 118 Dateien in `dist` nach `npm ci --ignore-scripts` bytegleich. `npm audit --audit-level=high` meldete keine bekannten Schwachstellen. |
| `npm run e2e -- --workers=2` | 148 von 150 beim ersten Gesamtlauf. Alle fünf neuen Fälle bestanden. Nach den unten beschriebenen Korrekturen liefen die drei Dateien für Erstnutzung, Vergleich und Lernzentrum mit einem Worker erneut. 21 von 21 bestanden, einschließlich der beiden zuvor fehlgeschlagenen Fälle. |
| Arbeitsauftrag und Belege | Beide Aufträge als je eine A4-Seite mit neutralem Wortlaut ausgegeben. In zwei frischen Browserkontexten über den Arbeitsplatz und die geführte Änderung zu `DEC-291`, A, B und C sowie von C zurück zu `CR-291` und den beiden geänderten Werten navigiert. Der Weg war in beiden Sprachen ausführbar. |
| Erfassung | Die Zeitmessung und Eingaben blieben beim Wechsel DE ↔ EN erhalten. Das private Protokoll ließ sich offline fortsetzen. Kurzberichte, abweichende Revisionen, übergroße Dateien und doppelte Kürzel wurden abgewiesen. Ohne feste Revision war nur ein Probelauf verfügbar. Bei einer kompletten synthetischen Übungsreihe über die Oberfläche stimmten der heruntergeladene Kurzbericht und die CLI-Berechnung aus dem vollständigen Protokoll exakt überein. Das Ergebnis blieb `practice`. |
| Wertung | Vier selbstständige Lösungen vor Sitzung fünf bleiben offen. Eine von fünf Antworten mit Moderationshinweis ist mit dem Mindestziel vereinbar. Eine einzige falsche Freigabe von B, C oder beiden stoppt die Feldwertung selbst bei Abbruch. Fünf Übungseinträge bleiben ein Probelauf. |
| CLI | Zwölf separate Aufrufe mit generierten Eingaben. Korrekte Exitcodes für Zielerreichung, verfehltes Ziel, unvollständige Reihe, zwei Stoppfälle, Probelauf, vorgegebene Wertung, Versionsmix, doppelte Schlüssel, ungültiges UTF-8, Größe und fehlenden Pfad. Keine Testnotizen, Browsernamen, Pfade oder Sitzungskürzel in der Ausgabe. |
| Darstellung und Bedienung | Beide Sprachen, fünf Ansichten und 14 Breiten von 320 bis 1440 CSS-Pixeln. Kein horizontaler Überlauf in 140 Kombinationen. 20 zusätzliche axe-Prüfungen bei 320 und 1280 CSS-Pixeln ohne gemeldeten Verstoß. Zwei zu lange Optionsbezeichnungen im schmalen Auswahlfeld gekürzt und separat in beiden Sprachen nachgemessen. |
| Gegenprüfungen | Neun Python-Prüfer zu E6 bis E8, `npm run check:exchange` für HEX und S-Record, Codeformatierung, lokale Verweise, SQLite-DDL, Fremdschlüssel und die acht Invarianten in den vier Kerndokumenten geprüft. |

**Korrekturen und Wiederholungen.** Der neue Tastaturtest zeigte fehlenden Fokus nach dem Stoppen. Der Fokus folgt jetzt jedem Schrittwechsel. Ungültige und doppelte Sprachwerte bleiben vor dem Laden der Ansicht erhalten, damit die Routenprüfung sie abweisen kann. Im ersten Browsergesamtlauf überschritt der Klick auf **Vergleich** vier Sekunden. In der ersten Lernfolge kam **Tab** vor dem Fokuswechsel auf die Überschrift. Die Tests prüfen jetzt zuerst den geladenen Ausgangswert bzw. den Fokus auf **Calibration data**. Die Zeitgrenzen blieben bestehen. Zwei frühe Modultestläufe überschritten in je einem Fall von `check-project.test.ts` fünf Sekunden. Getrennt von den Browserprüfungen bestanden zunächst alle sieben CLI-Fälle und dann die gesamte Modulsuite mit unveränderten Zeitgrenzen.

**Offene Nachweise.** Die Moderation muss fünf unterschiedliche Fachanwender und den gemeinsamen Teststand bestätigen, die tatsächlich gezeigten Belege prüfen und Befunde getrennt vom OEM-Pilot dokumentieren. Eine bestandene Dateiprüfung bestätigt diese Voraussetzungen nicht. Native Screenreader und Browserzoom bleiben im Zielumfeld zu prüfen.

## UX.05 · Lernzentrum mit sechs Folgen

[Bedienung](LEARNING_CENTRE.md) · [Aufnahmen](demos/README.md) · [Modultests](../tests/learning-centre.test.ts) · [Browserfälle](../e2e/learning-centre.spec.ts) · [Zugänglichkeit](ACCESSIBILITY.md)

| Prüfung | Lokaler Befund am 29.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 637 von 637 Fällen in 43 Dateien bestanden. Vier neue Tests prüfen die sechs Aufnahmen, die Zeitachsen, geänderte Quellen und eindeutige Kapitellinks. |
| `npm run check:contract -- --maxWorkers=2` | 388 von 388 Vertragsfällen in elf Dateien bestanden. In der Gesamtsuite enthalten. |
| `npm run build` | TypeScript, Vite, Prüfung der sechs Aufnahmen, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. Nach `npm ci --ignore-scripts` waren alle 110 Dateien in `dist` bytegleich. `npm audit --audit-level=high` meldete keine bekannten Schwachstellen. |
| `npm run e2e -- --workers=2` | 145 von 145 Browserfällen in 13,4 Minuten bestanden. 15 neue Fälle prüfen den Einstieg aus einem Entwurf, die englischen Abläufe, Medien, Untertitel, Offline-Kopien, die textbasierte Nutzung und ungültige Verweise. |
| `npm run record:learning` | Sechs stumme WebM-Dateien mit englischer Oberfläche, 1280 × 1000 Pixeln und 20 Bildern pro Sekunde erzeugt. Laufzeiten 90, 120, 90, 120, 150 und 120 Sekunden. Insgesamt 10 277 633 Byte. ffprobe bestätigte ein Schlüsselbild an jedem der 69 Kapitelanfänge. |
| `npm run check:learning` | Alle 69 Ziele im englischen Browserablauf erreicht. `node scripts/record-demos.mjs --check` bestätigte zusätzlich die 50 Schritte der vier bisherigen Filme. Die vier ursprünglichen WebM-Dateien blieben unverändert. |
| Kapitelgrenzen | Bei exakt 10 Sekunden zeigte Chromium zuerst zwei aufeinanderfolgende Untertitel zugleich. Jeder vorangehende Text endet jetzt eine Millisekunde vor der nächsten Kapitelzeit. Bei 138 Einzelsprüngen in DE und EN stimmten Zeit, Kapiteladresse und aktiver Text. Die erneute Auswahl desselben Kapitels setzt die Wiedergabe pausiert auf dessen Beginn. |
| Offline und Integrität | Kein WebM-Abruf beim Einstieg oder Lesen. Jede der sechs Folgen nach gezieltem Speichern ohne Netz neu geladen und am letzten Kapitel abgespielt. Video und Untertitel separat verglichen. Eine gezielt veränderte Kopie von 01 wurde gesperrt. Beim Löschen blieb 06 offline abspielbar, der Text von 05 war ohne gespeichertes Video lesbar. |
| Veraltete Quellen | In einer separaten Kopie je ein Bit in CDFX-Beispiel, Archiv, Arbeitsplatzcode und WebM geändert. Die Prüfung wies alle vier Abweichungen ab. Die Prüfung des geänderten CDFX-Beispiels stoppte den Offline-Build bei Folge 06. |
| Bildschirm und Bedienung | Je sechs Folgen in beiden Sprachen bei 14 Breiten von 320 bis 1440 CSS-Pixeln. Kein horizontaler Überlauf in 168 Kombinationen. 36 zusätzliche axe-Prüfungen vor und während der Wiedergabe ohne gemeldete Verstöße. Nach der Korrektur des Arbeitsplatz-Links enthält sein zugänglicher Name auch die sichtbare Beschreibung. |
| Gegenprüfungen | Neun Python-Prüfer zu E6 bis E8, `npm run check:exchange` für HEX und S-Record, Codeformatierung, lokale Verweise, SQLite-DDL, Fremdschlüssel und die acht Invarianten in den vier Kerndokumenten geprüft. |

**Wiederholung unter Last.** Beim gleichzeitigen Lauf der Browser- und Modultests überschritten vier CLI-Fälle in `check-project.test.ts` und ein Fall in `pilot-archive.test.ts` die Zeitgrenzen von fünf bzw. 15 Sekunden. Im ersten getrennten Lauf überschritt noch ein CLI-Fall die Fünf-Sekunden-Grenze um 14 ms. Eine frische Kopie desselben Git-Baums im temporären Verzeichnis bestand alle 637 Fälle und die separate Vertragssuite mit unveränderten Zeitgrenzen.

**Grenzen.** Synthetische Daten und lokal simulierte Rollen. Die Prüfsummen bestätigen die Übereinstimmung mit der Auslieferung. Die native Prüfung mit Screenreadern, den Mediensteuerungen der Zielbrowser und Browserzoom bleibt offen. Der [Beobachtungsbogen für UX.06](FIRST_USE.md) enthält keine Ergebnisse von Fachanwendern. Die automatisierten Prüfungen belegen weder Lernerfolg noch eine Betriebsfreigabe.

## UX.04 · Geführte Änderung vom Auftrag zum Pilotarchiv

[Anleitung](GUIDED_TRACE.md) · [Daten- und Kontextprüfung](../tests/guided-trace.test.ts) · [Browserfälle](../e2e/guided-trace.spec.ts) · [Tastatur und virtuelle Sprachausgabe](ACCESSIBILITY.md)

| Prüfung | Lokaler Befund am 29.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 633 von 633 Fällen in 42 Dateien bestanden. Vier neue Fälle prüfen die gemeinsame Akte, geänderte Bytes, einen abweichenden Prüfwert, Kontext und zulässige Wege. |
| `npm run check:contract -- --maxWorkers=2` | 388 von 388 Vertragsfällen in elf Dateien bestanden. Die Fälle sind in der Gesamtsuite enthalten. |
| `npm run build` | TypeScript, Vite, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. Alle 99 Dateien in `dist` nach `npm ci --ignore-scripts` bytegleich. `npm audit --audit-level=high` meldete null bekannte Schwachstellen. |
| `npm run e2e -- --workers=2` | 130 von 130 Browserfällen in 4,0 Minuten bestanden. Sechs neue Fälle prüfen Einstieg aus einer laufenden Bearbeitung, Belegverwechslung, Rückwärtssuche, Offline-Bedienung, Kontextfehler und Zugänglichkeit. |
| Belegprüfung | Zusätzlich je Sprache alle 18 Belegschaltflächen für zwölf verschiedene Dateien geöffnet. Alle 36 Downloads stimmen byteweise mit den jeweiligen Originalen überein. Angezeigte SHA-256-Werte mit Node nachgerechnet. Escape stellte jeweils den Fokus wieder her. |
| Bildschirm | Alle acht Schritte in DE und EN bei 13 Breiten von 320 bis 1440 CSS-Pixeln. Kein horizontaler Überlauf in 208 Kombinationen. Sichtkontrolle der Fahrzeug- und Archivansicht bei 320 Pixeln. |
| axe-core 4.14.1 | Zusätzlich je acht Schritte, acht Belegdialoge und der gesperrte CDFX-Rückimport in DE bei 320 × 640 und EN bei 1280 × 900. Nach Korrektur keine automatischen Treffer in diesen 34 Zuständen für die gewählten WCAG-Regeln. |
| Gegenprüfungen | Die neun Python-Prüfer zu E6 bis E8 und `npm run check:exchange` für HEX und S-Record bestanden. Formatierung des geänderten Codes, Verweise, SQLite-DDL, Fremdschlüssel und acht Invarianten in vier Dokumenten geprüft. |

**Beobachtung und Korrektur.** Beim Wechsel zur richtigen Datei war die aktivierte Taste kurzzeitig zu hell. Der Hintergrund wechselt jetzt gleichzeitig mit der Schrift. Die virtuelle Sprachausgabe wiederholte den Status bei Schrittwechseln mehrfach. Die Statusregion erhält jetzt pro Wechsel einen neuen Text. Zwei gezielte Browserprüfungen sichern die Korrekturen ab. Die Prüfung mit nativen Hilfsmitteln und echtem Browserzoom ist weiterhin offen.

**Geltungsbereich.** Der Werkstattentwurf `843` blieb im Ursprungstab erhalten. Die Offline-Führung öffnete in einem frischen Profil keine Projektdatenbank. Ein gemischter Link mit Projektkennung stoppte. `winter.cdfx` sperrte die weiteren Schritte trotz identischer Zellwerte. Mit `return.cdfx` stimmte der Rückimport. Der Widerruf von `BENCH-02` erfasste B und C. `DEC-291` blieb gleich. Die Wiederholung bestätigt die Konsistenz der synthetischen Akte anhand des mitgelieferten Prüfwerts. Unabhängige Herkunft, Betriebsfreigabe und Nachprüfung bleiben außerhalb der Übung.

## UX.03 · Zugänglichkeit von Arbeitsplatz, Suche und Editor

[Prüfprotokoll mit Sprachfolge und Gegenproben](ACCESSIBILITY.md) · [Playwright-Fälle](../e2e/accessibility.spec.ts) · [Bedienung](WORKSPACE.md#mit-der-tastatur)

| Prüfung | Lokaler Befund am 28.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 629 von 629 Fällen in 41 Dateien bestanden. |
| `npm run check:contract -- --maxWorkers=2` | 388 von 388 Vertragsfällen in elf Dateien bestanden. Diese Fälle sind bereits in der Gesamtsuite enthalten. |
| `npm run build` | TypeScript, Vite, Offline-Dateien und CycloneDX 1.5 mit 136 Komponenten einschließlich SQLite 3.54.1 bestanden. Nach `npm ci --ignore-scripts` waren alle 91 Dateien in `dist` bytegleich zum lokalen Testbuild. `npm audit --audit-level=high` meldete null bekannte Schwachstellen. |
| `npm run e2e` | 124 von 124 Browserfällen bestanden in 7,2 Minuten. Sieben neue Fälle für Tastatur, Fokus, Dialoge, kleine Fenster, Statusmeldungen und automatische Prüfung bestanden auch im gezielten Lauf. |
| axe-core 4.14.1 | In sechs Zuständen des Kernwegs nach Korrektur keine automatisch festgestellten Verstöße gegen die ausgewählten WCAG-Regeln. Im ersten Durchlauf fielen Kontraste und Abweichungen zwischen sichtbarer Beschriftung und zugänglichem Namen auf. |
| Bildschirm und Tastatur | Je 26 Breiten von 320 bis 1440 CSS-Pixeln für Arbeitsplatz, Suche und Editor in DE und EN. Kein horizontaler Seitenüberlauf in 156 Kombinationen. Sichtkontrolle und Tastaturprobe mit 320 × 256 CSS-Pixeln. |
| Demodrehbücher | Alle 50 Kapitelziele der vier Abläufe erreicht und die zugehörigen Prüfungen ausgeführt. Die vorhandenen Videos wurden nicht neu aufgenommen. |
| Gegenprüfungen | Die neun Python-Prüfer zu E6 bis E8 und `npm run check:exchange` für HEX und S-Record bestanden. Formatierung des geänderten Codes, Verweise, SQLite-DDL, Fremdschlüssel und alle acht Invarianten in vier Dokumenten geprüft. |

**Manuelle Gegenprobe.** Der virtuelle Screenreader Guidepup 0.36.0 meldete zunächst einen Fokuswechsel zur Sprachtaste und mehrfach dieselbe Vorschau. Nach der Korrektur begann die Suche direkt im Feld. Bei zügiger Eingabe folgte nach der Pause eine Ansage. Der Entwurf `IdleSpeed` mit `842` blieb über den zweiten Suchsprung zu `StartSpeed` und den Importdialog erhalten. Die zusätzliche Null in der Simulation wurde anhand des Chromium-Zugänglichkeitsbaums eingegrenzt.

**Offene Nachweise.** Die virtuelle Ausgabe und der Umbruch bei kleiner Fläche decken die Prüfung mit nativem Screenreader und der Zoomfunktion eines Desktopbrowsers nur teilweise ab. Diese beiden Versuche, weitere Fachabläufe und die Abnahme durch Anwender stehen aus. Aus diesem Lauf ergibt sich keine WCAG-Konformitätsaussage.

## UX.02 · Übergreifende Suche und kontextabhängige Aktionen

[Anleitung](WORKSPACE.md#werkstatt-durchsuchen) · [Modultests](../tests/workspace-search.test.ts) · [Browserfälle](../e2e/workspace-search.spec.ts) · [Produktplan](PRODUCT_ROADMAP.md)

| Prüfung | Lokaler Befund am 28.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 629 von 629 Fällen in 41 Dateien bestanden. Acht neue Fälle für Suche, Projektgrenzen und Nachweiszuordnung. |
| `npm run check:contract -- --maxWorkers=2` | Die 388 Vertragsfälle in elf Dateien sind Bestandteil der Gesamtsuite und bestanden auch separat. |
| `npm run build` | TypeScript, Vite, Offline-Dateien und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 117 von 117 Browserfällen bestanden. Sieben neue Fälle für Suche, Abbruch, Rückkehr, Projekte, Aufträge, Nachweise, Tastatur, Sprache und Offline-Betrieb. |
| Darstellung | Auf Deutsch und Englisch wurden Arbeitsplatz, Suche nach `CR-291` und Fachansicht bei je 24 Breiten von 320 bis 1440 CSS-Pixeln auf horizontalen Überlauf geprüft. Alle 144 Kombinationen blieben innerhalb der Seitenbreite. |
| Unabhängige Gegenproben | Die neun Python-Prüfer von E6 bis E8 sowie die Byte- und Adressvergleiche für HEX und S-Record bestanden. Formatierung, lokale Verweise, SQLite-DDL, Fremdschlüssel und die Zuordnung aller acht Invarianten in vier Dokumenten geprüft. |

**Gezielter Belegaufruf.** In einem späteren Kommentar wurde der vollständige SHA-256-Wert eines älteren Ereignisses zitiert. Die anfängliche Volltextabfrage lieferte beide Stellen. Mit der gezielten Auswahl erhalten Audit-Log und Druck genau das angeforderte Ereignis. Eine unabhängige Volltextsuche liefert weiter beide Treffer. Ein Prüfstandsbericht ist über Berichts-ID und Dateiprüfwert auffindbar. Sein späterer Widerruf bleibt ein eigenes Ereignis.

**Entwürfe und Tastatur.** Die erneute Auswahl des gerade bearbeiteten Parameters zeigte zunächst den gespeicherten Wert in einer zweiten Ansicht. Die Suche verwendet jetzt die bereits geöffnete Eingabe. Zwei Entwürfe blieben bei der Rückkehr über einen Beleg und zwei Parameteransichten getrennt. Auch ein angefangener Auftrag blieb erhalten. Chromium leerte bei Escape zunächst nur das Suchfeld. Jetzt schließt ein Tastendruck den Dialog und gibt den Fokus zurück. Bei der Adresssuche `0x` stehen `FuelPressure` auf Trefferseite zwei und `FanStart` auf Seite drei. Die Gegenprobe prüft beide Seiten.

**Zusatzversuch mit 50.000 Einträgen.** Für eine lokale Browsermessung wurde der A2L-Block aus [scripts/measure.mjs](../scripts/measure.mjs) mit `MATRIX_DIM 50000` als Variante `Test50000` geladen. Die Anfrage `Probe` lieferte eine Gesamtzahl von 50.000 und vier sichtbare Zeilen. `T[49999]` lieferte genau einen Treffer mit Editorposition 49.992 am Seitenanfang. Der Editor zeigte `T[49999]`, die Rückkehr wieder `T[0]`. Die als UTF-8-JSON gemessenen Antwortinhalte des Workers umfassten 378 und 133 Bytes. Diese Einzelmessung erfasst weder den Speicherbedarf des Workers noch Netzwerkverkehr oder eine Laufzeitgarantie.

Die Ergebnisse gelten für die synthetischen Testdaten in Chromium. Die anschließende Tastatur- und Screenreader-Prüfung ist unter [UX.03](ACCESSIBILITY.md) dokumentiert.

## UX.01 · Arbeitsplatz und Fachansicht

[Arbeitsplatz](WORKSPACE.md) · [Modultests](../tests/workspace-home.test.ts) · [Browsertests](../e2e/workspace-home.spec.ts) · [Produktplan](PRODUCT_ROADMAP.md)

| Prüfung | Lokaler Befund am 28.12.2026 |
| --- | --- |
| `npm test -- --maxWorkers=1` | 621 von 621 Fällen in 40 Dateien bestanden. Fünf neue Fälle prüfen den Einstieg, die letzte Ansicht je Projekt, die Aufgabenzählung, den Filter und die getrennten Ziele. |
| `npm run check:contract -- --maxWorkers=2` | 388 von 388 Fällen in elf Dateien bestanden. Diese Fälle sind in der Gesamtsuite enthalten. |
| `npm run build` | TypeScript, Vite, Offline-Dateien und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 110 von 110 Browserfällen bestanden, darunter sieben neue Abläufe für UX.01. Weitere Fälle prüfen unter anderem die Übernahme eines Updates mit laufendem Entwurf, Aufgaben, Projektwechsel und Wiederherstellung. |
| Darstellung in Chromium | Je Sprache 18 Breiten zwischen 320 und 1440 CSS-Pixeln am Beispiel Orion GT. Kein horizontaler Seitenüberlauf und keine überbreiten Bedienelemente in den geprüften Bereichen. |
| Kompatibilität | Neun Python-Prüfer von der E6-Schnittstelle bis zum E8-Pilotarchiv bestanden. `npm run check:exchange` bestätigt die erwarteten Adressen und Bytes in HEX und S-Record. |
| Prüfungen vor Übergabe | Prettier für die geänderten TypeScript-, CSS- und Skriptdateien, Verweise, SQLite-DDL, Fremdschlüssel und Zuordnung der acht Invarianten in vier Dokumenten geprüft. |

**Weg zum Pilotarchiv.** Gezählt wurden Tab-Schritte ab dem ersten Fokusziel in einer frischen deutschen Sitzung bis zum Link. In [P4.33](https://github.com/Upgrade92/SolveEtCalibra/commit/f22cfb44609faa41a007360e14e0f5cd5c25d2ba) führte der Weg zur Fußzeile. Heute gibt es den direkten Link **Pilotarchiv prüfen**. Mit der Maus genügt ein Klick.

| Breite | P4.33 | UX.01 | UX.01 über „Zum Inhalt“ |
| --- | ---: | ---: | ---: |
| 1440 px | 54 | 20 | 6 und eine Eingabetaste |
| 390 px | 56 | 11 | 6 und eine Eingabetaste |

Bei 390 px lagen zuvor die ersten 14 Fokusziele im geschlossenen Menü. Auf beiden geprüften Wegen zum Archiv lagen nun alle Tab-Ziele im sichtbaren Bereich. Das ist eine Messung des Tastaturwegs in Chromium. Ein Test mit Screenreader und eine unabhängige Bewertung der Barrierefreiheit stehen noch aus.

**Gegenproben.** Nach der manuellen Umstellung von **Gesperrt** auf **Alle Varianten** öffnete der erneute Aufruf zunächst den alten Filter. Der Statusaufruf setzt ihn jetzt erneut. **Fortsetzen** behält die Auswahl. Ein ungespeicherter Rohwert und sein Kommentar überstehen den Sprachwechsel und den Abstecher in die Übersicht. Beim Wechsel von Basis zu Winter erscheinen die Werte der Zielvariante. Offline gelang der Start bei 320 px auch mit gesperrtem `localStorage`. Die Startseite forderte beim Laden keine WebM-Datei an.

Im ersten parallelen Testlauf vor der Implementierung fehlte das neue Modul noch. Neun bestehende CLI-Fälle überschritten unter Last die Zeitgrenze. Der anschließende vollständige Lauf mit einem Worker bestand mit unveränderten Zeitgrenzen.

## P4.33 · E8 Rückgabe und Prüfung des Pilotarchivs

[Empfang öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=de) · [Anleitung und Format](PILOT_ARCHIVE.md) · [Beispiel](../examples/e8/pilot-archive.json) · [Prüfwert](../examples/e8/pilot-archive.sha256)

| Prüfung | Lokaler Befund am 28.12.2026 |
| --- | --- |
| `npm run check:contract -- --maxWorkers=2` | 388 von 388 Fällen in elf Dateien bestanden, darunter [29 neue Tests](../tests/pilot-archive.test.ts). |
| `npm test -- --maxWorkers=1` | 616 von 616 Fällen in 39 Dateien bestanden. |
| `export:archive` und `check:archive` | Export des vollständigen Bogens stimmt bytegenau mit dem Beispiel überein. Mit passendem Prüfwert Exitcode 0. Die leere Vorlage bleibt mit 0/6 gesperrt. Sie liefert `BLOCKED`, mit dem Prüfwert der vollständigen Akte `RECEIPT`, jeweils Exitcode 2. Ohne Argument Exitcode 1. |
| `python3 scripts/check-archive.py` | Der [zweite Leser](../scripts/check-archive.py) bestätigt die elf Quelldateien, das Verzeichnis, den externen Vergleichswert und den separat rekonstruierten Bericht als zwölften Eintrag. |
| Frühere Profile | Acht weitere Python-Leser für E6 bis E8 sowie `npm run check:exchange` für HEX und S-Record bestanden. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 103 von 103 Browserfällen auf dem Produktionsbuild bestanden, davon [sechs neue](../e2e/pilot-archive.spec.ts). |
| Struktur | Prettier für die geänderten Programmdateien, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Zwei Sitzungen.** Die erste Sitzung wählte `DR-02` und lud Bericht, Archiv und Prüfwert herunter. Ein frischer Browserkontext ohne gespeichertes Projekt wiederholte den Befund offline bei 320 Pixeln. Der rekonstruierte Bericht stimmte bytegenau mit dem ersten überein. Das Archivprotokoll entsprach der CLI-Ausgabe. Ein weiterer Durchlauf prüfte Empfang, Sperre, fremden Beleg und Export bei 16 Breiten zwischen 320 und 1.440 Pixeln auf horizontalen Überlauf.

**Zwölf Rückgaben.** Für eine zusätzliche lokale Gegenprobe wurde jeder Lauf `DR-01` bis `DR-06` einmal mit geschlossenem und einmal mit offenem `OBS-01` exportiert. Bei zwölf passenden Prüfwerten ließen sich alle zwölf Befunde reproduzieren. Nur `DR-01` und `DR-02` mit geschlossener Abweichung bestanden. Bei `DR-06` mit offener Abweichung blieben `RTO`, `RPO` und `DEVIATION` zusammen sichtbar.

**Verwechslung und Austausch.** Jede Rückgabe wurde mit den elf anderen Prüfwerten verglichen. Alle 132 Verwechslungen stoppten mit `RECEIPT`. Danach wurde jeweils der Bericht einer der elf anderen Rückgaben samt seinem Verzeichniseintrag eingesetzt und der Verzeichniswert neu berechnet. Ohne externen Prüfwert stoppten alle 132 Fälle mit `REPORT`. Für jede der zehn festen Quellen wurde zusätzlich im Vertragstest eine Byteänderung mit neu berechnetem Verzeichnis erkannt.

Die Prüfung gilt für `orion-archive/1` mit synthetischen Belegen. Ein zweiter Browserkontext verwendet dieselbe TypeScript-Logik. Der separate Python-Leser deckt das veröffentlichte vollständige Beispiel ab. Die [unabhängige fachliche Prüfung durch den Betreiber](OEM_PILOT.md) steht aus.

## P4.32 · E8 Abnahmebogen für die Pilotübergabe

[Bogen öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=de) · [Prüfplan und Anleitung](PILOT_HANDOFF.md) · [Betreiberpilot](OEM_PILOT.md)

| Prüfung | Lokaler Befund am 28.12.2026 |
| --- | --- |
| `npm run check:contract -- --maxWorkers=2` | 359 von 359 Fällen in zehn Dateien bestanden, darunter [41 neue Tests](../tests/pilot-handoff.test.ts). |
| `npm test -- --maxWorkers=1` | 587 von 587 Fällen in 38 Dateien bestanden. |
| `npm run --silent check:handoff -- …` | [Vollständiges Beispiel](../examples/e8/pilot-handoff.json) mit 6/6 und Exitcode 0. [Leere Vorlage](../examples/e8/pilot-handoff-template.json) mit 0/6 und Exitcode 2. Fehlendes Argument liefert Exitcode 1. |
| `python3 scripts/check-handoff.py` | Der [zweite Leser](../scripts/check-handoff.py) bestätigt die beiden Formulare, sechs Pflichtpunkte, zwölf Belegverweise, sechs Sicherungsläufe und die Zuordnung von `FIX-01` zu `OBS-01`. |
| Frühere Profile | E4 mit HEX und S-Record sowie alle bisherigen Python-Prüfer für E6 und E7 bestanden. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 97 von 97 Browserfällen auf dem Produktionsbuild bestanden, davon [sechs neue](../e2e/pilot-handoff.spec.ts). |
| Struktur | Prettier für die geänderten Programmdateien, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Einzelfehler.** Je Pflichtpunkt wurden zehn Fehler einzeln eingesetzt. In allen 60 Fällen scheiterte genau der geänderte Punkt. Ein zusätzlicher lokaler Durchlauf ersetzte jeden der 72 Einzelwerte des vollständigen Beispiels einmal und entfernte ihn einmal. Alle 144 veränderten Eingaben wurden abgewiesen. Das unveränderte Beispiel bestand weiterhin.

**Wiederanlauf und Abschluss.** `DR-02` erreichte 1.800 und 300 Sekunden genau. `DR-03` und `DR-04` überschritten je ein Ziel um eine Sekunde. Bei `DR-05` stimmte der wiederhergestellte Änderungsnachweis trotz passender Zeiten nicht. Der Befund benennt `restoredTraceSha256`. Bei `DR-06` blieben beide Überschreitungen auch bei erhöhten Zielwerten im Bogen sichtbar. Ein ungeklärter Vorgang sperrte die Übergabe bei 6/6. Ein Regressionstest sichert ab, dass eine Änderung der Sollwerte im zurückgegebenen Bericht die nächste Auswertung nicht beeinflusst.

**Browser.** Beim ersten gezielten Lauf erfasste eine Abfrage sechs gleichlautende Felder. Ein neu geöffneter Tab hatte zudem die Standardbreite des Browsers. Nach Eingrenzung auf den Abschnitt zum Pilotende und expliziter Einstellung der Breite im neuen Tab bestanden die sechs Browserfälle. Die neun exportierten Berichte entsprachen nach dem JSON-Einlesen den CLI-Ergebnissen. Der aufgebaute Entwurf entsprach byteweise dem vollständigen Beispiel. Sprachwechsel, Wechsel des Sicherungslaufs, ungültige Dateien, Offline-Aufruf und ungespeicherte Eingaben wurden geprüft. Bei 16 Fensterbreiten von 320 bis 1.440 Pixeln gab es in der Übersicht, dem geöffneten Fehlerszenario in beiden Sprachen und dem Entwurf keinen horizontalen Überlauf.

**Aussagegrenze.** Die Zielzeiten sind Teil eines synthetischen Profils. Ein reales System wurde weder installiert noch rückgesichert. Die unabhängige Abnahme, eine Lizenz und die Betriebsfreigabe bleiben offen.

## P4.31 · E7 Qualifizierungsvorlagen für den Pilotfall

[Vorlagen öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&kit=1&lang=de) · [Prüfplan und Anleitung](QUALIFICATION_KIT.md) · [Grenzen des Betreiberpiloten](OEM_PILOT.md)

| Prüfung | Lokaler Befund am 28.12.2026 |
| --- | --- |
| `npm run check:contract` | 318 von 318 Fällen in neun Dateien bestanden, darunter [42 neue Tests](../tests/qualification-kit.test.ts). |
| `npm test` | 546 von 546 Fällen in 37 Dateien im getrennten Gesamtlauf mit `npm test -- --maxWorkers=1` bestanden. |
| `npm run --silent check:kit -- …` | [Beispiel](../examples/e7/qualification-kit.json) vollständig mit 7/7 und Exitcode 0. [Leere Vorlage](../examples/e7/qualification-template.json) mit Exitcode 2, fehlendes Dateiargument mit Exitcode 1. |
| `python3 scripts/check-kit.py` | Der [zweite Leser](../scripts/check-kit.py) rekonstruiert für sieben Prüfpaare alle 14 Beobachtungen und bestätigt die Prüfsummen von Eingaben und Ergebnissen ohne den TypeScript-Prüfer. |
| Frühere Profile | E4 mit HEX und S-Record sowie die Python-Prüfer für E6, ALM, Austausch, Nachweisindex, Änderungsauftrag und Pilotübung bestanden. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 91 von 91 Browserfällen auf dem Produktionsbuild bestanden, davon [sechs neue](../e2e/qualification-kit.spec.ts). |
| Struktur | Prettier für die geänderten Programmdateien, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Gegenproben.** Für jede der sieben Anforderungen wurde einzeln die Analyse entfernt, der Beleg entfernt, ein fremder Beleg zugeordnet, die Gegenprobe als bestanden eingetragen oder die Prüfsumme des Kontrollberichts ersetzt. Alle 35 Veränderungen stoppten das Paket. Genau die betroffene Zeile fiel aus, sechs blieben prüfbar. Bei `REQ-07` scheitert auch der richtige Code `REVOKED` mit dem falschen Bericht `BENCH-01` anstelle von `BENCH-02`.

**Änderung und Übernahme.** Alle sieben Paare können stimmen, obwohl die Bewertung der Änderung fehlt. Bei der Übernahme einer früheren Bewertung sperren auch eine nachträglich selbst berechnete Basis und der unverändert kopierte Begründungstext für die Wiederholungsprüfung. Der Prüfer erkennt erforderliche Einträge und feste Zuordnungen. Die fachliche Beurteilung der Texte bleibt offen. `independentReview`, `tcl` und `approval` bleiben leer.

**Browser.** Die Berichte aller sechs Beispieldatensätze entsprachen nach dem JSON-Einlesen den CLI-Ergebnissen. Leere und ausgefüllte Vorlage ließen sich bytegleich exportieren. Getrennte DE- und EN-Eingaben blieben beim Sprachwechsel und beim Ergänzen von Beispieltexten erhalten. Die Prüfungen deckten Wiederöffnung, fehlerhafte und zu große Dateien, Offline-Einstieg und den unveränderten Werkstattentwurf ab. Bei 16 Fensterbreiten von 320 bis 1.440 Pixeln gab es nach Korrektur des Umbruchs bei der Datensatzauswahl keinen horizontalen Überlauf.

**Lokale Testläufe.** Beim ersten parallelen Gesamtlauf überschritten sechs Tests in `check-project`, `change-trace` und `qualification-kit` die fünf Sekunden. Beim Lauf mit einem Testprozess neben Chromium betraf dies noch zwei CLI-Tests in `check-project`. Der anschließende Lauf mit einem Testprozess ohne parallelen Browserlauf bestand vollständig. Die Zeitlimits und die geprüften Bedingungen blieben unverändert.

## P4.30 · E7 Sechs Prüffallpaare für den Pilotversuch

[Übung öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&pilot=1&lang=de) · [Ablauf und Auswertung](PILOT_CASES.md) · [Betreiberpilot](OEM_PILOT.md)

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 276 von 276 Fällen in acht Dateien bestanden, darunter [33 neue Tests](../tests/pilot-cases.test.ts). |
| `npm test` | 504 von 504 Fällen in 36 Dateien bestanden. |
| `npm run check:pilot` | Beide Musterabgaben ergeben 24 richtige Befunde. Doppeltes Team liefert Exitcode 2, fehlende Datei als Argument Exitcode 1. |
| `python3 scripts/check-pilot.py` | [Zweiter Leser](../scripts/check-pilot.py) bestätigt sechs Kontrollen, sechs einzeln veränderte Gegenfälle, Sollbefunde, Reihenfolgen, Prüfsummen und beide Beispielabgaben. |
| Frühere Profile | E4 mit HEX und S-Record sowie die Python-Prüfer für E6, ALM, Austausch, Nachweisindex und Änderungsauftrag bestanden. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 85 von 85 Browserfällen auf dem Produktionsbuild bestanden, davon [vier neue](../e2e/pilot-cases.spec.ts). |
| Struktur | Prettier für die geänderten Programmdateien, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Gegenproben.** An jeder der 24 Positionen wurden nacheinander Abbruch, falscher Stand, falsche Fahrzeugmenge, falscher Grund und umgekehrte Entscheidung eingesetzt. In allen 120 Versuchen wurde genau die veränderte Zeile erkannt. Alle 24 Zeilen blieben erhalten. Der Zeitvergleich entfiel. Bei 24 einzeln ausgelassenen Einträgen erschien keine Einzelbewertung.

**Zwei Teams.** Der Browserlauf mit einem Abbruch und einer falschen Bestätigung ergab 22 richtige Befunde. Die gespeicherte Auswertung entsprach nach dem JSON-Einlesen vollständig dem CLI-Ergebnis. Eine einzelne Abgabe oder zwei Dateien desselben Teams gaben keine Lösung frei. Die separate Musterrechnung mit 100 und 70 Sekunden Median sowie 24 und 12 manuellen Übertragungen prüft nur die Entscheidungsgrenze. Die Zeiten sind vorgegeben. Ein realer Zeitvorteil wurde nicht gemessen.

**Browser.** Beim ersten Start der neuen Testdatei fehlte das JSON-Importattribut für Node. Nach der Korrektur liefen alle vier Szenarien einschließlich erstem Offline-Aufruf über den Referenzfall, Neuladen, Sprachwechsel, ungültigem Zwischenstand und unverändertem Werkstattentwurf. Die Ansichten für Einstieg, Fallbearbeitung und Bericht zeigten bei 14 Fensterbreiten zwischen 320 und 1.440 Pixeln keinen horizontalen Überlauf. Schlüsseldatei und Musterabgaben waren im statischen Paket nicht enthalten. Die öffentliche Übung bietet keine vertrauliche Prüfungsumgebung.

## P4.29 · E7 Ein Auftrag, zwei Fahrzeugstände

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 243 von 243 Fällen in sieben Dateien bestanden. Die [37 neuen Tests](../tests/change-trace.test.ts) umfassen auch 199 einzelne Änderungen an skalaren Feldern. Jede verhinderte eine Bestätigung des Archivs. |
| `npm test` | 471 von 471 Fällen in 35 Dateien bestanden. |
| `npm run check:trace` | Die Freigabesicht liefert Exitcode 0. Der spätere Widerruf von BENCH-02 liefert Exitcode 2 mit genau B und C in `recheck`. Die Historie und der vollständige Pfad für A bleiben gleich. Ungültige Eingaben liefern Exitcode 1. |
| `python3 scripts/check-trace.py` | Der zweite Leser bestätigte beide CDFX-Dokumente, die Änderung von zwei der sieben Zellen, die Archivbindung, die zwei Berichte und die drei Fahrzeugzuordnungen. |
| Frühere Profile | E4 mit HEX und S-Record sowie die Python-Leser für E6, ALM, den Kalibrierdaten-Rundlauf und den Nachweisindex bestanden. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 81 von 81 Browserfällen auf dem Produktionsbuild in einem Durchlauf bestanden. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, Markdown-Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Auftragsgrenze.** Die Rohwerte 1500 und 2200 entsprachen 750 und 1.100 rpm. Die benachbarten Rohwerte 1499 und 2201 stoppten mit `RANGE`. Die laut A2L zulässige Änderung von EgrLimit auf 36 % stoppte mit `SCOPE`. Dasselbe galt für die zusätzliche Änderung von StartSpeed bei 20 °C und 10 V. Der Rückimport erkannte sowohl vertauschte Achsen als auch Mode 11 statt 10 bei identischer Anzeige „Cold“.

**Zeitbezug.** Die [Eingabe](../examples/e7/cold/trace.json) behielt den SHA-256-Wert `84fe62fcef578d26bdcdf46f84e8acba896cb82a92552bbeada836b790e2a9be`. Der archivierte Entscheidungsbeleg blieb beim Wechsel der Sicht und nach erneutem Einlesen identisch. Jede einzelne Abweichung im Tripel aus Bericht, Prüfsumme und ECM-Revision lieferte bei der Rückwärtssuche keine Treffer.

**Browser und CLI.** Im ersten gezielten Lauf erfasste ein Test sowohl die Fahrzeugkarte C als auch den Prüffall „Fahrzeug C fehlt“. Die Eingrenzung auf die Fahrzeugübersicht beseitigte die Mehrdeutigkeit. Alle [fünf Browserfälle](../e2e/change-trace.spec.ts) bestanden danach einschließlich erstem Offline-Aufruf bei 320 Pixeln, Sprachwechsel mit erhaltener Auswahl und unverändertem Werkstattentwurf. Die vier Originaldownloads stimmten byteweise mit den Vorlagen überein. Für beide Zeitpunkte und die elf Gegenproben stimmten alle 13 Berichte mit der CLI und den separat berechneten Dateihashes überein. Bei 13 Fensterbreiten von 320 bis 1.440 Pixeln trat in beiden Sprachen kein horizontaler Überlauf auf.

**Offen.** Der [Referenzfall](CHANGE_TRACE.md) ist eine lokale synthetische Prüfung. Die beiden CDFX-Dateien wurden mit dem lokalen Schreiber erstellt. Reale Quellversionen, eine unabhängige Rückerfassung im Zielwerkzeug und die Auswertung durch zwei Teams im [Pilotversuch](OEM_PILOT.md) stehen aus.

## P4.28 · E7 Nachweisindex für Tool-Qualifizierung und SUMS

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 206 von 206 Vertragsfällen bestanden, darunter 25 neue [Tests des Nachweisindex](../tests/qualification-evidence.test.ts). |
| `npm test` | 434 von 434 Fällen in 34 Dateien im vollständigen Wiederholungslauf mit `--maxWorkers=1` bestanden. Im ersten Lauf überschritt ein bestehender CLI-Test in `check-project.test.ts` bei drei Programmstarts das Zeitlimit von fünf Sekunden. Er bestand einzeln und im Wiederholungslauf bei unverändertem Limit. |
| `npm run check:qualification` | Bei Erfassung 5/5 mit Exitcode 0. Nach simuliertem Widerruf 3/5 mit Exitcode 2 und `REVOKED` an `SUMS-03`. Ungültige Eingaben liefern Exitcode 1. |
| `python3 scripts/check-qualification.py` | Der zweite Leser bestätigte das JSON-Schema, fünf Originaldateien und ihre SHA-256-Werte, zwei xCUs im Fahrzeugmanifest, die historische E6-Entscheidung und die Verweise beider ALM-Aufträge. |
| Frühere Profile | `npm run check:exchange` und die Python-Leser für E6, ALM und den Kalibrierdaten-Rundlauf bestanden. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. |
| `npm run e2e` | 76 von 76 Browserfällen auf dem Produktionsbuild in einem Durchlauf bestanden. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, Markdown-Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Widerruf.** Der [Referenzindex](../examples/e7/orion-evidence.json) behielt an beiden Prüfzeitpunkten den SHA-256-Wert `ba77e60f766e8966518657da96794c5475785877462e0f8c339edf3d87d481d5`. Der Widerruf von `proof-042` sperrte die Entscheidung und betraf beide Aufträge in `SUMS-04`. Der Werkzeugtest, der beobachtete Iststand und das Manifest blieben zugeordnet.

**Browser und CLI.** Für alle zehn Prüffälle wurden die Indexdateien und die Berichte für beide Zeitpunkte heruntergeladen. Alle 20 Berichte stimmten inhaltlich mit der CLI überein. Die separat berechneten SHA-256-Werte der Downloads und die Exitcodes passten. Die [vier neuen Browserfälle](../e2e/qualification-evidence.spec.ts) prüfen außerdem die Offline-Verfügbarkeit, den DE/EN-Wechsel mit erhaltener Auswahl und den unveränderten Werkstattentwurf. Bei elf Fensterbreiten von 320 bis 1.440 Pixeln trat im Fall der geänderten Software kein horizontaler Überlauf auf.

**Vollständigkeit.** Alle 31 unvollständigen Teilmengen der fünf Pflichtverweise scheiterten. Bei einer zusätzlichen Einzeländerung jedes der 67 skalaren Werte im Index wurde jede Abweichung erkannt. Der gültige Werkzeugbeleg für `ECU_02` konnte kein Fahrzeugmanifest für `GT_EU` ersetzen. Die geänderte Software bei unveränderter RXSWIN löste außerdem die Integrationsregel `GT-02` aus.

**Offen.** Der [Prüfplan](QUALIFICATION_EVIDENCE.md) gilt für synthetische Dateien. Die beiden Zeitpunkte bilden einen vorgegebenen Widerruf ab. Eine unabhängige Prüfung im Zielwerkzeug, eine Bewertung der Werkzeugeignung und die Abnahme des Herstellerprozesses stehen aus.

## P4.27 · E7 Rundlauf für Kalibrierdaten

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 181 von 181 Fällen bestanden. 108 E6-Fälle, 42 ALM-Fälle und 31 [Rundlauftests](../tests/exchange-roundtrip.test.ts). |
| `npm test` | 409 von 409 Fällen in 33 Dateien bestanden. |
| `npm run check:roundtrip` | Die [CDFX-Übergabe](../examples/e7/bench.cdfx) und die [separat erfasste Rückmeldung](../examples/e7/bench-return.json) stimmen in allen elf Zellen überein. Beide SHA-256-Werte stehen im [Prüfprofil](EXCHANGE_ROUNDTRIP.md). |
| `python3 scripts/check-roundtrip.py` | Der zweite Leser bestätigte das JSON-Schema, den Bezug zur A2L, die Zuordnung und die physikalischen Werte. Die Rekonstruktion aus dem Rückimport ergab alle 20 Kalibrierbytes an ihren ursprünglichen Adressen. |
| E4, E6 und ALM | `npm run check:exchange` bestätigte HEX und S-Record einschließlich der Patch-Kopien. Die Python-Leser für E6 und ALM bestätigten 18 Antworten, 17 Antwortprüfsummen und sieben ALM-Zustellungen mit vier Statuswechseln. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. Das OpenAPI-Dokument blieb bytegleich. |
| `npm run e2e` | 72 von 72 Browserfällen bestanden. Der lokale Lauf nach der Korrektur der xCU-Kennung wurde nach 65 bestandenen Fällen unterbrochen. Die sieben ausstehenden Fälle liefen anschließend auf demselben Build erfolgreich. Beide Protokolle zusammen decken die vollständige Playwright-Testliste in 20 Dateien ab. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, Markdown-Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Abgleich mit der Werkstatt.** Der erste Entwurf der Übergabe verwendete den A2L-Modulnamen `ECU` auch als xCU-Kennung. Ein zusätzlicher Browserexport mit den Werkstattvorgaben ergab `ECU_02`. Das Beispiel und die Zuordnung verwenden jetzt die tatsächlich exportierte xCU. Der [E4-Browserfall](../e2e/exchange.spec.ts) fordert zusätzlich Bytegleichheit des 2.045 Byte langen Downloads mit der E7-Übergabe. Die A2L und das Verhalten der Werkstatt blieben unverändert.

**Einzeländerungen.** Der Vergleich erkannte Änderungen an jedem der 251 skalaren Einträge in den elf Zellen, darunter alle Bestandteile der beiden Achsen, ungenutzte Tabelleneinträge und explizite Nullwerte. Auch das Entfernen und Verdoppeln jeder Zelle wurde erkannt. Eine gemeinsame Änderung der CDFX und des Rückverweises scheiterte am festgelegten Übergabehash. Eine andere Reihenfolge vollständiger Zeilen war mit neuer Dateiprüfsumme zulässig.

**Offline-Gegenprobe.** Die Werkstatt installierte das Offline-Paket vor dem ersten Aufruf des Rundlaufs. Der Entwurf im Werkstatt-Tab blieb erhalten. Übergabe, Zuordnung und Referenzrückmeldung stimmten byteweise mit den Vorlagen überein. Alle elf JSON-Downloads bestanden die Strukturprüfung. Die CLI erkannte die zehn fachlichen Abweichungen mit den erwarteten Fehlercodes und Zählerständen. Beide SHA-256-Werte je Paar stimmten mit der unabhängigen Berechnung überein.

**Offen.** Das Ergebnis gilt für den synthetischen E4-Korpus und `bench-ecu/1`. Die Beobachtung stammt aus keinem Herstellerwerkzeug. Gegenimporte in konkreten INCA- und CANape-Versionen sowie die unabhängige Abnahme im Betreiberumfeld bleiben erforderlich.

## P4.26 · E7 Ereignisvertrag für ALM-Brücken

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 150 von 150 Fällen bestanden. 108 E6-Fälle und 42 [E7-Fälle](../tests/alm-events.test.ts), darunter alle 60 Anordnungen mit je einer zusätzlichen Wiederholung. |
| `npm test` | 378 von 378 Fällen in 32 Dateien bestanden. Nach dem ersten Lauf mit 376 Fällen kamen zwei Gegenproben zur Zahlendarstellung hinzu. |
| `npm run check:alm` | [Referenzlauf](../examples/e7/orion-events.json) mit sieben bestätigten Zustellungen, vier Statuswechseln und drei Wiederholungen. Bei der späten Wiederholung bestätigt der Prüfer Version 41 und behält Version 42 bei. 128 Zustellungen einschließlich 124 Wiederholungen bestanden, 129 wurden abgelehnt. |
| Zweite Leser | `python3 scripts/check-alm.py` bestätigte das JSON-Schema 2020-12, alle Rückverweise auf den historischen E6-Export und vier Übergänge. `python3 scripts/check-openapi.py` bestätigte 18 Antworten und 17 Antwortprüfsummen an vier Zeitpunkten. Der E6-Wiederanlauf ergab weiterhin 4/4. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. Der neue JavaScript-Teil umfasst 14,79 kB vor Gzip. Die OpenAPI-Datei bleibt bytegleich. |
| `npm run e2e` | 69 von 69 Browserfällen bestanden im ersten vollständigen Lauf. Die drei [E7-Tests](../e2e/alm-events.spec.ts) prüfen Downloads und Gegenproben, Tastaturbedienung und Sprachwechsel offline bei 320 Pixeln sowie den Erhalt eines ungespeicherten Entwurfs im separaten Werkstatttab. Der nach der Korrektur des Dateilesers erneut erzeugte statische Build war bytegleich. |
| `npm run check:exchange` | HEX und S-Record stimmten an je 20 Kalibrierbytes und sechs Original- und Patch-Bytes mit den Referenzen überein. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Reihenfolge.** In einer zusätzlichen Gegenprobe wurden alle 420 unterschiedlichen Anordnungen der sieben Referenzmeldungen geprüft. Eine Folge ist zulässig, wenn Jira 41 erstmals vor Jira 42 und Codebeamer 8 erstmals vor Codebeamer 9 ankommt. 105 Folgen erfüllten beides und ergaben je vier Änderungen und drei Wiederholungen. Die übrigen 315 stoppten jeweils mit `GAP` an der ersten vorgezogenen höheren Version.

**Mehrdeutige Zahlen.** Beim Einlesen wurde `41.000000000000000000001` zunächst als 41 akzeptiert. Der gemeinsame Dateileser prüft jetzt den ursprünglichen Zahlentext. Bruchteile, die durch Rundung wie exakte Versionsnummern oder HTTP-Codes wirken, stoppen mit `INPUT` und Feld `precision`. Exakt gleichwertige Schreibweisen wie `4.1e1` bleiben gültig.

**Offline-Gegenprobe.** Nach der Installation der Werkstatt wurde die [E7-Ansicht](ALM_EVENTS.md) erstmals offline geöffnet. Das gespeicherte Schema stimmte inhaltlich, der Referenzlauf byteweise mit der Vorlage überein. Alle neun Downloads bestanden die unabhängige Schemaprüfung. Bei allen acht fachlich falschen Folgen meldete die CLI dieselbe Fehlerposition und denselben Code wie die Ansicht. Neun Breiten von 320 bis 1120 Pixeln ergaben keinen horizontalen Seitenüberlauf.

**Offen.** Das Profil prüft synthetische Zustellungen in einem Lauf. Authentizität, dauerhafte Buchung über einen Neustart, Webhooks und die Abnahme in konkreten Jira- und Codebeamer-Versionen erfordern den privaten Betreiberbetrieb. Kein ALM-Status erteilt eine Fahrzeugfreigabe.

## P4.25 · E6 Wiederanlauf und Rücksicherung

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 107 von 107 Fällen bestanden. Je 36 für Einzelantworten und Antwortfolgen sowie 35 für den [Wiederanlauf](../tests/enterprise-recovery.test.ts). |
| `npm test` | 335 von 335 Fällen in 31 Dateien bestanden. Nach dem ersten Lauf mit 334 Fällen kam die systematische Gegenprobe über alle Felder und Listenelemente hinzu. |
| `npm run check:recovery` | [Antwortfolge](../examples/e6/orion-responses.json) und [Zustandsauszüge](../examples/e6/orion-recovery.json) ergaben 18 bestätigte Antworten und vier bestätigte Zustände. |
| `python3 scripts/check-openapi.py` | Der zweite Leser prüfte die Nachrichtenschemas und bestätigte unabhängig die 17 gespeicherten Prüfsummen, ihre Häufigkeiten, die Versionszähler und die Verbrauchseinträge an allen vier Zeitpunkten. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. Die neue Ansicht umfasst 16,02 kB vor Gzip. Die veröffentlichte OpenAPI-Datei bleibt bytegleich. |
| `npm run e2e` | 66 von 66 Fällen im vollständigen lokalen Lauf bestanden. Im gezielten Vorlauf traf der Test zur aktuellen Version auch die historische Konfliktzeile. Nach Umstellung auf die genaue Zeilenüberschrift bestanden alle sechs E6-Browserfälle. |
| `npm run check:exchange` | Referenzleser und GNU objcopy bestätigten für HEX und S-Record je 20 Kalibrierbytes sowie je sechs Original- und Patch-Bytes. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Einzeländerungen.** Bei gleichbleibenden 18 Antworten änderte der Test 107 Einzelwerte und entfernte oder verdoppelte je 29 Listeneinträge. Alle 165 Varianten stoppten am betroffenen Zeitpunkt. Auch wenn in allen Auszügen dieselbe Freigabe fehlt, zeigt der Vergleich mit den bestätigten Erstvorgängen den Fehler bereits vor dem Ausfall.

**Offline-Gegenprobe.** Nach einer frischen Installation der Werkstatt wurde die [Prüfansicht](ENTERPRISE_RECOVERY.md) erstmals offline geöffnet. Die heruntergeladene Antwortdatei und der Referenzauszug stimmten byteweise mit den Beispielen überein. Die CLI erkannte alle sechs Fehlerfälle aus den Downloads, darunter die doppelte Entscheidung nach der Wiederholung und den zurückgesetzten Versionszähler bei Lyra. Die Ansicht blieb bei sieben geprüften Breiten zwischen 320 und 1440 Pixeln ohne horizontalen Seitenüberlauf.

**Offen.** Die öffentlichen Tests behandeln einen synthetischen Ausfall nach Schritt 9. Ein unabhängiger Abgleich mit dem tatsächlichen Betreiberjournal, ein realer Rücksicherungsversuch und die Prüfung der Originalsignaturen bleiben für die E6-Betriebsabnahme erforderlich.

## P4.24 · E6 Abgleich von Antwortfolgen

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 72 von 72 Fällen bestanden. Je 36 für [Einzelnachrichten](../tests/enterprise-contract.test.ts) und [Antwortfolgen](../tests/enterprise-conformance.test.ts). |
| `npm test` | 300 von 300 Fällen in 30 Dateien bestanden. Nach dem ersten Lauf mit 299 Fällen kam die systematische Gegenprobe über alle Positionspaare hinzu. |
| `python3 scripts/check-openapi.py` | FastAPI und jsonschema lasen fünf Pfade, 20 Schemas und zwölf Beispiele. Für alle 18 Antworten des [Referenzlaufs](../examples/e6/orion-responses.json) passten Operation, HTTP-Status und Schema. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. Das Hauptskript umfasst nach Aufteilung 436,50 kB, die zusätzliche Ansicht 33,64 kB vor Gzip. Ausgelieferte OpenAPI-Datei bytegleich. |
| `npm run e2e` | 64 von 64 Fällen im ersten vollständigen Lauf bestanden. Die [beiden neuen Fälle](../e2e/enterprise-conformance.spec.ts) prüfen sieben Downloads, die Auswertung von zwei Downloads durch die CLI, DE und EN, Offline-Aufruf, Tastatursteuerung und die Rückkehr zum Vertrag auf 320 Pixeln. |
| `npm run check:exchange` | HEX und S-Record stimmten mit Referenzleser und GNU objcopy an je 20 Kalibrierbytes sowie je sechs Original- und Patch-Bytes überein. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Positionsvergleich.** Für jede der 18 Positionen ersetzte der Test Status und Körper durch jeweils eine der 17 anderen Antworten. Die Schrittkennung blieb erhalten. 14 Ersetzungen waren inhaltlich identisch. Bei allen 292 abweichenden Kombinationen stoppte die Prüfung an der ersetzten Position.

**Zusätzliche lokale Gegenprobe.** Nach einer frischen Installation der Werkstatt wurde die [Prüfansicht](ENTERPRISE_CONFORMANCE.md) erstmals offline geöffnet. Die sieben heruntergeladenen Protokolle enthalten zusammen 126 Antworten. Der zweite Leser bestätigte alle 126 Nachrichtenschemas. Die CLI akzeptierte den Referenzlauf mit Exitcode 0. Für die sechs veränderten Folgen meldete sie mit Exitcode 2 die erwarteten Positionen 2, 5, 9, 13, 16 und 17. Bei Breiten von 320 bis 1440 Pixeln blieb die geprüfte Ansicht ohne horizontalen Seitenüberlauf.

**Offen.** Der Vergleich prüft synthetische Nachrichten für `orion-sites/1`. Die Herkunft der Antworten, authentifizierte Personen, Signaturen, tatsächliche Buchungen bei Ausfall und die Rücksicherung im Betreiberumfeld bleiben unabhängig zu belegen.

## P4.23 · E6 Öffentlicher API-Vertrag

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm run check:contract` | 36 von 36 [Vertragsfällen](../tests/enterprise-contract.test.ts) bestanden. Die Tests erzeugen den E3-Fahrzeugstand neu und gleichen Ereignis, Sollmodell, Projekt, Manifest und Regelentscheidungen mit den veröffentlichten Beispielen ab. |
| `npm test` | 264 von 264 Fällen in 29 Dateien bestanden, einschließlich der 36 Vertragsfälle. |
| `python3 scripts/check-openapi.py` | FastAPI 0.141.1 und jsonschema 4.26.0 lasen fünf Pfade, 20 Schemas und zwölf Beispiele. Die unabhängige Prüfung lief lokal. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. Die gesondert geladene Vertragsansicht umfasst 30,19 kB vor Gzip. |
| `npm run e2e` | 62 von 62 Fällen im vollständigen ersten lokalen Lauf bestanden. Zusätzlich gelang nach einer frischen Werkstattinstallation der direkte Offline-Aufruf von Vertragsansicht und JSON-Adresse mit Bytevergleich. |
| `npm run check:exchange` | HEX und S-Record stimmten pro Format an 20 Kalibrierbytes sowie je sechs Original- und Patch-Bytes mit dem Referenzleser und GNU objcopy überein. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL, Fremdschlüssel und `git diff --check` bestanden. |

**Zwei Standorte.** In den Sollfolgen für Graz und Ingolstadt steigt der Versionszähler von 7 auf 8. Bei identischer Wiederholung bleibt er unverändert. Eine andere Build-ID unter derselben Import-ID liefert `ID_REUSE`. Der konkurrierende Offline-Stand liefert `VERSION_CONFLICT`. Die Gegenprobe kehrt die Reihenfolge der beiden Standorte um. Die Prüfungen unterscheiden außerdem zwei Mandanten und zwei Projekte mit gleichlautenden Vorgangskennungen.

**Statische Ausgabe.** Der [Browserlauf](../e2e/enterprise-contract.spec.ts) vergleicht Anfragen und Antworten aller acht Schritte, wechselt DE und EN und prüft das Layout bei 320 Pixel Breite. Die Ansicht benötigt keinen Projekt-Worker. Ein unveröffentlichter Kommentar bleibt im Werkstatttab erhalten. Der Offline-Download entspricht der [Datei im Repository](../contracts/e6/openapi.json) mit SHA-256 `7e8f25f2458080a95f3d769c33b7ca69187281a273bdd5b2e9b9fa9864b1350c`.

**Grenze.** Geprüft sind die [öffentliche Schnittstelle](ENTERPRISE_CONTRACT.md), die Beispielwerte und das erwartete Entscheidungsverhalten. Die Fälle zu Berechtigungen und Signaturen verwenden synthetische Eingaben. Ein privater Dienst, reale Identitäten, WebAuthn- oder HSM-Belege, Netzunterbrechungen zwischen Standorten und eine Rücksicherung im Betreiberumfeld waren nicht Gegenstand dieses Laufs.

## P4.22 · E5 Lokale Variantenserien und Prüfstandsberichte

| Prüfung | Lokaler Befund am 27.12.2026 |
| --- | --- |
| `npm test` | 228 von 228 Fällen in 28 Dateien bestanden. Hinzu kamen sieben [Serienfälle](../tests/variant-series.test.ts) und elf [Berichtsfälle](../tests/bench-evidence.test.ts). |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX 1.5 mit 135 Komponenten einschließlich SQLite 3.54.1 bestanden. Hauptskript im Abschlussbuild 483,40 kB vor Gzip. |
| `npm run e2e` | 60 von 60 Fällen im vollständigen lokalen Lauf bestanden, darunter zwei [E5-Browserabläufe](../e2e/series.spec.ts). Nach der Korrektur der Regelauswahl wurden beide E5-Abläufe mit der erweiterten Prüfung erneut erfolgreich ausgeführt. |
| `npm run check:exchange` | Referenzleser und GNU objcopy bestätigten für HEX und S-Record jeweils 20 Kalibrierbytes sowie je sechs Bytes von Original und Patch-Kopie an den erwarteten Adressen. |
| Struktur | Prettier, acht Invarianten in vier Dokumenten, lokale Verweise, SQLite-DDL mit Fremdschlüsselprüfung und `git diff --check` bestanden. |

**Serie.** 200 Zielvarianten und eine Referenz, elf Vorschauseiten und eine gemeinsame Speicherung. Alle 200 Ausgangsrevisionen und Werte wurden nach JSON- und SQLite-Rückspiel geprüft. Eine falsche Einheit, eine zu enge A2L-Grenze oder ein fehlendes Gruppenrecht nur am letzten Ziel stoppten jeweils die gesamte Übernahme. Auch ein veralteter Stand, eine abgelaufene Regel und eine unvollständige Vorschau führten zu keiner Teilbuchung. Die [synthetische Beispielserie](VARIANT_SERIES.md) zeigte acht verschiedene Ausgangsrevisionen, einen erkannten Pflichtverstoß, einen statistisch übersehenen Fall und einen Fehlalarm.

**Browser.** Der Offline-Neustart nach der Sammelbuchung zeigte 200 unveränderte Ziele. Die englische Ansicht blieb bei 390 Pixel Breite ohne seitlichen Seitenüberlauf. Im ersten Build sprang die Auswahl nach dem Anlegen der zweiten Regel oder dem Rollenwechsel von `Cold` zu `Warm` zurück. Im korrigierten Build bleibt `Cold` ausgewählt, während die Vorschau für die neue Rolle neu berechnet wird.

**Prüfstand.** Falsche Sollprüfsumme, andere Revision, doppelte Felder, Widerruf, Ablauf und Wechsel der Vorgabe wurden getrennt geprüft. Nach Widerruf blieb das ursprüngliche Fahrzeugmanifest reproduzierbar. Neue Bündelungen und die aktuelle Projektprüfung blieben gesperrt. Die Belege und Rollen sind synthetisch. Der Versuch mit einem Parameter pro Ziel belegt weder die Lastgrenze mit großen Kennfeldern noch die Authentizität realer Messberichte.

## P4.21 · E4 Datenaustausch und Patch-Kopien

| Prüfung | Lokaler Befund am 26. und 27.12.2026 |
| --- | --- |
| `npm test` | 210 von 210 Fällen in 26 Dateien bestanden. Unter den 54 neuen Fällen sind [A2L und Tabellen](../tests/exchange-profile.test.ts), [CDFX](../tests/exchange-cdf.test.ts) und [Patch-Kopien](../tests/exchange-patch.test.ts). |
| `npm run build` | Strikte Typprüfung, Vite, Offline-Paket und CycloneDX mit 135 Komponenten einschließlich SQLite bestanden. Hauptskript im Abschlussbuild lokal 497,79 kB vor Gzip. |
| `npm run e2e` | 58 von 58 Fällen im vollständigen lokalen Lauf bestanden. Nach der letzten Korrektur der Rohwerteingabe und der Anordnung der Exportoptionen bestanden beide [Austauschabläufe](../e2e/exchange.spec.ts) auf dem erneut gebauten Stand. Der vollständige Lauf auf dem veröffentlichten Commit ist über GitHub Actions nachvollziehbar. |
| `npm run check:exchange` | GNU objcopy 2.44 und der [getrennte Python-Leser](../scripts/read-exchange.py) unter Python 3.12.16 bestätigten pro Format alle 20 Kalibrierbytes sowie je sechs Bytes von Original und Kopie an ihren Solladressen. Die XML-Gegenprobe prüfte zusätzlich physikalische Werte, Achsen und Textzuordnungen. |

**Ergebnis am [Prüfkorpus](EXCHANGE_PROFILE.md).** Das Kennfeld kreuzt die 64-KiB-Grenze. Die Zelle `Torque[4]` liefert 300 Nm bei 1.500 rpm und 30 °C. Eine Eingabe des mehrdeutigen Texts `Hot` setzt keinen Code. Die direkte Eingabe von 24 zeigt den richtigen Text und erlaubt das begründete Speichern. Nach dem Wiederimport sind die exportierten CDFX-Bytes identisch. Bei der Patch-Kopie ändern sich nur vier ausgewählte Datenbytes und die drei zugehörigen Satzprüfsummen. Eine weitere Anwendung ergibt dieselbe Datei. Die englische Vorschau und der Download wurden offline bei 390 Pixeln Breite geprüft.

**Abnahmegrenze.** Die Gegenprobe gilt für die veröffentlichten synthetischen Testdateien und das eigene Profil SEC-CDFX/1. Eine XSD-Prüfung, die Übernahme durch ein kommerzielles Zielsystem und die unabhängige Bestätigung herstellerspezifischer Integritätsregeln stehen aus. Die Rollen und die Bestätigung der Signaturabdeckung sind lokal.

## P4.20 · E3 Integrationsregeln

| Prüfung | Beobachtung am 26.12.2026 |
| --- | --- |
| `npm test` | 156 von 156 Fällen in 23 Dateien bestanden. Lokaler Lauf auf zwei CPU-Kernen mit unveränderten Testlimits. |
| `npm run build` | Typprüfung, Vite, Offline-Paket und CycloneDX (135 Komponenten einschließlich SQLite) bestanden. Die Fahrzeugansicht wird beim Öffnen geladen. Das Hauptskript umfasst lokal 491,57 kB, der zusätzliche Fahrzeugcode 24,47 kB, jeweils vor Gzip. Der Service Worker enthält JS und CSS der Fahrzeugansicht. |
| `npm run e2e` | Im ersten Lauf bestanden 55 von 56 Fällen. Beim ersten Aufruf überschritt „Vergleich“ das Klicklimit von vier Sekunden. Der unveränderte Test bestand im direkten Nachlauf. Nach Aufteilung des Builds bestanden die sechs betroffenen Fälle (Vergleich, E3, Update und drei Fahrzeugfälle) zusammen im ersten Lauf. Der vollständige Lauf des veröffentlichten Builds ist in GitHub Actions nachvollziehbar. |

Die [23 neuen Fälle](../tests/integration-rules.test.ts) prüfen die Sollstückliste im Kern, im Worker-Pfad und über die CLI. Beispiele sind zwei einzeln zulässige, zusammen verbotene Stände, eine bedingt erforderliche xCU, fehlende und widersprüchliche Belege, falsche Zielmärkte und beide UTC-Grenztage. Auch direkte Befehle ohne Referenzfahrzeug müssen die aktiven Regeln erfüllen. Ein formal neu verkettetes Journal mit unzulässiger Messung scheitert beim Einlesen. Nach Modellwechsel lassen sich historische Manifeste über JSON und SQLite erneut herstellen. Die CLI prüft auch einen unabhängig vorgegebenen Modellhash und unterscheidet die Rückgabewerte 0, 1 und 2.

Im [Browserfall](../e2e/integration-rules.spec.ts) verwirft die Werkstatt ein Modell mit falscher Prüfsumme. Die Prüfstelle aktiviert danach das intakte Beispiel. Der Kalibrierpilot sieht die Sperre `GT-01` auch nach dem Wechsel auf Englisch. Ein fehlerhafter Import nach gültiger Messung sperrt erneut. Nach erfolgreicher Bündelung und Offline-Neustart bei 390 Pixeln Breite bleibt das Manifest bytegleich.

**Geltungsbereich.** Die [Orion-Belege](INTEGRATION_RULES.md) sind synthetisch. Geprüft wurde die Konsistenz der gelieferten Daten. Ein fachlich bestätigtes Modell und unabhängig erhobene Istbelege bleiben Voraussetzung für einen Fachpiloten.

## DE und EN vor E3 · I18N.1

| Prüfung | Beobachtung am 26.12.2026 |
| --- | --- |
| `npm test` | 133 von 133 Fällen in 22 Dateien bestanden. Lokaler Lauf mit zwei CPU-Kernen und unveränderten Testlimits. |
| `npm run build` | TypeScript, Vite, Offline-Paket und CycloneDX-Prüfung bestanden. Die SBOM umfasst 135 Komponenten einschließlich SQLite. |
| `npm run e2e` | 55 unterschiedliche Fälle über die lokalen Läufe hinweg bestanden. Der vollständige Lauf auf dem Veröffentlichungsstand ist in [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) separat einsehbar. |
| Darstellung | Werkstatt, Winterversuch und Videoanleitung in beiden Sprachen an 13 Breiten von 320 bis 1.440 Pixeln geprüft. Kein horizontaler Seitenüberlauf und keine Überschneidung der Kopfzeilen-Bedienelemente in der Messung. |

Die [fünf neuen Unit- und Integrationsfälle](../tests/i18n.test.ts) prüfen unter anderem die Sprachwahl, die Meldungskataloge, die unveränderten Journalinhalte und die Zuordnung aller 50 Kapitel zu den bestehenden vier Filmen. Die 15 mitgelieferten Orion-GT-Notizen werden für die englische Anzeige über ihren jeweiligen vollständigen Ereignishash erkannt. Eigene Kommentare behalten ihren Wortlaut.

Die [fünf neuen Browserfälle](../e2e/i18n.spec.ts) prüfen den Wechsel bei einem ungespeicherten Rohwert und Kommentar, die Rollen- und Variantenauswahl, eine offene Projektkopie, eine bestehende Prüfsummenmeldung, den gefilterten SUMS-Ausdruck und die Wiedergabeposition bei gesperrtem Sprachspeicher. Die JSON-Projektdateien und Winterversuchsmanifeste waren vor und nach dem Sprachwechsel bytegleich. Die angezeigte SHA-256-Prüfsumme der Projektdatei wurde unabhängig nachgerechnet.

Vor der Unterbrechung bestanden 26 Fälle, darunter alle fünf Sprachfälle. Der Vergleichstest überschritt das Vier-Sekunden-Limit beim ersten Klick und bestand im Nachlauf ohne Änderung des Limits. Zusammen mit den 28 noch ausstehenden Fällen ergaben sich in diesem Lauf 27 bestandene Prüfungen und zwei Abweichungen. Der deutsche Kopierhinweis einer Vorlagenversion wurde wiederhergestellt. Der lokalisierte Dokumenttitel erhält nun das vom Host gesetzte Versionspräfix. Beide Fälle bestanden nach erneutem `npm test` und `npm run build` im gezielten Nachlauf. Der Test für offene Eingaben bestand danach auch mit zusätzlicher Prüfung des englischen Dokumenttitels.

Die WebM-Aufnahmen zeigen weiter die deutsche Oberfläche. Die dazugehörigen Schritttexte sind auf Deutsch und Englisch verfügbar. Die Prüfung deckt Chromium und synthetische Daten ab. Eine fachliche Sprachabnahme durch Anwender steht aus.

**Auslieferungsbeleg E4.5** · [GitHub Actions 51966359045](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/51966359045) hat den [Implementierungsstand 66ecd93](https://github.com/Upgrade92/SolveEtCalibra/commit/66ecd93ae8e145aa4a3a7e406bf90c030fd1f363) mit unveränderten CI-Vorgaben geprüft und am 26.12.2026 auf [GitHub Pages](https://upgrade92.github.io/SolveEtCalibra/?film=01) veröffentlicht. 128 von 128 Vitest-Fällen und 50 von 50 Playwright-Fällen direkt bestanden. Das Prüfpaket enthält die CycloneDX-SBOM mit 135 Komponenten. npm audit meldete null bekannte Schwachstellen. Das Pages-Artefakt enthält alle vier WebM-Dateien. Die lokalen Nachläufe sind unten getrennt dokumentiert.

## Durchführung · vorheriger Stand E4.5

| Schritt | Beobachtung |
| --- | --- |
| Neuinstallation aus Lockdatei | 71 installierte Pakete aus einem separaten Git-Archiv mit deaktivierten Lifecycle-Skripten. Erneuter Build mit bytegleichem Inhalt von `dist/` einschließlich aller vier Filme. |
| Vitest | 128 von 128 Tests in 21 Dateien bestanden, einschließlich CLI, Integration und Lizenz-/Videotests |
| fast-check | acht enthaltene Eigenschaften, je 60 Fälle mit Seed 1562026, insgesamt 480 generierte Beispiele |
| Typprüfung und Produktionsbuild | TypeScript strict und noUncheckedIndexedAccess, Vite, Tailwind und Service Worker erfolgreich |
| SQLite | sql.js 1.17.0 mit SQLite 3.54.1. DDL der Architektur und src/schema.sql identisch |
| CycloneDX | Version 1.5, 135 Komponenten einschließlich Entwicklungsabhängigkeiten und SQLite. Format- und Inhaltsprüfung, keine externe Zertifizierung |
| npm audit | 0 gemeldete Schwachstellen im geprüften Paketbaum zum Prüfzeitpunkt |
| Playwright | 49 von 50 Fällen im ersten lokalen Durchlauf bestanden. Ein Vorlagentest bestand danach mit unverändertem Limit. Damit sind alle 50 Fälle abgedeckt, darunter sechs neue Videotests. [Vorheriger Stand mit 44 Fällen](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/51933118710) · [Auslieferungsläufe](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) |
| Sichtprüfung | Videoanleitung und Werkstatt mit zehn Breiten von 320 bis 1.440 Pixeln auf horizontale Überbreite geprüft. Desktop- und Mobilansicht zusätzlich gesichtet. |

Die 128 Vitest-Fälle enthalten die acht generativen Eigenschaften. Die installierte Paketanzahl und die SBOM unterscheiden sich durch die plattformübergreifende Lockdatei und die hinzugenommene SQLite-Laufzeit. Der SHA-256-Wert des getesteten WASM-Moduls ist `6918fd54c1192011b85af0365a819411285bb5579b9ae6a7308778a1750a2765`.

## Lizenzstand und Video-Onboarding · E4.5

Die öffentliche Ausgabe enthält die [GNU AGPL Version 3](../LICENSE), einen Quellcodeverweis und gesonderte Drittanbieterhinweise. Lizenzkennzeichnung und Katalog werden mit [Vitest](../tests/demos.test.ts) geprüft. Die kommerzielle Rechtekette und die Pilotabnahme bleiben gesonderte Aufgaben. E3 bis E8 sind im [Produktplan](PRODUCT_ROADMAP.md) abgegrenzt.

Beim ersten `npm test` überschritten zwei CLI-Fälle in `tests/check-project.test.ts` fünf Sekunden. Ein Zwischenlauf mit einem Testprozess neben dem Browserlauf bestand diese beiden Fälle, überschritt aber für die Gruppe fehlerhafter Eingaben das explizite 15-Sekunden-Limit. Im abschließenden getrennten Lauf mit zwei zugewiesenen CPU-Kernen und lokalem Node-Kompiliercache bestand `npm test` alle 128 Fälle mit unveränderten Standardlimits. Die CI-Vorgaben wurden beibehalten.

Der lokale Lauf von `npm run e2e` bestand alle sechs neuen Browserfälle sowie 43 der 44 bestehenden Fälle direkt. Bei `e2e/templates.spec.ts` (zweite Vorlagenversion und Offline-Wiederaufruf) überschritt der erste Klick auf Vorlagen das Zeitlimit von fünf Sekunden. Der Test bestand mit `npm run e2e -- --last-failed` am unveränderten Build. Vorlagenlogik, Produktivcode und Zeitlimit blieben für den Nachlauf unverändert.

### Vier Aufnahmen und 50 Kapitel

`npm run record:demos` baute die Anwendung temporär, bediente die Produktionsfassung über Playwright und erzeugte die nachstehenden VP9/WebM-Dateien. FFmpeg und ffprobe 7.1.6, DejaVu Sans, 1.280 × 1.000 Pixel, 20 Bilder pro Sekunde, ohne Ton. Die Zeitachse enthält mindestens drei Sekunden je Schritt. Der Begleittext liegt oberhalb des App-Bilds. Die Zeigerposition stammt aus dem bedienten Element. Nach dem Klick blendet der Zeiger aus. Je Kapitel wurde eine Bildprobe der fertigen Datei gesichtet. [Aufbau und Reproduktion](demos/README.md)

| Film | Kapitel | Dauer | Geprüftes Ergebnis |
| --- | ---: | ---: | --- |
| [Winterversuch](demos/demo-01-winterversuch.webm) | 10 | 51 s | THM_01 sperrt zunächst. ECM_01 und TCM_01 zeigen die erwarteten Änderungen. SHA-256 der heruntergeladenen Datei unabhängig berechnet und Original wieder eingelesen. |
| [Dreiwege-Merge](demos/demo-02-delta-merge.webm) | 13 | 55 s | Basis und Winter weichen um 100 rpm ab. Ausgangspunkt 780, Konflikt 820 gegen 900. Nach begründeter Entscheidung hat Basis 900 rpm. |
| [SUMS-Audit](demos/demo-03-sums-freigabe.webm) | 12 | 56 s | Engineer gesperrt. Authority-Review und Pilotfreigabe getrennt nachlesbar. Der geöffnete Eintrag enthält die Freigabe mit Datenbasis und Vorgänger. |
| [Wiederherstellung](demos/demo-04-multi-projekt-recovery.webm) | 15 | 55 s | 819 rpm im Stammprojekt und 824 rpm in der Kopie. Nach simuliertem OPFS-Schaden stimmen der neue JSON-Export und die Sicherung bytegleich überein. Das beschädigte Stammabbild bleibt erhalten. |

Alle vier Dateien stimmen zwischen `docs/demos/` und `dist/demos/` bytegenau überein. Die [sechs neuen Browserfälle](../e2e/demos.spec.ts) prüfen die Videoansicht, den Projektschutz, den Lizenzlink sowie den Textzugriff bei fehlendem Video. Die App fordert keine WebM-Dateien im Installationscache an. Beim Aufruf der Anleitung wird keine Projektdatenbank angelegt. Lokale Sichtprüfung der Werkstatt und der Anleitung bei 1.440 und 390 Pixeln sowie ergänzend 320 Pixeln. Keine horizontale Seitenüberbreite in zehn geprüften Breiten zwischen 320 und 1.440 Pixeln.

**Grenzen.** Synthetische Daten und lokal gewählte Rollen. Die Aufnahmen zeigen das Verhalten dieser Ausgabe. Zeitstempel und IDs können sich beim Neuerstellen ändern. Die Bedienbarkeit durch neue Fachanwender, die unabhängige Identität der Freigebenden und die Werkzeugqualifikation wurden damit nicht abgenommen.

## Invarianten und Belege

| Vertrag | Ausführung und Regression |
| --- | --- |
| INV-01 | U01 und P01, Manipulation, eingefrorene Objekte, Datenbank-Trigger, deterministische JSON- und SQLite-Rekonstruktion, Offline-Neustart, Bestätigung vor Austausch und gleichzeitigen Erststart und Zeitkonflikt zweier Tabs |
| INV-02 | U02 und P02, Prüfsummen beider Formate, Startadressen, verbotene Schlüssel, Ausrichtung, inkompatible Adressen, S2/S3/S6, Big Endian, sichere Zahlendarstellung und gültiger HEX-Import im Browser. Modulauswahl bei Adressüberschneidung, MOD_PAR und validierte Serialisierung der fünf Kernblöcke |
| INV-03 | U03 und P03, gemischte Schreibmenge, Gruppenrechte, Aufgaben bei Rechteentzug, Komponenten, Vorlagen mit verdeckten Sperren und schreibgeschützte Authority |
| INV-04 | U04 und P04, disjunkte Partitionen, Konfliktentscheidung für beide Seiten, interaktive Auflösung sowie Vorschauen für 1.024 eindeutige Werte und 61 Konflikte auf zwei Seiten |
| INV-05 | U05 und P05, Adresswechsel, Entfernung und Wiederkehr, geänderte Umrechnungstabelle und interaktive Migration |
| INV-06 | U06 und P06, Quartile, konstante Stichprobe, Grenzwertverletzung, Metadaten ohne Doppelzählung, Release-Sperre und fehlender Wert im Browser |
| INV-07 | U07 und P07, Wegnahme des Flags, getrennte Aufgabenprüfung, Schutz der Vorlagenquelle und des Ziels, erneute Prüfung von Nachfolgern, Freigabe und Fahrzeug über zwei xCUs |
| INV-08 | U08 und P08, fester Basishash, sparsame Änderungen, verschachtelte Auflösung und Anlage im Browser |

Zusätzliche Browserprüfung mit ausgeblendeter OPFS-Schnittstelle und echtem IndexedDB-Speicher. Der Netzwerktest erfasste beim untersuchten Arbeitsablauf keine Anfragen der Seite an fremde Hosts. Nach Trennung des Netzwerks startete der Build mit lokal geändertem Wert erneut. Der Service Worker beschränkt die Cache-Suche auf den eigenen Pfad und behandelt bei fest gebündelten Dateien abweichende Vary-Header des Vorschauhosts einheitlich.

## E2 · Lokale Projekte und Wiederanlauf

Prüfung mit künstlichen Eingaben. [Prüfschritte](TEST_STRATEGY.md) · [P4.19 im Browser](../e2e/projects.spec.ts) · [Speicher](../tests/projects.test.ts) · [Sitzungslogik](../tests/project-session.test.ts).

| Versuch | Einzelbefund |
| --- | --- |
| Bestehende Version übernehmen | Im [E1-Produktionspaket](https://github.com/Upgrade92/SolveEtCalibra/tree/385eaf45c61162b6b4dcbadc5545a6364dc498ed) die Leerlaufdrehzahl auf 832 ändern. Bei gleicher lokaler Origin die Programmdateien austauschen. E2 öffnete denselben Wert in beiden Profilen. Ursprüngliches SQLite-Abbild vor und nach Öffnen und Kopieren jeweils identisch. |
| Gleichnamige Zweige in drei Tabs | Stammprojekt und Kopie begannen mit Basis bei 800. Kopie auf 824, Stammprojekt auf 819 geändert. Ein dritter Tab mit altem Stand der Kopie scheiterte bei 825 mit STALE. Nach Offline-Neustart zeigte die Kopie 824, nach bestätigtem Wechsel das Stammprojekt 819. Ein ungespeicherter Kommentar blieb nur im Ursprung. |
| 100 Wechsel | Im Speichermodell 100 bytegenaue Vergleiche. Zusätzlich 100 neue Worker nacheinander unter Netzsperre. Abwechselnd Stammprojekt bei 826 und Kopie bei 800. Alle 100 Zuordnungen aus ID, Zweig und Rohwert korrekt. |
| Rückspiel | JSON und SQLite aus dem Projektmenü herunterladen. Nach einer Änderung der Quelle zunächst den Import abbrechen und dann unter neuem Namen bestätigen. Die exportierten Dateien stimmten mit den Sicherungen bytegenau überein. Das geänderte Original blieb erhalten. |
| Eigene A2L | Administrator legte das separate Projekt Werkbank in einem Profil ohne OPFS an. Der ausgewählte Parameter war sichtbar. Nach dem Wechsel war die Ausgangsrolle des neuen Tabs aktiv. Die ursprüngliche IndexedDB-Ablage blieb gleich. |
| Ausfall während der Anlage | Quotenfehler vor der zweiten Einfügung injiziert, beim zweiten Versuch echte IndexedDB-Transaktion abgebrochen. Beide Male fehlten die beiden neuen Schlüssel vollständig. Nach dem dritten Versuch genau ein Eintrag. |
| Wiederanlauf | Unbekannte Adresse öffnete kein Ersatzprojekt. Nach Entnahme der Stammdatei ließ sich die erhaltene Kopie mit 853 öffnen. Bei einem beschädigten einzigen Stand scheiterte eine verfälschte externe Sicherung. Ein gültiger Export ließ sich anschließend unter eigener ID wiederherstellen und bytegleich zurücklesen. Die beschädigte Datei blieb unverändert. |
| Einstieg bei fehlendem Stammprojekt | Beim Live-Aufruf im Testprofil war der Stammstand nicht verfügbar. Die Ursache ließ sich aus der Fehlermeldung allein nicht feststellen. Im anschließenden lokalen Browserfall blieb die absichtlich entfernte Stammdatei auch nach dem Anlegen eines separaten Beispiels als fehlend erkennbar. Das neue Projekt ließ sich unter seiner eigenen ID wieder öffnen. Alle vier Wiederanlauffälle bestanden. |
| Darstellung | Start, Verzeichnis, Wechselbestätigung und langer Name bei zwölf Viewportbreiten von 320 bis 1.440 Pixeln ohne horizontales Überlaufen. |

Die Versionsübernahme lief mit kontrolliertem Wechsel der statischen Dateien ohne Service Worker. Die Prüfung des tatsächlichen Cache-Wechsels ist ein separater [Browserfall](../e2e/update.spec.ts). In den zwei Migrationsläufen blieben folgende SHA-256-Werte des jeweiligen Originalabbilds erhalten. Der Zeitstempel im Journal erklärt unterschiedliche Ausgangswerte für die zwei Versuche.

| Ablage | SHA-256 vor und nach der Übernahme |
| --- | --- |
| OPFS | `e4a91df72d50170a392db629082b5932e3f333bd2e68249aab85ada481f88df7` |
| IndexedDB | `aa360eff0137a122fb71bdb59a4d8dfa6128adbdf94c13d654b68c285b1c6a05` |

Lokal wurden die Vitest-Fälle mit zwei parallelen Prozessen und 30 Sekunden Zeitbudget je Test ausgeführt. Die Prüfschritte in GitHub Actions verwenden weiterhin die Standardvorgaben. Im lokalen Gesamtlauf mit 42 Fällen vor der zusätzlichen Wiederherstellung aus einer externen Datei bestanden 37 Fälle. Die vier Vorlagentests und der Freigabetest E07 überschritten beim Öffnen das Fünf-Sekunden-Limit. Alle fünf bestanden anschließend mit unverändertem Zeitlimit am finalen Build. Der zusätzliche Wiederherstellungsfall bestand separat. Der [CI-Lauf](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/51932269186) zum [geprüften Quellstand](https://github.com/Upgrade92/SolveEtCalibra/commit/86324d8172d098d39bcc1e6dae275cfe050dfbf9) bestand alle 126 Vitest- und 43 Browserfälle und veröffentlichte die Anwendung über GitHub Pages. Der Test mit 100 Worker-Starts hat ein eigenes Zeitbudget von vier Minuten. Die Anzahl ist ein Korrektheitskriterium. Eine Laufzeitgarantie für 100 vollständige Seitenwechsel ergibt sich daraus nicht.

**Grenzen.** Der injizierte Fehler prüft die Reaktion auf Platzmangel. Die Versuche messen weder die Kapazität einer real gefüllten Platte noch den Schutz vor Stromausfall. Die Projekte teilen weiterhin ein Browserprofil. Lastabnahme auf Zielhardware, Wiederanlaufzeit beim Betreiber und Mandantentrennung sind offen. Eine lokale Kopie kann beim Verlust der Websitedaten zusammen mit dem Original verloren gehen.

## Messung des Worker-Protokolls

**Bei 10.000 Parametern sank die Antwort auf eine Wertänderung von 2.058.112 auf 2.383 Byte.** Die Reduktion beträgt 99,88 %. Die erste Seite enthält höchstens acht Zeilen. Die Anwendung lädt weitere Zeilen, Befunde und Ereignisse bei Bedarf. Der Browserfall prüft außerdem, dass der Test-Quelltext, das vollständige Journal, die Revisionssammlung und der letzte unsichtbare Schlüssel in den untersuchten Antworten fehlen.

Die Tabelle zeigt die Länge der als UTF-8 kodierten JSON-Darstellung von Worker-Antworten einschließlich Nachrichten-ID. Die Browserimplementierung verwendet Structured Clone. Aus den Messwerten lässt sich weder dessen interne Größe noch der RAM-Verbrauch ablesen. Die Summe umfasst alle Antworten eines Ablaufs einschließlich Öffnen, Vorschau, Übernahme, Suche, Änderung und beider Variantenwechsel.

| Stand | Parameter | Importvorschau | Übernahme | Einzeländerung | Zurück zur Testvariante | Summe in Byte |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3a23abb | 1.024 | 9.674 | 226.274 | 227.000 | 227.000 | 916.456 |
| P4.9 | 1.024 | 59 | 2.244 | 2.379 | 2.380 | 14.048 |
| 3a23abb | 10.000 | 99.436 | 2.057.384 | 2.058.112 | 2.058.112 | 8.133.191 |
| P4.9 | 10.000 | 60 | 2.249 | 2.383 | 2.384 | 14.064 |
| P4.9 | 100.000 | 61 | 2.254 | 2.388 | 2.389 | 14.082 |

Der Test variiert die Länge eines synthetischen A2L-Werteblocks. Varianten, Gruppen und Titel bleiben vergleichbar. Die Übersicht enthält weiterhin alle Varianten und Gruppennamen. Große Metadaten, viele Varianten, Komponenten und Berechtigungen können die Antwortgröße ihrer jeweiligen Ansicht erhöhen. Vollständige Exporte und Druckaufträge wurden separat funktional geprüft.

## Bildabstände und Reproduzierbarkeit

Verglichen wurden der [bisherige Build](https://github.com/Upgrade92/SolveEtCalibra/commit/3a23abb046347470fcce3209cebc211fc1071413) und P4.9 auf demselben geteilten Linux-System mit Intel Xeon Platinum 8573C, neun für Node verfügbaren Ausführungseinheiten und Chromium 158 ohne sichtbares Fenster bei 1440 × 1000 Pixeln. Jeder Durchlauf hat einen frischen Browserkontext. Die Messung beginnt im geöffneten Importdialog und endet zwei Animationsframes nach der Rückkehr zur Testvariante. Sie umfasst den Import, fünf Suchänderungen mit Abwarten des jeweiligen Treffers, das Speichern von Rohwert 17 und zwei Variantenwechsel. Der Endwert wird kontrolliert.

| Stand | Parameter | Läufe | Dauer in ms | p50 in ms | p95 in ms | Größter Abstand in ms | Über 33,4 ms / alle Intervalle |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3a23abb | 1.024 | 5 | 600,4 | 16,7 | 73,0 | 148,8 | 26 / 121 |
| P4.9 | 1.024 | 5 | 488,7 | 16,8 | 57,5 | 108,1 | 20 / 110 |
| 3a23abb | 10.000 | 5 | 1.005,4 | 16,7 | 64,0 | 258,2 | 33 / 198 |
| P4.9 | 10.000 | 5 | 560,6 | 16,7 | 65,2 | 134,1 | 21 / 126 |
| P4.9 | 100.000 | 3 | 1.975,2 | 16,7 | 51,6 | 78,2 | 25 / 299 |

Dauer, p50 und p95 sind jeweils die Mediane der pro Durchlauf ermittelten Werte. Die letzten beiden Spalten beziehen sich auf alle Durchläufe der Zeile. Die Bildabstände stammen aus `requestAnimationFrame`. Die Zeitmessung schließt Playwright und die Ablaufplanung des Systems ein. Die Größenmessung wird in einem getrennten Lauf mit der Nummer 0 ausgeführt.

**Das Ziel durchgängiger 60 FPS bleibt offen.** Bei 10.000 Parametern war der gesamte Ablauf kürzer. Der p95 der Bildabstände stieg in der kleinen Stichprobe von 64,0 auf 65,2 ms. Aus dem schnelleren Gesamtablauf folgt keine Garantie für flüssige Einzelbilder. Für die Ursachenanalyse sind getrennte Zeitmessungen von Datenaufbereitung, Speicherung und Darstellung auf Zielhardware erforderlich.

Das [Messskript](../scripts/measure.mjs) verwendet den aktuellen Produktionsbuild. Für die Vergleichsmessung `MEASURE_DIST` auf das separat gebaute Verzeichnis des früheren Stands setzen und dasselbe Messskript verwenden. Eine lokale Chromium-Installation lässt sich über `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` auswählen.

```sh
npm run build
MEASURE_RUNS=5 node scripts/measure.mjs
MEASURE_SIZES=100000 MEASURE_RUNS=3 node scripts/measure.mjs
```

Die Rohdaten liegen als NDJSON für den [Vergleichsstand](measurements/p49-before.ndjson), für [P4.9](measurements/p49-after.ndjson) und für den [100.000er-Block](measurements/p49-max.ndjson) vor.

## P4.10 · Zeit bis zur Anzeige

Die Messung verwendet den oben beschriebenen Ablauf und dieselbe Browser- und Prozessorkonfiguration. Die [Ausgangsversion](https://github.com/Upgrade92/SolveEtCalibra/commit/4192bd13c9d6d7f3ab41e21b83aec49f5196fbec) baut beim Zurückwechseln die Auswertung einer unveränderten Variante erneut auf. P4.10 hält für diesen Fall die vorherige Auswertung im Worker bereit. Dafür belegt eine weitere Auswertung Speicher. Jede gespeicherte Änderung verwirft den bisherigen Stand, auch wenn sie ausschließlich Berechtigungen betrifft.

```sh
MEASURE_PHASES=1 MEASURE_SIZES=10000,100000 MEASURE_RUNS=5 node scripts/measure.mjs
```

Der Messmodus erfasst im Testbrowser für jede Nachricht drei Zeitspannen. Die erste reicht vom Versand bis zum Eintreffen der Antwort, einschließlich Wartezeit und Datentransfer. Die zweite beginnt bei Eintreffen der Antwort und endet, sobald ein MutationObserver die erwarteten Inhalte im DOM erkennt. Die dritte reicht vom Versand bis zum nächsten Animationscallback nach dieser Aktualisierung. Dieser Zeitpunkt kann vor der tatsächlichen Bildausgabe liegen. Alle Angaben sind Mediane aus je fünf Läufen in Millisekunden. Die Messung verändert weder den produktiven Worker noch das Nachrichtenformat.

| Direkter Rückwechsel | Parameter | Bis zur Antwort | Anschließend bis zum DOM | Vom Versand bis zum Animationscallback |
| --- | ---: | ---: | ---: | ---: |
| P4.9 | 10.000 | 7,3 | 3,5 | 19,7 |
| P4.10 | 10.000 | 2,4 | 2,6 | 11,8 |
| P4.9 | 100.000 | 86,1 | 3,2 | 93,4 |
| P4.10 | 100.000 | 2,3 | 2,5 | 8,7 |

Die fünf Antwortzeiten beim Rückwechsel mit 100.000 Parametern lagen vorher zwischen 76,2 und 102,1 ms und nachher zwischen 1,7 und 3,6 ms. Der Vorteil gilt für den direkten Rückwechsel ohne zwischenzeitliche Speicherung. Die erste A2L-Übernahme bleibt teuer. Ihr Median bis zur Antwort lag bei 100.000 Parametern im ersten Messblock bei 362,8 ms und im zweiten bei 468,9 ms. Die Werte streuten in beiden Messblöcken stark. Die Messung trennt die einzelnen Schritte innerhalb des Workers noch nicht.

Die Rohdaten für [P4.9](measurements/p410-before.ndjson) und [P4.10](measurements/p410-after.ndjson) enthalten ausschließlich Operationsnamen, Laufzeiten und Angaben zur Testumgebung. Die vier `catalogue`-Antworten gehören zu den ersten vier Suchänderungen. Beim Löschen des Suchfelds verwendet die Seite die vorhandene erste Seite. Die letzte `select`-Antwort gehört zum Rückwechsel.

Ein [separater Lauf für Bildabstände und Antwortgrößen](measurements/p410-frames.ndjson) mit je fünf Wiederholungen bestätigte dieselben Größen für die Einzeländerung wie in P4.9. Bei 10.000 Parametern betrug die mediane Gesamtdauer 513,1 ms und der Median der p95-Bildabstände 59,4 ms. Bei 100.000 Parametern waren es 1.665,5 ms und 48,9 ms. Damit wird das Ziel von 60 FPS auch nach der Optimierung noch nicht durchgehend erreicht.

## P4.11 · A2L-Vorschau und Übernahme

Beim Hinzufügen einer Variante, bei der Migration und beim Anlegen eines Projekts ruft der Worker `parseA2L` je Vorschau und anschließender Bestätigung genau einmal auf. Die Ermittlung der Modulnamen und eine etwaige Modulauswahl bleiben eigene Schritte. Bis zur Bestätigung oder zum Verwerfen bleibt das vorbereitete Schema im Worker. Für neue Varianten entfällt der Vergleich mit dem bisherigen Schema. Bei einer Migration stimmen die angezeigten Änderungsklassen und der Journaleintrag überein. Das erneute Einlesen des Journals baut das Projekt unabhängig aus den Quellen auf.

Die folgenden Werte stammen aus einem neuen Vergleich mit [P4.10](https://github.com/Upgrade92/SolveEtCalibra/commit/cc4983d1ee75b8f11155c67796d4119c4d2c8e2a). Je fünf Durchläufe mit `MEASURE_PHASES=1` legten eine Variante an. Die Spalten zeigen die mediane Antwortzeit in Millisekunden. Für die letzte Spalte wurden zunächst die beiden Zeiten je Durchlauf addiert und anschließend der Median dieser Summen berechnet. Die Eingabezeit im Dialog ist darin nicht enthalten.

| Stand | Parameter | Vorschau | Übernahme | Beide Anfragen zusammen |
| --- | ---: | ---: | ---: | ---: |
| P4.10 | 10.000 | 22,5 | 54,1 | 73,5 |
| P4.11 | 10.000 | 16,5 | 52,2 | 68,3 |
| P4.10 | 100.000 | 187,1 | 357,0 | 539,6 |
| P4.11 | 100.000 | 174,0 | 243,9 | 417,9 |

Bei 100.000 Parametern fiel die kombinierte Antwortzeit im Median um rund 23 %. Die fünf Einzelwerte sind in den Messreihen [vor](measurements/p411-before.ndjson) und [nach der Änderung](measurements/p411-after.ndjson) nachvollziehbar. Aussagen über andere A2L-Strukturen, lange Journale und reale Steuergeräte benötigen weitere Messungen.

In der [getrennten Messung mit je drei Zeitläufen](measurements/p411-frames.ndjson) blieb die Antwort auf eine Änderung bei 2.383 Byte für 10.000 und 2.388 Byte für 100.000 Parameter. Die Mediane der p95-Bildabstände betrugen 53,1 und 50,5 ms. Bei 100.000 Parametern lagen 27 von 153 Bildabständen über 33,4 ms. Die Messung belegt weiterhin keine durchgehenden 60 FPS.

## Grenzen und Wiederaufnahme

Die Veröffentlichung auf [GitHub Pages](https://upgrade92.github.io/SolveEtCalibra/) erfolgt nach dem erfolgreichen Prüfjob für den jeweiligen Stand von main. [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) ordnet Tests, SBOM, statischen Build und Deployment dem Commit zu.

Die Ergebnisse sind Stichproben und keine formalen Beweise für alle Eingaben. Die Statuswerte in AGENT_STATE bezeichnen das Bestehen der zugeordneten Tests. Offen bleiben vollständige ASAM-Konformität mit Referenzkorpus, Zeit- und Speichermessungen auf Zielhardware einschließlich 60-FPS-Ziel, unabhängige Sicherheitsprüfung, zusätzliche Browser, authentisierte Rollen, signierte externe Nachweise und regulatorische Eignungsprüfung. Ein vollständiges Projekt wird beim Speichern als SQLite-Abbild aufgebaut. Sehr große Projekte und lange Historien benötigen zusätzliche Last- und Wiederanlauftests.

## P4.12 · Wiederanlauf und Speicher bei 200 Varianten

Am 22.12.2026 wurde [P4.11](https://github.com/Upgrade92/SolveEtCalibra/commit/573f9c225f0a929e477c97e42fa5d8f9ec936a2c) mit `MEASURE_HISTORY=1 MEASURE_RUNS=3 node scripts/measure.mjs` geprüft. Zum Demoprojekt kamen 100 oder 1.000 Einzeländerungen und 197 Zweige mit je einer eigenen Änderung. Der Test importiert das Projekt in ein frisches Chromium-Profil, schaltet das Netzwerk ab und lädt die Seite neu. Die Uhr läuft vom Neuladen bis zum sichtbaren Rohwertfeld. Der Test prüft den Wert, die Zahl der Zweige und den erneut exportierten vollständigen JSON-Inhalt.

| Ereignisse | JSON in Byte | Offline-Neustart | UI-Heap in Byte | Worker-Heap in Byte |
| ---: | ---: | ---: | ---: | ---: |
| 508 | 198.119 | 910,0 ms | 3.665.488 | 2.146.100 |
| 1.408 | 542.819 | 1.387,3 ms | 3.740.404 | 2.461.064 |

Mediane der [je drei Messungen](measurements/p412-history.ndjson) in Chromium 158. Alle sechs Exporte waren bytegleich. Die Speicherwerte messen nach der automatisiert ausgelösten Speicherbereinigung den belegten JavaScript-Heap der Seite und des Engine-Workers über Chromium DevTools. Spitzenverbrauch, WASM-Speicher, Browserprozess und Betriebssystem sind darin nicht vollständig erfasst. Die 200 Varianten sind kleine synthetische Datensätze mit gemeinsamem Ursprung.

## P4.13 · Projektübersicht offline

Mit `MEASURE_HISTORY=1 MEASURE_DASHBOARD=1 MEASURE_RUNS=3 node scripts/measure.mjs` wurde zusätzlich die Zeit vom Klick auf „Projektübersicht“ bis zur sichtbaren ersten Ergebnisseite mit Gesamtzahl gemessen. Der Worker prüft alle 200 aktuellen Stände. Bei 508 Ereignissen lag der Median bei 134,9 ms, bei 1.408 Ereignissen bei 147,9 ms. Im zweiten Fall belegte der Worker nach der Speicherbereinigung im Median 2.513.320 Byte JavaScript-Heap. In [allen sechs Durchläufen](measurements/p413-overview.ndjson) blieb der exportierte Snapshot bytegleich. Die Ergebnisse beziehen sich auf die oben beschriebenen kleinen synthetischen Schemas. Eine Aussage über 200 unabhängige Großprojekte lässt sich daraus nicht ableiten.

## P4.14 und P4.15 · Vergleich und Prüfung von Projektdateien

Im unveränderten Orion-GT-Projekt liefert Basis → Winter drei geänderte Parameter. IdleSpeed steigt um 100 rpm, StartSpeed um 60 rpm, EgrLimit behält 28 % bei veränderten Attributen. Playwright prüft die Gegenrichtung, einen Vorgänger, den unveränderten aktiven Rohwert und die SHA-256-Prüfsumme der heruntergeladenen CSV. Die Tests des Workers prüfen unter anderem eine gefilterte Ausgabe mit 35 Treffern bei 20 sichtbaren Zeilen. Der Vergleich wurde bei Breiten von 390, 810, 1.024 und 1.440 Pixeln ohne horizontalen Seitenüberlauf geprüft.

Die Kommandozeilenprüfung meldete für das gesamte Beispielprojekt Exitcode 2 wegen des ausstehenden Reviews. Für Winter lieferte sie 0 bei geforderter Freigabebereitschaft sowie 2 bei geforderter Freigabe. Für Getriebe ergab die strengere Regel 0. Die geänderte Journaldatei scheiterte mit 1, auch wenn nur Getriebe als Ziel ausgewählt war. Diese Prüfungen validieren das lokale Datenmodell. Eine externe Signatur oder Identitätsprüfung findet dabei nicht statt.

## P4.16 · Variantenprüfung und ausgeschlossene Referenzwerte

Im Browserfall stehen dem Zielwert 800 rpm die vier Referenzwerte 901, 902, 903 und 904 rpm gegenüber. Die Quartile betragen 901,75 und 903,25 rpm. Der resultierende Vergleichsbereich reicht von 899,5 bis 905,5 rpm. Der Zielwert fällt auf. Nach Entfernen einer Referenz erfolgt bei drei Werten keine Einstufung. Ob fachlich vergleichbare Stände ausgewählt wurden, muss der Prüfer entscheiden.

Der Produktionsbuild wurde mit `MEASURE_HISTORY=1 MEASURE_DASHBOARD=1 MEASURE_PEERS=1 MEASURE_RUNS=3 node scripts/measure.mjs` offline geprüft. Auf jeder Seite wurden 200 Varianten geladen. Von den 198 weiteren Motorvarianten hatten 19 einen über der A2L-Obergrenze liegenden Wert für IdleSpeed. Der Test prüft die Auswahl der 198 Referenzen, die 179 verwendbaren Werte, das Öffnen der Einzelwerte und den erneuten Export. Alle sechs JSON-Exporte stimmten bytegenau mit der Eingabe überein.

| Ereignisse | Offline-Neustart | Projektübersicht | Variantenprüfung |
| ---: | ---: | ---: | ---: |
| 508 | 878,7 ms | 106,4 ms | 97,6 ms |
| 1.408 | 1.414,3 ms | 154,4 ms | 142,1 ms |

Mediane der [je drei Messungen](measurements/p416-screening.ndjson). Die Zeit der Gruppenprüfung beginnt mit dem Klick auf „Gruppe prüfen“ und endet mit der ersten Seite der 14 ausgewerteten Parameter. Die Auswahl der Gruppe und das Öffnen der Einzelwerte liegen außerhalb dieses Intervalls. Die Testdaten teilen sich einen gemeinsamen Ursprung. Die Messung belegt weder die Eignung von Vergleichsgruppen aus dem Feld noch die Laufzeit bei gleichzeitig sehr vielen Varianten und Parametern.

## P4.17 · Vorlagen vom Quellstand bis zum Fahrzeug

Die 14 neuen Vitest-Fälle und vier zusätzlichen Browserfälle sind in den Summen oben enthalten. Die [Teststrategie](TEST_STRATEGY.md) verlinkt den ausführbaren Nachweis. Nach einer Neuinstallation aus der Lockdatei waren alle Dateien im Auslieferungsverzeichnis bytegleich mit dem lokalen Produktionsbuild. Die Formatprüfung, der Abgleich der acht Invarianten in den Entwicklungsdokumenten und der Abgleich der SQL-Definitionen waren erfolgreich.

| Geprüfter Ablauf | Beobachtung |
| --- | --- |
| Fest gebundene Quelle | Bei zwei Versionen desselben Namens bleibt die ältere Auswahl nach einer Änderung der Quelle reproduzierbar. JSON und SQLite stellen auch den Namen eines Zweigs mit gemeinsamem Basishash wieder her. |
| Vollständige Berechtigungsprüfung | 45 Schlüssel, zwölf sichtbare Zeilen, ein fehlendes Recht auf dem letzten Schlüssel. Schon die erste Seite meldet die Sperre. Bestätigung mit fremder Rolle oder veralteter Vorschau und Umgehung der Vorschau scheitern. |
| Übernahme mit Filter | Bei Suche nach IdleSpeed bleibt eine Zeile sichtbar. Nach Bestätigung werden beide angekündigten Änderungen der Vorlage Kaltstart übernommen. Nach Review und Freigabe enthält der historische Fahrzeugstand Nord die beiden Schlüssel IdleSpeed und StartSpeed. Die SHA-256-Prüfsumme der heruntergeladenen JSON-Datei stimmt mit der Anzeige überein. |
| Herkunft nach Änderungen | Zweige erben den Nachweis, eine manuelle Rückkehr zum gleichen Zahlenwert erzeugt ihn nicht erneut. Der Merge übernimmt nur tatsächlich geänderte Schlüssel. Gelöschte oder inkompatible Definitionen beenden die Zuordnung. Frühere Fahrzeugstände bleiben erhalten. |
| Bestehendes Projekt | Das ursprüngliche Orion-GT-JSON ohne Vorlagen wurde im Browser importiert und nach einem abgebrochenen Entwurf bytegleich exportiert. Der ursprüngliche SHA-256-Wert ist `5ea21b3787ff7f079c298df9bdba1002a692d68fc78ef0d6088fd3b5f1e6acc2`. |
| Bedienung | Die Auswahl von v1 aus 14 Versionen blieb beim Zielwechsel erhalten. Ein Rollenwechsel schloss den Entwurf. Nach dem Offline-Neustart waren beide selbst angelegten Versionen bei 390 Pixeln Breite abrufbar. Die Vorschau der Demo zeigte bei acht geprüften Breiten zwischen 320 und 1.440 Pixeln keine horizontale Seitenüberbreite. |

Ein zusätzlicher Kontrolllauf mit 200 Varianten, 1.408 Ereignissen und 542.819 Byte JSON bestätigte nach Offline-Neustart die bisherigen 198 Referenzen, 179 nutzbare Leerlaufwerte und den bytegleichen Export. Die Messdaten verwenden bewusst das ursprüngliche Beispiel ohne Vorlage. Die Laufzeit bei großen Vorlagenbibliotheken, die fachliche Eignung realer Anwendungskombinationen und der tatsächliche Einbau im Fahrzeug sind damit nicht geprüft.

## P4.17e und P4.18 · Gemeinsamer Erststart und Aufgaben

Die beiden neuen Aufgabenabläufe im Browser, ein Parallelstart und neun neue Vitest-Fälle sind in den Summen oben enthalten. Die Neuinstallation in einem getrennten Verzeichnis ergab ein bytegleiches Auslieferungsverzeichnis. Typprüfung, Formatprüfung, Stücklistenprüfung, Abgleich der acht Invarianten und der SQL-Definitionen sowie die lokalen Dokumentenverweise bestanden.

| Geprüfter Ablauf | Beobachtung |
| --- | --- |
| Gleichzeitiger Erststart | Vor der Änderung erzeugten zwei wartende Tabs beim Erststart einen Konflikt mit STALE. Nach der Änderung zeigten beide 800 rpm. Beim späteren Schreibkonflikt wurde der zweite Schreibversuch weiterhin abgelehnt. Nach dem Neuladen stand der zuerst gespeicherte Wert 807 im zweiten Tab. |
| Verantwortung | Die Gruppe Motor konnte in Orion GT dem Engineer zugewiesen werden, Thermik blieb gesperrt. In der Testgruppe mit zwei einzeln vergebenen Schlüsseln verhinderte der Entzug eines Rechts den Abschluss trotz unverändertem Revisionshash. |
| Revision und Prüfpflicht | Der Engineer reichte die Aufgabe ein und änderte über die verknüpfte Funktionsgruppe IdleSpeed von 800 auf 802. Die Prüfstelle konnte den geänderten Stand erst nach Rückgabe und erneuter Einreichung abschließen. Das formale Review blieb offen. Der Domänentest wies die Freigabe ohne getrennte Genehmigung ab. |
| Eskalation | Eine eskalierte Aufgabe erschien beim Administrator unter „Bei mir“. Nach Neuzuweisung an den Pilot blieben Auftrag und Verlauf bei Variantenwechsel und nach einem Offline-Neustart bei 390 Pixeln sichtbar. |
| Persistenz und Anzeige | JSON- und SQLite-Replay lieferten denselben Aufgabenstand. Ein fehlgeschlagener Speichervorgang ließ den vorherigen Verlauf bestehen. Der Worker fand eine Aufgabe auf Seite zwei unter 14 Einträgen. Die Aufgabenansicht mit zwei Einträgen zeigte bei acht Breiten zwischen 320 und 1.440 Pixeln keine horizontale Seitenüberbreite. |

Alle Fälle verwenden lokale Rollen und synthetische Daten. Geprüft wurde die Übergabe innerhalb eines lokalen Projekts. Eine standortübergreifende Zustellung oder Authentisierung ist nicht Bestandteil des Ablaufs.

## P4.18d und P4.18e · Aktualisierung bei geöffneten Tabs

Beim Wechsel von P4.17 auf P4.18 erschien in einem Browser mit mehreren offenen Tabs nach erneutem Laden weiterhin die vorherige Navigation. Der neue [Browserfall](../e2e/update.spec.ts) verwendet zwei Ausgaben unter derselben lokalen Adresse. Das HTML ist für zehn Minuten cachebar. Nach Installation der zweiten Ausgabe blieb der ungespeicherte Kommentar im ersten Tab erhalten. Dort erschien der Updatehinweis. Ein zweiter Tab zeigte ohne Netzwerkzugriff das neue HTML mit dem Menüpunkt Aufgaben. Eine Datei aus der vorherigen Ausgabe blieb im ersten Tab verfügbar.

Der Fall bestand in drei Einzelwiederholungen und im vollständigen Durchlauf aus frischer Installation. Die beiden Produktionsbuilds aus lokalem Arbeitsbaum und sauberem Archiv waren bytegleich. Die Prüfung deckt einen Versionswechsel mit Chromium ab. Die letzten zwei älteren Caches sind eine begrenzte Hilfe für laufende Sitzungen. Sie dienen nicht der Sicherung von Projektdaten oder ungespeicherten Eingaben. Wer selbst neu lädt, muss offene Änderungen vorher speichern.


## E1 · Freigabe und Nachweis eines Fahrzeugstands

Ausgangsstand [60f6e8a](https://github.com/Upgrade92/SolveEtCalibra/commit/60f6e8ab8e17abc33ba1c931a5ce57e1c14bf803) · Nachprüfung am 26.12.2026 · [Abnahmebedingungen](PRODUCT_ROADMAP.md) · [Testfälle](TEST_STRATEGY.md)

| Risiko | Versuch und Ergebnis |
| --- | --- |
| G01 · Verwechslung eines Zweigs | Base wurde freigegeben, danach Winter ohne Wertänderung verzweigt. Am Ausgangsstand meldete die Fahrzeugansicht Base. Die neue Auskunft nennt Winter als Mitglied und Base als Ursprung und freigebenden Zweig. |
| G02 · Unvollständige Übernahme | Fehlende, zusätzliche, doppelte und bei gleicher Anzahl ersetzte xCUs sperrten die Übernahme mit Referenz. Eine andere Reihenfolge blieb zulässig. Eine neue unabhängige Linie blieb möglich. |
| G03 · Verdeckter Blocker | Nach Suche nach Getriebe blieb das offene Review der ausgeblendeten Basis sichtbar. Das Bündeln war gesperrt. Der Pilot konnte die Prüfung direkt öffnen. Eine geänderte Auswahl wurde vor dem Schreiben erneut geprüft. |
| G04 · Historische Evidenz | Ein späterer Wechsel des Testwerts X auf 8 mit erneutem Review und Freigabe sowie die Projektumbenennung änderten weder die historische Differenz von 1 auf 7 noch die Manifestbytes. JSON und SQLite lieferten dasselbe Ergebnis. |
| G05 · Prüfschnittstelle | Ein verändertes Byte ergab Exitcode 2 mit negativem Dateivergleich. Eine falsche Referenz bei richtiger Datei ergab 2 mit negativem Referenzvergleich. Ein beschädigter Eintrag in einem anderen Zweig ergab 1. Das Original bestand mit 0. |
| G06 · Isolierte Vorführung | Nach Offline-Neustart fehlte THM_01 in der Auswahl. Die Ergänzung machte den Nachweis zugänglich. Zwei von fünf xCUs hatten geänderte Revisionen, eine davon mit Prüfbezug. Die Projektdatei des Arbeitsbereichs war vorher und nachher bytegleich. |
| Bedienung | Vorauswahl, Beispiel und aufgeklappte Motoränderung bei 320, 390, 575, 650, 768, 810, 965, 992, 1.024, 1.181, 1.260 und 1.440 Pixeln Breite ohne horizontale Seitenüberbreite. |

### Reproduzierbare Kontrolle

Im [Winterversuch](../README.md) die beiden Dateien speichern. Die folgenden Werte wurden für den synthetischen Datensatz aus 26 Ereignissen erhoben. Die lokale Uhr beeinflusst die Anzeige der Zeiten, die Beispielereignisse selbst haben feste UTC-Zeitpunkte.

| Datei | Byte | SHA-256 |
| --- | ---: | --- |
| Winterversuch.json | 15.428 | `914e2fb84b54f41ed3d10b3b990f0d24f96b476415f45d8b87d2e5f57b95c124` |
| Fahrzeug-Winter_02.json | 8.455 | `acd172f5556acb7f5e0db23a7d07d5b1f9bb3ece1c233fbda0124f0bada356d4` |

Der Auftrag mit `--vehicle Winter_02 --baseline Serie_01` ergab fünf xCUs, zwei positive Vergleiche und den Ereignishash `ae9869d3c00d0071530d3aaaafee818e8e5a72fd192fcb85cd3ebd9ffa729fc4`. Die App und der separat gestartete Prozess nutzen gemeinsame Domänenlogik. Damit sind weder die Identität einer entscheidenden Person noch Größenordnung, Hardwareverträglichkeit oder Serienreife nachgewiesen. Die moderierte Erprobung mit Fachanwendern steht aus.

### Ausführungsumgebung und Abweichungen

Der [GitHub-Lauf zum Fahrzeugnachweis](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/51899849987) bestätigte 116 Tests in 18 Dateien und alle 33 damaligen Chromium-Fälle mit den normalen Zeitlimits. Der Prüfschritt meldete keine Abhängigkeitsschwachstellen. Die CycloneDX-Ausgabe enthielt 135 Komponenten. Die Veröffentlichung war erfolgreich.

Lokal lief dieselbe Quellfassung aus einer neuen Installation. Sämtliche 116 Tests bestanden mit zwei parallelen Testprozessen und einem lokalen Testzeitbudget von 30 Sekunden. In den ersten beiden Durchläufen überschritten einzelne Tests beim Start der CLI das Fünf-Sekunden-Limit. Im lokalen Browser-Gesamtlauf traten ebenfalls Zeitüberschreitungen auf, unter anderem beim Aufruf der Vorlagen. Die Fahrzeugabläufe bestanden separat. Die beiden lokalen Produktionsverzeichnisse für diese Fassung waren bytegleich. Die Zeitgrenzen im Repository blieben unverändert.

Der zusätzliche Direkteinstieg über `?demo=winter` öffnete in einem frischen Chromium-Profil die Auswahl ohne Arbeitsprojekt. Nach Offline-Neustart ließ sich der geänderte Getriebewert aufrufen. Vor und nach diesem Ablauf fehlte die Datenbank des Arbeitsprojekts. Der zugehörige Test ist Bestandteil der [Auslieferungsprüfung](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml).

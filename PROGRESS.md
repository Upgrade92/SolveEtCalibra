# SolveEtCalibra

**PHASE_4_HARDENING** · Nächster technischer Schritt `P4.35 tests/pilot-exit.test.ts` · Pilotende und Datenrückgabe am synthetischen Beispiel prüfen

**Variante C** · Der [Arbeitsplatz](docs/WORKSPACE.md) und die kompakte Fachansicht teilen sich das aktive Projekt. Die Suche verbindet Editor, Aufträge, Nachweise und Projektkatalog. Der [Tastaturweg](docs/ACCESSIBILITY.md) ist für den Kernablauf geprüft. Native Screenreader und Browserzoom bleiben als Abnahme offen. [Die geführte Änderung](docs/GUIDED_TRACE.md) verbindet `CR-291` mit dem geprüften Pilotarchiv. Das [Lernzentrum](docs/LEARNING_CENTRE.md) bietet sechs Folgen mit englischer Oberfläche sowie Kapitel und Untertitel in DE und EN. Die [Feldprüfung UX.06](docs/FIRST_USE.md) bleibt vorerst zurückgestellt (0 von 5 Sitzungen). Arbeitsauftrag und Moderation sind getrennt verfügbar. Es liegen keine Feldbeobachtungen vor. Der [Produktplan](docs/PRODUCT_ROADMAP.md) ordnet UX.01 bis UX.06, die A2L-Pakete und den Gegenimport im Zielwerkzeug vor der E8-Betriebsprobe P4.34 ein. Unabhängige fachliche Bewertung und betriebliche Abnahme bleiben offen.

**UX.05a · Werkstatt ergänzt** · Durchgängige Navigation, sichtbare Sperrgründe, begründete Review-Ablehnung und ein neues Orion-GT-Beispiel sind vor die Feldprüfung gezogen. [Bedienung](docs/WORKSPACE.md) und [Prüfbericht](docs/VALIDATION.md).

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

- **P4.9a** Vergleichslauf auf Stand 3a23abb. 2.058.112 UTF-8-JSON-Bytes für die Antwort nach einer Einzeländerung bei 10.000 Parametern. Zwei neue Browserprüfungen deckten Projektkopien und 1.500 gleichzeitig gerenderte Befunde auf.

- **P4.9b** 49 Fachtests bestanden. Der Worker liefert typisierte Ausschnitte, verwirft veraltete Vorschauen und übernimmt einen Stand erst nach erfolgreicher Speicherung. Umstellung der Oberfläche und vollständige Typprüfung folgen in P4.9c.

- **P4.9c** Die Oberfläche nutzt das neue Worker-Protokoll. Typprüfung, Build und 16 Browserfälle bestanden, einschließlich der Prüfung auf unerwünschte Projektkopien. Die Freigabelogik und der bestätigte Snapshot-Import blieben erhalten.

- **P4.9d** 53 Fachtests und sieben gezielte Browserfälle bestanden. Eine absichtlich verzögerte Antwort hatte die Tabelle geleert. Die letzte Seite bleibt jetzt sichtbar und während der Abfrage gesperrt. Tests decken zusätzlich 4.096 Tabellenpunkte, 2.048 HEX-Werte, 61 Konflikte und die vollständige gefilterte Druckansicht ab.

- **P4.9** Nach Neuinstallation und Wiederanlauf bestanden 53 Fachtests und 20 Browserfälle. Die Antwort auf eine Änderung bei 10.000 Parametern schrumpfte als UTF-8-JSON von 2.058.112 auf 2.383 Byte. Bei 100.000 Parametern wurden 2.388 Byte gemessen. 60 FPS bleiben offen. Als Nächstes sollen die Laufzeiten der einzelnen Arbeitsschritte getrennt erfasst werden.

- **P4.10a** P4.9 mit Commit 4192bd1 in GitHub Actions 50920321606 erfolgreich geprüft und veröffentlicht. Fünf Messläufe mit 100.000 Parametern ergaben beim Wechsel zurück zur unveränderten Variante 86,1 ms bis zur Worker-Antwort und anschließend 3,2 ms bis zur DOM-Aktualisierung, jeweils im Median.

- **P4.10b** Der Worker hält nur die aktive und die vorherige Auswertung für denselben Projektstand. Jeder erfolgreiche Schreibvorgang verwirft den bisherigen Stand einschließlich Berechtigungen. 55 Fachtests bestanden. Für den Rückwechsel bei 100.000 Parametern fiel die mediane Antwortzeit von 86,1 auf 2,3 ms.

- **P4.10** 55 Fachtests, 20 Browserfälle, strikte Typprüfung, Build und npm audit erfolgreich. Messwerte und Grenzen dokumentiert. Bei 100.000 Parametern dauerte der Rückwechsel im Median 8,7 ms bis zum folgenden Animationscallback. Nächster Schritt ist die Vermeidung doppelter A2L-Verarbeitung bei Vorschau und Übernahme.

- **P4.11a** Der Test erfasste bei Hinzufügen, Migration und neuem Projekt je zwei Aufrufe von parseA2L. Das ausgewählte Schema wird nun einmal erstellt. Replay prüft es erneut. Die Migration klassifiziert bei Bedarf und liefert höchstens 50 Einträge pro Abruf. 59 Fachtests und der Build bestanden.

- **P4.11** P4.10 wurde in GitHub Actions 50921168405 erfolgreich veröffentlicht. P4.11 bestand 59 Fachtests und 20 Browserfälle einschließlich Wiederherstellung. Bei 100.000 Parametern sank die kombinierte Antwortzeit für Vorschau und Übernahme im Median von 539,6 auf 417,9 ms. Nächster Schritt ist die Messung von Speicherbedarf und Wiederanlauf bei langen Journalen.

- **P4.12a** Öffentliche AVL-Produktbeschreibung mit dem lokalen Stand abgeglichen. Die Roadmap priorisiert Projektübersicht, revisionsgenauen Vergleich und eine eigenständige Datenprüfung für CI. Der bestehende Wiederanlauftest wird um lange Historien und viele Varianten erweitert.

- **P4.12** Bei 200 Varianten und bis zu 1.408 Ereignissen waren alle sechs Exporte nach Offline-Neustart bytegleich. Mediane des Neustarts lagen bei 910 und 1.387 ms. Heap-Werte und Grenzen stehen im Prüfbericht.

- **P4.13** Projektübersicht mit Filtern, direktem Einstieg in Prüfung und Kalibrierdaten sowie seitenweiser Übertragung ergänzt. 63 Tests und der neue Browserfall bestanden. Bei 200 Varianten mit 1.408 Ereignissen dauerte der erste Aufruf offline im Median 147,9 ms.

- **P4.14a** Schreibgeschützter Worker-Vergleich für zwei Revisionen derselben xCU, Schema- und Metadatenänderungen, kompakten Seitenabruf und CSV mit SHA-256 ergänzt. Fünf neue Fälle zunächst rot, danach 68 Tests und die Typprüfung grün.

- **P4.14** Ansicht Vergleich mit Historienwahl, Richtungswechsel, Metadaten-Details und gefiltertem CSV samt separater SHA-256-Datei fertiggestellt. Der neue Playwright-Test prüft die heruntergeladenen Bytes und die unveränderte aktive Variante. Darstellung bei 390, 810, 1.024 und 1.440 Pixeln kontrolliert.

- **P4.15a** Neues Kommando check:project spielt das gesamte Journal nach und prüft auf Wunsch eine bestimmte Variante oder verlangt eine protokollierte Freigabe. Die fünf Prozess-Tests prüfen die Exitcodes 0, 1 und 2 einschließlich Manipulation, fehlerhafter Eingaben und Freigabezustand. 73 Tests bestanden.

- **P4.15** Projektprüfung für lokale Pipelines, Vergleich und Dashboards dokumentiert. Vollständiger Lauf mit 73 Vitest- und 22 Browserfällen, Typprüfung, Build, SBOM, Format- und Dokumentenprüfung bestanden. npm audit meldete keine Schwachstellen.

- **P4.16a** Der Worker prüft alle aktiven Parameter gegen eine gewählte Vergleichsgruppe. Er zählt jeden Referenzhash einmal und erklärt ausgeschlossene Werte. Die IQR-Prüfung benötigt vier nutzbare Referenzen und beeinflusst die Freigabe nicht. 77 Tests bestanden.

- **P4.16** Unter Vergleich zeigt die Variantenprüfung Werte, Quartile, Vergleichsbereich und Ausschlussgründe der ausgewählten Referenzstände. Die beiden Vergleichs-Browserfälle bestanden. Offline-Prüfung mit 200 Varianten und bis zu 1.408 Ereignissen sechsmal mit bytegleichem JSON-Export abgeschlossen.

- **P4.16b** Frische Installation aus Lockdatei mit 77 Vitest- und 23 Browserfällen, Build, Formatprüfung, SBOM, npm audit und Dokumentenabgleich bestanden. Gruppenprüfung mit 198 Referenzständen und 179 nutzbaren Leerlaufwerten reproduziert. Nächster Schritt sind Vorlagen mit Herkunft und Übernahmevorschau.

- **P4.17a** Fünf neue Tests für Vorlagen zuerst rot, danach mit Typprüfung grün. Vorlagen binden den tatsächlichen Quellzweig, die Revision und die Auswahl. Schutzmerkmale, Schema, Grenzen und Rechte werden bei der Übernahme geprüft. JSON und SQLite bleiben rücklesbar.

- **P4.17b** Vier neue Sitzungsfälle zuerst rot, jetzt einschließlich Typprüfung grün. Die Vorschau zeigt je zwölf Parameter. Nicht sichtbare Sperren verhindern die Übernahme. Die Bestätigung bindet Rolle, Auswahl, Ziel, Projektstand und Vorlagenhash. Direkte Übernahme ohne Vorschau wird abgewiesen.

- **P4.17c** Der Verwendungsnachweis folgt pro Parameter der letzten tatsächlichen Übernahme. Er zeigt Anwendungen, aktuell wirksame Varianten und feste Fahrzeugstände. Der JSON-Nachweis enthält die Zuordnung aller betroffenen Schlüssel mit Prüfsumme. Alle 13 neuen Kern- und Sitzungstests bestanden.

- **P4.17d** Die Vorlagenbibliothek bietet Suche, Versionen, Vorschau und einen JSON-Nachweis. Vier Browserfälle prüfen unter anderem Offlinebetrieb, Rollenwechsel, Auswahl auf Folgeseiten, den bytegleichen Rundlauf des bisherigen Orion-GT-Projekts und den Weg bis zum Fahrzeug. Die neue Demo enthält Kaltstart v1.

- **P4.17** Vorlagen von der Quellrevision bis zum Fahrzeugstand dokumentiert. Frische Installation, 91 Vitest- und 27 Browserfälle, Typprüfung, Formatprüfung, reproduzierbarer Build, Stückliste, npm audit und Dokumentenabgleich bestanden. Offline-Kontrolllauf mit 200 Varianten und 1.408 Ereignissen bestätigte den bytegleichen Export. Als Nächstes folgen Aufgaben, Zuständigkeiten und Prüfschritte.

- **P4.17e** Den konkurrierenden Erststart mit zwei Tabs reproduziert. Speicherwahl und Erstanlage erfolgen unter derselben Web-Lock-Sperre. Beide Tabs starten, echte veraltete Schreibzugriffe bleiben blockiert. Alle drei gezielten Browserfälle einschließlich IndexedDB bestanden.

- **P4.18a** Fünf neue Domänenfälle zuerst rot, jetzt einschließlich Typprüfung grün. Zuständigkeit verlangt Rechte für die ganze Funktionsgruppe. Prüfung bindet die eingereichte Revision. Eskalation, Neuzuweisung und Abbruch bleiben nachvollziehbar. Aufgaben erzeugen weder Kalibrierrevisionen noch Freigaben.

- **P4.18b** Drei zusätzliche Worker-Fälle bestanden. Aufgaben lassen sich je Variante und projektweit durchsuchen. Verantwortliche, Prüfstelle und Eskalationsbearbeiter sehen die ihnen zugeordneten Schritte. Der Verlauf zeigt Akteur, Begründung und zugehörigen Stand. Fehler beim Speichern verändern den Aufgabenstand nicht.

- **P4.18c** Aufgabenliste und Verlauf sind in der Oberfläche verfügbar. Der direkte Weg zu den Parametern der Gruppe und zurück behält die Aufgabenauswahl. Neun Fach- und Worker-Fälle sowie beide Browserabläufe mit Eskalation, Rückgabe, erneuter Einreichung und Offline-Neustart bestanden.

- **P4.18** Aufgaben, Zuständigkeiten und Prüfschritte dokumentiert. Frische Installation, 100 Vitest- und 30 Browserfälle, Typprüfung, Formatprüfung, bytegleicher Build, Stückliste, npm audit und Dokumentenabgleich bestanden. Als Nächstes folgt die getrennte Verwaltung mehrerer lokaler Projekte mit expliziter Sicherung.

- **P4.18d** Neue Versionen aktivieren sich nach vollständiger Installation für nachfolgende Seitenaufrufe. Der Updatehinweis lädt keine offenen Tabs neu. Der Browserfall mit zwei Ausgaben, altem Entwurf und Offline-Aufruf der neuen Anwendung lief dreimal erfolgreich.

- **P4.18e** Aktualisierung bei offenen Tabs dokumentiert. Sauberer Build und lokale Ausgabe sind bytegleich. Alle 100 Vitest- und 31 Browserfälle, Formatprüfung, Typprüfung, SBOM, npm audit und Dokumentenabgleich bestanden. Die neue Anwendung lässt offene Entwürfe im bisherigen Tab stehen.

- **E1.0** 18 Fehlerbilder und sieben Etappen aus Primärquellen und eigenem Befund. Ausgangsbaum nach Sitzungswechsel aus GitHub wiederhergestellt und geprüft. P4.19 folgt in E2.

- **E1.1** Acht neue Tests zunächst rot, danach 17 von 17 inklusive Integration bestanden. Engine und Vorprüfung verwenden dieselbe Regel. Altstände bleiben lesbar.

- **E1.2** Die zwölf Fahrzeugfälle belegen den Originalnamen, Datenstand und die damalige Freigabe. Bei späterer Änderung, neuem Review, Umbenennung und Wiederherstellung aus JSON oder SQLite bleibt der Nachweis bytegleich.

- **E1.3** Sieben CLI-Fälle und Typprüfung bestanden. Vollständiges Replay, bytegenauer Vergleich, Gegenproben mit anderer Referenz, verändertem Byte und beschädigtem Journal.

- **E1.4a** 14 Fahrzeugfälle und Typprüfung bestanden. Fünf xCUs, zwei geänderte Revisionen, ein Wechsel mit Prüfpflicht. Der Worker trennt Beispiel und Arbeitsprojekt bei Vergleich, Download und Dateiprüfung.

- **E1.4b** Beide neuen Chromium-Fälle bestanden. Der Winterversuch lässt das Arbeitsprojekt bytegleich, die Datei funktioniert offline und im CLI. Der historische Vergleich verwendet die damals gebundenen Revisionen. Prozentdifferenzen sind in Prozentpunkten angegeben. Der Vorlagentest benötigt eine Wiederholung nach einem Startzeitlimit.

- **E1.4c** Wertvergleich, Bedienweg, CLI, Format und Prüfgrenzen dokumentiert. Vorlagentest mit unverändertem Zeitlimit einzeln bestanden. Alle acht Invarianten, Dokumentlinks und DDL geprüft.

- **E1.4d** Der Aufruf mit ?demo=winter erzeugt nur das synthetische Fahrzeug. Eigener Browserfall mit leerem Profil und Offline-Neustart bestanden. Kein Öffnen der Projektdatenbank, keine globale Projektübertragung. Produktionsbuild und Typprüfung bestanden.

- **E1.5** E1 abgeschlossen. CI für den Fahrzeugnachweis mit 116 Tests und 33 Browserfällen grün. Der zusätzliche Direkteinstieg bestand seinen separaten Offline-Test. Prüfsummen, lokale Zeitüberschreitungen und Einsatzgrenzen im Prüfbericht. E2 beginnt mit P4.19.

- **P4.19a** Fünf neue Tests zuerst rot, jetzt einschließlich Typprüfung grün. 100 abwechselnde Öffnungen mit identischen Zweignamen und echten SQLite-Bytes im Speichermodell. 0 Zuordnungsfehler. Veraltete Schreibvorgänge, ungültige Einträge, Abbruch und Speicherfehler abgefangen.

- **P4.19b** Vier neue Sitzungsfälle zuerst rot, jetzt 28 Speicher-, Worker- und Beispielprüfungen einschließlich Typprüfung bestanden. Kopie, geprüfte Sicherung und neues A2L-Projekt wechseln die laufende Sitzung nicht. Das Beispiel erhält keinen Projektzugriff.

- **P4.19c** Projektmenü, getrennte Ablage, Wiederherstellung und Wechsel im Browser. Alle acht neuen Browserfälle in Einzelläufen bestanden. 100 abwechselnde Offline-Starts des Workers mit korrekter Zuordnung. Transaktionsabbruch und simulierte Speicherknappheit hinterließen keinen halben Eintrag. Bei fehlendem Stammprojekt bleiben weitere Projekte erreichbar.

- **P4.19d** Bedienweg, Datenmodell, Architektur und Testplan aktualisiert. Der Wechsel vom vorherigen Produktionspaket zu E2 erhielt in beiden Speicherarten den bearbeiteten Stammstand bytegleich. Die Prüfung aller acht Invarianten, der Dokumentlinks und der DDL war erfolgreich.

- **P4.19e** Neunter neuer Browserfall zuerst rot, jetzt bestanden. Nach simuliertem Dateischaden wurde die veränderte Sicherung abgewiesen. Die intakte Datei öffnete unter neuer ID und ließ sich bytegleich exportieren. Das beschädigte Stammabbild blieb unverändert.

- **P4.19** E2 lokal umgesetzt. 126 Fach- und Integrationstests, neun neue Browserfälle in Einzelläufen, beide Speicherarten im Versionswechsel, identische Produktionspakete, Format, Typprüfung, SBOM, npm audit und Dokumentabgleich geprüft. Aufrufzeitlimits im lokalen Vorlagentest im Prüfbericht erfasst. Der GitHub-Workflow prüft den vollständigen Stand vor Veröffentlichung. E3 startet mit synthetischen Regeltests.

- **P4.19f** GitHub Actions 51932269186 bestätigte für 86324d8 alle 126 Vitest- und 43 Browserfälle sowie das Pages-Deployment. Die fünf lokalen Zeitüberschreitungen wurden mit unveränderten Limits am finalen Build erfolgreich nachgeprüft. Der Prüfbericht enthält den Link zum vollständigen Nachweis.

- **P4.19g** Das Live-Testprofil meldete ein fehlendes Stammprojekt. Für diesen Zustand stehen jetzt eine explizite Neuanlage des synthetischen Beispiels mit separater ID und der Winterversuch ohne Projektspeicher zur Verfügung. 4 von 4 Wiederanlauffällen, Typprüfung, Build und SBOM lokal bestanden. Ein verlorener Stand wird niemals stillschweigend neu angelegt.

- **P4.19-IP** Für neue Stände AGPL-3.0-only, Hinweise im Build, kommerzielle Option unter Rechtevorbehalt. Lokaler E5-Umfang und separate Enterprise-Repositories abgegrenzt. E3 bis E8 mit Abnahme- und Stoppbedingungen geplant. Dokumentlinks, DDL und Invarianten abgeglichen.

- **E4.5a** Vier WebM-Filme mit zusammen 50 Kapiteln aus isolierten Playwright-Profilen erzeugt. Fachliche Endzustände und Laufzeiten geprüft. Einstieg, Schrittfolge und Offline-Lesefassung integriert. Sechs neue Browserfälle im Einzellauf bestanden. E3 bleibt das nächste fachliche Arbeitspaket.

- **E4.5b** 128 von 128 Vitest-Fällen mit Standardlimits bei begrenzter lokaler Parallelität. 49 von 50 Playwright-Fällen direkt bestanden, der Vorlagentest im unveränderten Nachlauf. Lokale Zeitüberschreitungen in docs/VALIDATION.md dokumentiert. Frische Installation, bytegleicher Build, SBOM, npm audit, Prettier, Dokumentprüfung und Sichtproben der 50 Kapitel bestanden. Die fachliche Erprobung bleibt offen. Nächster Schritt ist der E3-Regelkorpus.

- **E4.5c** [GitHub Actions 51966359045](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/51966359045) bestätigte für 66ecd93 alle 128 Vitest- und 50 Playwright-Fälle auf Anhieb. SBOM geprüft, npm audit ohne gemeldeten Fund. GitHub Pages veröffentlichte die [vier Anleitungen](https://upgrade92.github.io/SolveEtCalibra/?film=01). Die Anwenderabnahme bleibt offen.

- **I18N.1** DE und EN für Werkstatt, Dialoge, Winterversuch, Audit, Druck und 50 Kapitel der vier Videoanleitungen. [Englischer Einstieg](README.en.md). Sprachwahl per URL und lokalem Speicher. Eingaben, Projekt-JSON und Manifest bleiben beim Wechsel erhalten. 133 Vitest-Fälle, Build und 55 unterschiedliche Browserfälle über die lokalen Läufe bestanden. [Prüfprotokoll mit Nachläufen](docs/VALIDATION.md). Nächster Schritt bleibt P4.20 – E3 Integrationsregeln.

- **P4.20** E3 · [Integrationsregeln](docs/INTEGRATION_RULES.md) mit versionierter Sollstückliste, Markt, Hardware, Softwarebeleg, RXSWIN, Abhängigkeiten und Ausschlüssen. Die Prüfstelle bindet das Modell. Vorprüfung, Speichern und Replay prüfen dieselben Regeln. Manifest v2 und CLI mit optional vorgegebenem Modellhash, historische Belege bleiben reproduzierbar. Orion-Beispiel und Bedienung in DE und EN. Lokal 156 Vitest- und 56 unterschiedliche Browserfälle bestanden, davon ein Vergleichstest im Nachlauf. Sechs Browserfälle am aufgeteilten Build erneut bestanden. [Prüfbericht](docs/VALIDATION.md). Als Nächstes folgt E4 mit den Grenzfällen für A2L-Achsen und verbale Umrechnungstabellen.

- **P4.21** E4 · [Austauschprofil 1](docs/EXCHANGE_PROFILE.md) mit festen und gemeinsamen A2L-Achsen, COMPU_VTAB und COMPU_VTAB_RANGE, SEC-CDFX/1 sowie geprüften HEX- und S-Record-Kopien. Beispiele und Bedienung in DE und EN. [Prüfbericht](docs/VALIDATION.md) mit 210 Vitest- und 58 Browserfällen sowie separatem Adressvergleich über GNU Binutils und Python. Der externe Gegenimport im vorgesehenen Zielwerkzeug bleibt offen. P4.22 beginnt mit dem lokalen E5-Testkorpus für mindestens 200 Varianten.

- **P4.22** E5 · [Lokale Variantenserien](docs/VARIANT_SERIES.md) mit versionierten Regeln, Wirkungsanalyse, 200 Zielen, gemeinsamer Buchung und Rückspiel. Pflichtberichte mit SHA-256, Revisionsbindung, Ablauf und Widerruf bis zum historischen Fahrzeugmanifest. DE und EN, 228 Tests, Build, 60 Browserfälle, beide E5-Abläufe nach Korrektur der Regelauswahl erneut bestanden. [Prüfprotokoll](docs/VALIDATION.md). Weiter mit dem öffentlichen E6-Datenvertrag und synthetischen Beispielen. Der Dienst bleibt privat.

- **P4.23** E6 · [Öffentlicher API-Vertrag 1.0.0](docs/ENTERPRISE_CONTRACT.md) mit fünf REST-Pfaden, zwölf synthetischen Beispielen und acht interaktiven Schritten auf Deutsch und Englisch. Die Prüfungen decken Antwortverlust, ID-Kollision, Versionskonflikt, Mandantenbezug und Bindung der Freigabe ab. 264 Tests einschließlich 36 Vertragsfällen, Build, zweiter Leser und 62 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Weiter mit dem Abgleich synthetischer Antwortfolgen. Der private Betreiberbetrieb und echte Signaturprüfungen stehen aus.

- **P4.24** E6 · [Antwortfolgen prüfen](docs/ENTERPRISE_CONFORMANCE.md) für 18 Schritte über zwei Mandanten und zwei Standorte. Die zweisprachige Offline-Ansicht und die lokale CLI erkennen Abweichungen bei Wiederholungen, Konflikten, Berechtigungen und Freigabebelegen. 300 Tests einschließlich 72 Vertragsfällen, Build, zweiter Leser und 64 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Als Nächstes folgt der synthetische Abgleich vor und nach einer Unterbrechung. Echte Betriebsnachweise bleiben offen.

- **P4.25** E6 · [Wiederanlauf und Rücksicherung](docs/ENTERPRISE_RECOVERY.md) mit 18 Antworten und vier synthetischen Zustandsauszügen. Die zweisprachige Offline-Ansicht und die CLI prüfen getrennte Mandanten, einmalige Buchung, gespeicherte Konflikte und Challenge-Verbrauch. Alle 165 gezielten Änderungen an den Auszügen wurden am richtigen Zeitpunkt erkannt. 335 Tests einschließlich 107 Vertragsfällen, Build, zweiter Leser und 66 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Die echte Rücksicherung im Betreiberumfeld bleibt offen. Der nächste öffentliche Schritt ist der E7-Ereignisvertrag für ALM-Brücken.

- **P4.26** E7 · [Ereignisvertrag für ALM-Brücken](docs/ALM_EVENTS.md) für Orion GT. Die deutsch- und englischsprachige Offline-Ansicht und die CLI prüfen sieben synthetische Zustellungen, vier Statuswechsel und drei Wiederholungen. Alle acht Fehlerfälle stoppten an der erwarteten Meldung. Der gemeinsame E6- und E7-Dateileser erkennt auf Ganzzahlen gerundete Bruchteile. 378 Tests einschließlich 150 Vertragsfällen, Build, zweiter Leser und 69 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Reale Webhooks und die Abnahme mit Jira und Codebeamer bleiben privat. Weiter mit dem Rundlauf für Kalibrierdaten.

- **P4.27** E7 · [Rundlauf für Kalibrierdaten](docs/EXCHANGE_ROUNDTRIP.md) mit der tatsächlichen CDFX-Übergabe der Werkstatt, versionierter Zuordnung und separatem synthetischem Rückimport. Alle elf Zellen und 20 Speicherbytes geprüft. Die DE/EN-Ansicht und die CLI erkennen auch eine Änderung des Rohwerts bei gleichem Tabellentext. 409 Tests einschließlich 181 Vertragsfällen, Build, zweiter Leser und 72 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Reale Gegenimporte in INCA und CANape bleiben offen. Weiter mit dem Nachweisindex für Tool-Qualifizierung und SUMS.

- **P4.28** E7 · [Nachweisindex für Tool-Qualifizierung und SUMS](docs/QUALIFICATION_EVIDENCE.md) mit fünf Pflichtverweisen. Die zweisprachige Offline-Ansicht und die CLI zeigen bei einem simulierten Widerruf, welche Folgebelege betroffen sind. Für zehn Fälle stimmten alle 20 Berichte überein. 434 Tests einschließlich 206 Vertragsfällen, Build, zweiter Leser und 76 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Die Prüfung bestätigt ausschließlich die Vollständigkeit des synthetischen Index. Weiter mit einem Auftrag und zwei Fahrzeugständen.

- **P4.29** E7 · [Ein Auftrag, zwei Fahrzeugstände](docs/CHANGE_TRACE.md) verbindet CR-291 mit Build, A2L, Delta, CDFX-Rückimport, Prüfstand, Stückliste und historischer Entscheidung. Eine Änderung von EgrLimit stoppt die Zuordnung. Der Widerruf von BENCH-02 betrifft B und C. A bleibt auf Serie_01. 471 Tests einschließlich 243 Vertragsfällen, Build, zweiter Leser und 81 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Der reale Zielwerkzeugvergleich steht aus. Weiter mit den sechs Prüffallpaaren für den Pilotversuch.

- **P4.30** E7 · [Sechs Prüffallpaare](docs/PILOT_CASES.md) mit festen, ausgeglichenen Abläufen für zwei Teams. Die Offline-Übung zeigt Sollbefunde erst nach zwei passenden Abgaben. Eine falsche Bestätigung oder ein Abbruch sperrt den Zeitvergleich. 504 Tests einschließlich 276 Vertragsfällen, Build, zweiter Leser und 85 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Eigene Originalfälle, unabhängige Durchführung und Zeitmessung des Kundenablaufs stehen aus. Als Nächstes sind Qualifizierungsvorlagen für den Pilotfall vorgeschlagen.

- **P4.31** E7 · [Qualifizierungsvorlagen für den Pilotfall](docs/QUALIFICATION_KIT.md) verbinden sieben Anforderungen mit Fehlwirkungen, Kontrollen, Gegenproben und versionierten Belegen für `CR-291`. Die zweisprachige Vorlage, die Beispiele und der lokale Prüfer unterscheiden die Vollständigkeit des Pakets von einer unabhängigen Bewertung. 546 Tests einschließlich 318 Vertragsfällen, Build, zweiter Leser und 91 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Als Nächstes ist der synthetische Abnahmebogen für die Pilotübergabe in E8 vorgeschlagen.

- **P4.32** E8 · Der [Abnahmebogen für die Pilotübergabe](docs/PILOT_HANDOFF.md) bindet sechs Pflichtpunkte an `CR-291`. Ein offener Vorgang sperrt auch bei 6/6. Zeitüberschreitungen und der falsche Sicherungsstand werden getrennt erkannt. 587 Tests einschließlich 359 Vertragsfällen, Build, zweiter Leser und 97 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Das Beispiel erteilt keine Betriebsfreigabe. Als Nächstes ist die Rückgabe und Prüfung eines synthetischen Pilotarchivs vorgeschlagen.

- **P4.33** E8 · Das [Pilotarchiv](docs/PILOT_ARCHIVE.md) verbindet zwölf Dateien mit dem Auftrag `CR-291`. Eine zweite Sitzung wiederholt die Übergabe offline. Auch bei 12/12 und 6/6 bleibt eine offene Abweichung sichtbar. 132 vertauschte Berichte und 132 unpassende Prüfwerte erkannt. 616 Tests einschließlich 388 Vertragsfällen, Build, zweiter Leser und 103 Browserfälle bestanden. [Prüfprotokoll](docs/VALIDATION.md). Als Nächstes ist eine synthetische Betriebsprobe mit Rücknahme eines fehlgeschlagenen Updates vorgeschlagen.

- **UX.01** Der neue [Arbeitsplatz](docs/WORKSPACE.md) zeigt Projekt, Variante, Steuergerät, offene Aufgaben und die jüngsten Journaleinträge. Sechs Bereiche führen zur Fachansicht oder zu getrennten Beispielen. Das Pilotarchiv ist direkt erreichbar. Die Rückkehr in den Editor erhält den laufenden Entwurf im Tab bei gleichem Bearbeitungskontext. Direkte Projektlinks, `?view=editor` und alle Übungsrouten bleiben erhalten. [Tests](tests/workspace-home.test.ts) · [Browserabläufe](e2e/workspace-home.spec.ts) · [Prüfprotokoll](docs/VALIDATION.md).

- **UX.02** Die [übergreifende Suche](docs/WORKSPACE.md#werkstatt-durchsuchen) öffnet gezielt Parameter, Aufträge und Belege. Die Rückkehr erhält laufende Eingaben. Katalogangaben anderer Projekte und synthetische Beispiele bleiben getrennt. Der gezielte Belegaufruf und sein Ausdruck verwenden den vollständigen Ereignishash. [Modultests](tests/workspace-search.test.ts) · [Browserfälle](e2e/workspace-search.spec.ts) · [Prüfprotokoll](docs/VALIDATION.md).

- **UX.03** [Zugänglichkeit](docs/ACCESSIBILITY.md) · Der Fokus führt von der Suche zum ausgewählten Parameter und aus Dialogen oder weiteren Suchsprüngen zurück zur Eingabe. Projekt und Trefferzahl, physikalischer Bereich und Eingabefehler sind für Hilfsmittel zugänglich. Sieben neue [Browserfälle](e2e/accessibility.spec.ts) und manuelle Prüfungen mit Guidepup decken den Kernweg ab. Der [Prüfbericht](docs/VALIDATION.md) grenzt die Ergebnisse von der offenen nativen Abnahme ab.

- **UX.04** [Vom Auftrag zum Pilotarchiv](docs/GUIDED_TRACE.md) · Acht Schritte zeigen den geprüften Kaltstartauftrag in DE und EN. Die falsche CDFX-Datei sperrt den weiteren Weg. Die Rückwärtssuche trennt A von B und C. Die damalige Entscheidung bleibt nach dem Widerruf von `BENCH-02` nachvollziehbar. Die Archivprüfung lässt die Nachprüfung offen. [Modultests](tests/guided-trace.test.ts) · [Browserfälle](e2e/guided-trace.spec.ts) · [Prüfprotokoll](docs/VALIDATION.md).

- **UX.05** [Lernzentrum](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) · Sechs englische Folgen mit 69 zweisprachigen Kapiteln. Erst die Wahl einer Folge zum Abspielen oder Speichern lädt das Video. Kapitel, Untertitel, Offline-Kopien und Wiedergabe sind getrennt bedienbar. Die vier ursprünglichen Links bleiben gültig. [Modultests](tests/learning-centre.test.ts) · [Browserfälle](e2e/learning-centre.spec.ts) · [Aufnahme](docs/demos/README.md) · [Prüfprotokoll](docs/VALIDATION.md).

- **UX.05a** [Werkstatt und Orion GT](docs/WORKSPACE.md#das-neue-beispiel-öffnen) · Der Wechsel in die Kalibrierung, zu den Aufgaben oder zur Prüfung erhält die gruppierte Navigation. Die Prüfstelle kann ein Review mit Begründung ablehnen. Der neue Beispieldatensatz enthält 32 Motorwerte, sechs Getriebewerte und vier Aufgaben. Bestehende Projekte bleiben unverändert. [Modultests](tests/workshop.test.ts) · [Browserfälle](e2e/workshop.spec.ts).

- **UX.06 · Technik vorbereitet, Feldprüfung offen** [Arbeitsauftrag](https://upgrade92.github.io/SolveEtCalibra/?first-use=task&lang=de) und [Moderation](https://upgrade92.github.io/SolveEtCalibra/?first-use=observe&lang=de) · Zweisprachige Erfassung für `CR-291` mit Zeitmarken, separatem Probelauf, lokaler Sicherung und Auswertung per `check:first-use`. [Anleitung](docs/FIRST_USE.md) · [Modultests](tests/first-use.test.ts) · [Browserfälle](e2e/first-use.spec.ts) · [Prüfprotokoll](docs/VALIDATION.md).

- **A2L.01 · [A2L aus mehreren Dateien](docs/A2L_INCLUDES.md)** · Lokales `/include` mit Wahl von Hauptdatei und Modul, Vorschau, SHA-256, Quellorten und Originaldownload. [Vier Dateien](examples/a2l) ergeben dieselben elf Parameter und 20 Kalibrierbytes wie die E4-Einzeldatei. [Parser](tests/a2l-includes.test.ts) · [Wiederherstellung](tests/a2l-project.test.ts) · [Browserfälle](e2e/a2l-includes.spec.ts) · [Prüfprotokoll](docs/VALIDATION.md). E7.1 mit freigegebenen Daten und echtem Zielwerkzeug bleibt offen.

- **A2L.02 · [Eingebettete Achsen](docs/A2L_STD_AXIS.md)** · Direkte `STD_AXIS` für Kennlinien und Kennfelder mit festen Anzahlen, Quellorten, CDFX-Rücklesen, HEX/S19 und Achsenprüfung der Patch-Kopie. [Beispiel](examples/a2l-std) · [Modultests](tests/a2l-std-axis.test.ts) · [Browserfälle](e2e/a2l-std-axis.spec.ts) · [Prüfprotokoll](docs/VALIDATION.md).

- **A2L.03 · [Gemeinsames Speicherwort](docs/A2L_BIT_MASK.md)** · Maskierte Einzelwerte in beiden Bytefolgen. Der Import erhält Restbits im Journal. Beim Patch stammen alle nicht gewählten Bits aus der Zieldatei. Gleiche Adresse und getrennte Rechte bei Lüfter und Heizstufe geprüft. 52 neue Modultests, zwei Browserfälle, externe Gegenrechnung und DE/EN-Beispiel. [Prüfergebnisse](docs/VALIDATION.md). E7.1 und die Feldprüfung UX.06 bleiben offen.

- **A2L.04 · [Dynamische und indirekte Speicherlayouts](docs/A2L_DYNAMIC_LAYOUT.md)** · Die Werkstatt bindet A2L und Parameterabbild in einer Revision. Zwei Kennlinienlängen, statische und kompakte Kennfelder, absolute Zeiger, Reserven, Erhalt fremder Bytes und Wiederanlauf sind mit synthetischen Daten geprüft. [Beispiele](examples/a2l-dynamic) · [Tests](tests/a2l-dynamic-layout.test.ts) · [Browserabläufe](e2e/a2l-dynamic-layout.spec.ts) · [Prüfbericht](docs/VALIDATION.md). E7.1 und UX.06 bleiben offen.

- **A2L.05 · [Formelauswertung](docs/A2L_FORMULA.md)** · Die Werkstatt wertet `FORMULA` in einem begrenzten Interpreter aus. Eine explizite `FORMULA_INV` muss für jeden Code des 8- oder 16-Bit-Ganzzahltyps die Rückprobe bestehen. Fehlende Rückformeln und größere Typen erlauben eine Lesevorschau. 100 neue Tests, drei Browserabläufe und 1.017 unabhängig berechnete Referenzwerte decken Temperatur und Fördermenge ab. [Beispiele](examples/a2l-formula) · [Tests](tests/a2l-formula.test.ts) · [Browserabläufe](e2e/a2l-formula.spec.ts) · [Prüfbericht](docs/VALIDATION.md). Der reale Werkzeugvergleich und die fünf Erstnutzungen bleiben offen.

- **A2L.06 · [Kompatibilitätsbericht](docs/A2L_COMPATIBILITY.md)** · Die lokale Diagnose trennt Objekte und Speicherzellen. Sie vergleicht Originaldateien, Quellzeilen, Einstufungen und Adressen einzeln mit einem unabhängigen Sollbestand. Drei synthetische Fälle ergeben fünf Objekte und 23 Zellen. Bei fehlender Übereinstimmung oder Parserabbruch entfallen Prozentangaben. [Referenzen](examples/a2l-compatibility) · [45 Tests](tests/a2l-compatibility.test.ts) · [Vier Browserabläufe](e2e/a2l-compatibility.spec.ts) · [Gegenprüfung](scripts/check-compatibility.py) · [Prüfbericht](docs/VALIDATION.md). Die Prüfung an freigegebenen Originalen bleibt offen.

- **E7.1a · [Unabhängigen Gegenimport vorbereiten](docs/TOOL_READBACK.md)** · Der [Vergleich](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&readback=1&lang=de) prüft Plan, Originale, Beleg und Rücklesung. Das synthetische Paar zeigt elf passende Zellen und bei vertauschten Achsen zehn von elf. [64 Tests](tests/tool-readback.test.ts) · [Fünf Browserabläufe](e2e/tool-readback.spec.ts) · [Python-Gegenprüfung](scripts/check-readback.py) · [Prüfbericht](docs/VALIDATION.md). Die tatsächliche Rücklesung in der vereinbarten Werkzeugversion steht aus.

- **E7.2a · [Projektübergreifender Prüfplan](docs/EVIDENCE_PLAN.md)** · Die [Prüfansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&plan=1&lang=de) und `npm run check:evidence-plan` prüfen zwei getrennte Projekte und drei Fahrzeugpfade. Gleicher Berichtsname, andere Zuordnung ergibt `CONTEXT`. Die Gegenproben umfassen neu berechnete Prüfsummen bei falschen Werten, vertauschten Achsen und ungültigen Berichten. Der zweite Leser bestätigt die beiden Änderungen und den Weg von jedem Fahrzeug zum Auftrag. `CR-291` bleibt eigenständig reproduzierbar.

- **E7.2b · [Portables Nachweispaket und Widerruf](docs/EVIDENCE_PACKAGE.md)** · Die [Prüfansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&package=1&lang=de) sowie `export:evidence-package` und `check:evidence-package` übertragen zwei Planstände ohne Stammprojekt. Im separaten Offline-Profil stimmt die Historie der drei Freigaben vor und nach `RV-17` überein. Für `BENCH-02` werden zwei Fahrzeuge, ein Auftrag, eine Prüfung und zwei Freigaben zur erneuten Prüfung ausgewiesen. Der unabhängige Leser für den synthetischen Satz bestätigt beide Mengen.

- **E7.2c · [Unabhängige Gegenprüfung](docs/INDEPENDENT_REVIEW.md)** · Die [Prüfansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&review=1&lang=de) und `check:independent-review` gleichen den vorab festgelegten Sollbefund, E7.2b und die Ausgabe des [Python-Lesers](scripts/read-independent.py) ab. 22 Zellen, drei Freigaben und die getrennten Widerrufe RV-17 und RV-16 sind reproduzierbar. Adresse, Betriebspunkt, fehlendes Fahrzeug und doppelte Prüfrolle stoppen. [Tests](tests/independent-review.test.ts) · [Offline-Prüfung](e2e/independent-review.spec.ts) · [Ergebnisse](docs/VALIDATION.md). Die unabhängige fachliche Abnahme bleibt offen.

- **A2L.07 · [Vollabbilder schreibgeschützt prüfen](docs/PARTIAL_IMAGE.md)** · Der [Editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) prüft unter **Import → Vollabbild prüfen** eine A2L und eine bestätigte Segmentkarte gegen HEX oder S-Record. Beide [Orion-Beispiele](examples/partial-image) liefern 14 Zellen. Die 24 Parameterbytes, 24 Fremdbytes und 64 Lücken sind adressgenau bilanziert. Fremde Byteinhalte bleiben außerhalb des Projekts. [Fachtests](tests/partial-image.test.ts) · [Browserabläufe](e2e/partial-image.spec.ts) · [Lasttest](scripts/measure-partial-image.mjs) · [Prüfbericht](docs/VALIDATION.md). Die Prüfung an Originalen bleibt offen.

- **A2L.07b · [Binärabbilder mit expliziter Adresszuordnung](docs/PARTIAL_IMAGE.md#bin-mit-expliziter-zuordnung)** · Der [Editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) ordnet im Lesemodus alle 48 BIN-Bytes aus sieben Blöcken zu. Dateipositionen 37 und 38 ergeben zusammen 300 Nm an `0x00010008`. Alle 14 Zellen und Bereichsbilanzen stimmen mit HEX und S19 überein. Vorab bestätigte Karte, Blockprüfsummen, 32-MiB-Kartenlimit, Offline-Nutzung und [Gegenproben](docs/VALIDATION.md) synthetisch geprüft. Originale und externe Werkzeugrücklesung bleiben offen.

- **E7.1b · [Vollabbild mit unabhängiger Rücklesung abgleichen](docs/IMAGE_READBACK.md)** · Der [Vergleich](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&imageReadback=1&lang=de) prüft HEX, S-Record und BIN gegen einen vorher festgelegten Plan und einen getrennten Beleg. Für `IR-42` bestätigt der zweite Leser alle 14 Zellen. 300 Nm bei der falschen Drehzahl stoppen mit 13 Treffern. DE/EN, eigene lokale Dateien, CLI und [Gegenproben](docs/VALIDATION.md) geprüft. Reale Rücklesung und Feldabnahme bleiben offen.

- **SEO.01 · [Auffindbarkeit der Werkstatt](docs/SEO.md)** · Die [Sitemap](https://upgrade92.github.io/SolveEtCalibra/sitemap.xml) enthält ausschließlich die Startadresse. Die beiden zusätzlichen Seiten und ihre Verlinkungen sind entfernt. Suchmetadaten, JSON-LD, die Vorschau des Arbeitsplatzes und die optionale Google-Bestätigung bleiben erhalten.

- **SEO.01 · Auslieferung** · Die öffentliche Startseite enthält den Bestätigungs-Tag. Die Search Console ist laut Projektinhaber eingerichtet. Die Indexierung ist offen.

- **E7.1c · [Rücklesungen bündeln](docs/READBACK_CORPUS.md)** · Die [Prüfansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&corpus=1&lang=de) und `check:readback-corpus` prüfen für eine konkrete Werkzeugversion alle vereinbarten Originale erneut. Beim synthetischen `RC-31` bestätigen beide Verfahren 31 von 31 Zellen und den Stopp bei einem verschobenen Betriebspunkt mit 30 von 31 Treffern. Feldabnahme offen. [Prüfbericht](docs/VALIDATION.md).

- **UX.07 · [Lernzentrum und Navigation](docs/LEARNING_CENTRE.md)** · 01.01.2027 · Sechs Folgen und vier Kurzvideos mit 119 zweisprachigen Kapiteln in einem Player. Alle zehn Aufnahmen erneuert und einzeln geprüft. Übungen und Prüfungen bleiben im selben Tab. Der [Rückweg](e2e/in-app-navigation.spec.ts) erhält Eingaben und Projektkontext. Die Beobachtung UX.06 bleibt zurückgestellt. Nächster technischer Schritt bleibt P4.34.

- **P4.34 · E8 · [Störung und Rücknahme](docs/PILOT_RUNBOOK.md)** · 01.01.2027 · Für `INC-291` den Startfehler, die Zuständigkeiten und vier Zeitgrenzen mit den Belegen aus `CR-291` verbunden. Sieben Gegenproben, einstellbare Eskalationszeit, zweisprachiger Wiederholungstest in einer frischen Offline-Sitzung, CLI und separater Referenzleser. Kein Betriebszugriff und keine Freigabe. Die Feldprüfung und der reale Gegenimport bleiben offen. [Prüfbericht](docs/VALIDATION.md).

- **[Kommerzielle Linie](docs/PRODUCT_ROADMAP.md#vom-ersten-datensatz-zum-bezahlten-piloten) · Planung** · Kompatibilitätsbericht für drei freigegebene Quellen, unabhängiger Gegenimport, reale Nachweise mit prüfender Stelle und Betreiberübergabe, bezahlter Pilot und Wiederholung beim zweiten Kunden. E7.1 und diese Praxisnachweise bleiben offen. UX.06 ist bei 0 von 5 Feldsitzungen zurückgestellt.

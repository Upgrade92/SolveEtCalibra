# Teststrategie und Rückverfolgung

Jede Zeile benennt genau eine Invariante. Für jede gibt es eine ausführbare Unit-Familie U und eine generative Familie P mit derselben Nummer. Integrations- und Browserfälle sind Abnahmeziele. Der Ausführungsbericht nennt separat die tatsächlich gelaufenen Fälle. Ein bestandener Stichprobentest ist kein allgemeiner mathematischer Beweis.

| Vertrag | Unit | fast-check | Integration | Playwright |
| --- | --- | --- | --- | --- |
| INV-01 | U01 Vorgänger und Manipulation | P01 beliebige Rohwerte und Replay | I01 JSON und SQLite deterministisch, korrupter Import | E01 neu laden und Audit lesen |
| INV-02 | U02 Fremdadresse und fehlendes Schema | P02 Byte-Rundlauf und Defekt | I02 A2L und beide Dateitypen | E02 Import ablehnen |
| INV-03 | U03 gemischte Schreibmenge verweigern | P03 unzugewiesene Werte | I03 Rechte bei Komponentenanwendung | E03 Rolle wechseln |
| INV-04 | U04 drei Merge-Fälle, Pilot | P04 Zweigtausch, Partitionierung | I04 Commit mit Konfliktentscheidung | E04 Zweige zusammenführen |
| INV-05 | U05 Klassen und Adressumzug | P05 Wertübernahme trotz Umzug | I05 Entfernen und Wiedereinführen | E05 Software wechseln |
| INV-06 | U06 Grenzen, Stichprobe, Streuung | P06 beliebige Grenzverletzung | I06 Release mit Befund abweisen | E06 Befund anzeigen |
| INV-07 | U07 Warnung, Ablehnung, Sperre und Freigabe | P07 geänderte geschützte Werte | I07 Prüfpflicht über Nachfolger und Fahrzeug | E07 Rolle wechseln, ablehnen und Korrektur neu prüfen |
| INV-08 | U08 feste Basis, sparsamer Patch | P08 beliebige Änderungsfolgen | I08 verzweigte Historie erneut öffnen | E08 Variante anlegen |

## Arbeitsabläufe zwischen Browser und Worker

[tests/worker.test.ts](../tests/worker.test.ts) prüft Seitenwechsel, unveränderte Reihenfolge, leere Treffer, Vorschauwechsel, Rollenprüfung bei Bestätigung, fehlgeschlagenes Speichern und ungültige Abfragen. Weitere Fälle decken Tabellenumrechnung, HEX-Rundlauf, Klassifikation, mehrseitige Konflikte und vollständigen Audit-Druck ab. Für den Rückwechsel wird die Zahl der neu aufgebauten Auswertungen geprüft. Ein Rechtewechsel ohne neuen Revisionshash, ein dritter Zweig, eine unbekannte Variante, eine fehlgeschlagene Speicherung und ein Projektwechsel prüfen die Grenzen der Wiederverwendung.

[e2e/transfer.spec.ts](../e2e/transfer.spec.ts) misst die Antworten im Browser für einen synthetischen Block mit 10.000 Parametern. Jede beobachtete Antwort beim Öffnen, Importieren, Ändern und Zurückwechseln muss als UTF-8-JSON kleiner als 32 KiB bleiben. Der Test sucht zusätzlich nach dem Quelltextmarker, Journal, Revisions- und Schemasammlungen und dem letzten, unsichtbaren Schlüssel. Diese Grenze gilt für genau diesen Testfall. Bewusst ausgelöste Exporte und Druckansichten haben eigene Tests. Eine gezielt zurückgehaltene Suchanfrage prüft die Reihenfolge der Antworten ohne feste Wartezeit.

Für Hinzufügen, Migration und Projektneuanlage zählt der Test die Aufrufe von `parseA2L` bis zur Übernahme. Erwartet wird je ein Aufruf. Der unabhängige Wiederaufbau aus dem Journal muss den Parser erneut ausführen und dasselbe Projekt ergeben. Abgewiesene Rollen, eine verworfene Vorschau, ein erneuter Versuch nach Speicherfehler und ein Seitenwechsel zwischen Änderungsklassen sind separat abgedeckt.

## Projektweite Analysen und Automatisierung

[Projektübersicht](../tests/overview.test.ts) und [Browserfall](../e2e/overview.spec.ts) prüfen 200 Varianten, gemeinsam genutzte Revisionen, getrennte Befund- und Reviewzahlen, Filter und Aktualisierung nach der Änderung eines Wertes. Die Integrität nach dem Offline-Neustart prüft [history.mjs](../scripts/history.mjs) mit zwei Journallängen und bytegleichem Export.

[Revisionsvergleich](../tests/comparison.test.ts) und [Browserfall](../e2e/comparison.spec.ts) prüfen Basisvererbung, fremde Revisionen und xCUs, Nullen, fehlende Werte, Einheitenwechsel, reine Adressänderung, Seitengrenzen, Vorzeichen bei Tausch, Metadaten und den Hash der gefilterten CSV. Ein schreibgeschützter Testspeicher bricht bei jedem Speicherversuch ab.

[Die Prozess-Tests](../tests/check-project.test.ts) starten Node aus einem temporären Verzeichnis. Sie vergleichen das Ergebnis mit der Projektübersicht, erzwingen beide Freigaberegeln und prüfen die Exitcodes. Ein verändertes Ereignis in einem anderen Zweig muss auch bei gezielter Variantenauswahl zum Abbruch führen. Fehlerausgaben dürfen keine Dateipfade, Kommentare oder Parameterinhalte preisgeben.

[Gruppenprüfung](../tests/peers.test.ts) und [Browserfall](../e2e/peers.spec.ts) prüfen die Quartile an einer bekannten Stichprobe, die Auswahlreihenfolge, die Behandlung gemeinsam genutzter Revisionen und den Ausschluss inkompatibler, fehlender und grenzverletzender Werte. Ein Wechsel von vier auf drei nutzbare Referenzen muss den Hinweis entfernen und zur ausstehenden Wertung führen. Ein Schreibvorgang im Projekt muss die zwischengespeicherte Auswertung verwerfen.

## Vorlagen und Verwendungsnachweis

[Domänentests](../tests/templates.test.ts) prüfen feste Quellen, gemeinsam genutzte Basishashes, Versionen, beide Gültigkeitsbereiche, Konvertierung, Grenzwerte, Schreibrechte und Schutzmerkmale. JSON- und SQLite-Rundläufe müssen die Zuordnung rekonstruieren. Ein Altprojekt darf beim Einlesen keine zusätzlichen Ereignisse erhalten.

[Sitzungstests](../tests/template-session.test.ts) trennen Vorschau und Bestätigung. Sie versuchen eine Übernahme ohne Vorschau, mit geänderter Rolle, mit ungültiger ID und nach einem Speicherfehler. Bei 45 Schlüsseln muss ein fehlendes Recht auf Seite vier schon auf Seite eins die Übernahme blockieren. Eine neue Version darf die Schlüsselauswahl im Worker wiederverwenden.

[Herkunftstests](../tests/template-trace.test.ts) unterscheiden unveränderte und tatsächlich übernommene Werte, spätere manuelle Rückkehr zum gleichen Zahlenwert, Zweige, Merge-Entscheidungen, Migration und historische Fahrzeugmitglieder. [Browserfälle](../e2e/templates.spec.ts) prüfen zusätzlich die Bestätigung mit aktivem Filter, Review, Freigabe und Fahrzeugbündelung, die Prüfsumme des Downloads, Offlinebetrieb auf Mobilbreite, Entwurfsabbruch bei Rollenwechsel und die Auswahl auf einer Folgeseite.

## Aufgaben, Zuständigkeiten und gleichzeitiger Start

[Aufgabentests](../tests/tasks.test.ts) prüfen zulässige Übergänge, fremde Rollen und Zweige, veraltete Aufgabenhashes, fehlende Gruppen, eingeschränkte Einzelrechte, die Rückgabe geänderter Einreichungen und beide Endzustände. Ein Abschluss durch die Prüfstelle muss den separaten Review am geschützten Kalibrierstand offen lassen. JSON und SQLite müssen den Verlauf reproduzieren.

[Worker-Fälle](../tests/task-session.test.ts) prüfen die Rollenfilter, die Aufgabenauswahl auf einer Folgeseite, Anzeige fremder Varianten, Verlauf und Speicherfehler. [Browserfälle](../e2e/tasks.spec.ts) führen über die Funktionsgruppe zum Kalibrierstand und zurück. Sie decken Einreichung, Änderung, Rückgabe und Abschluss sowie Eskalation, Neuzuweisung und den Offline-Neustart ab.

Der [Parallelstart](../e2e/workbench.spec.ts) hält die Speichersperre in einem leeren Browserprofil, bis zwei weitere Tabs auf die Sperre warten. Nach dem Aufheben müssen beide ohne manuelle Wiederholung denselben Ausgangswert anzeigen. Der separate Test konkurrierender Autoren muss den zweiten Schreibversuch auf einen veralteten Stand weiterhin ablehnen.

Der [Aktualisierungstest](../e2e/update.spec.ts) erzeugt eine zweite Ausgabe mit eigenem HTML-Titel und einer zusätzlichen Datei über denselben produktiven Build des Service Workers. Ein temporärer lokaler Server wechselt die Ausgabe bei gleichbleibender Origin und cachebarem HTML. Der ursprüngliche Tab muss den ungespeicherten Kommentar erhalten und den Wechsel melden. Ein neuer Tab muss offline das neue HTML anzeigen. Auf eine ausschließlich in der vorherigen Ausgabe enthaltene Datei muss der alte Tab weiterhin zugreifen können.

## Verfahren und Kriterien

1. Phase 1 legt Tests vor Fachcode fest. Leere Implementierungen müssen an den erwarteten fachlichen Aussagen scheitern. Referenzvektoren unabhängig von den Serialisierern vorgeben. fast-check mit wiederholbarem Seed, mindestens 50 Fällen je Eigenschaft und Ausgabe des verkleinerten Gegenbeispiels bei Fehlern verwenden.
2. In Phase 2 fokussiert Vitest gültige und ungültige Übergänge. Für abgewiesene Befehle unveränderten Stand prüfen. Leere, abgeschnittene, überlappende und übergroße Eingaben, gefährliche Schlüssel, falsche Prüfsummen und ungültige Zahlentypen berücksichtigen. Keine echten Fahrzeuge oder Kundendaten.
3. Integration verwendet echtes SQLite WASM. Gleiche Journalfolge muss zu gleichem JSON und bei identischer SQLite-Version zu gleichem Snapshot führen. Unbekannte Tabellen und abweichende Projektionen ablehnen. Speicherfehler, konkurrierende Tabs und Fallback als eigene Browserfälle vorsehen.
4. Phase 3 testet den Produktionsbuild unter einem Unterpfad. Chromium mit frischem Profil, keine fremden HTTP-Ziele. Mobile Breite, Tastaturbedienung, Offline-Neustart nach Service-Worker-Installation, Export und Wiederherstellung prüfen. Weitere Zielbrowser, große Referenzkorpora und Framezeiten vor Serieneinsatz gesondert qualifizieren.
5. Phase 4 verlangt Typprüfung, grüne Tests, reproduzierbaren Build, CycloneDX-Ausgabe und Bewertung der Dependency-Meldungen. CI darf einen fehlgeschlagenen Prüfschritt nicht als Freigabe werten. Referenzleistungsziel sind 16,7 ms pro Frame bei Interaktion. Für eine belastbare Aussage Hardware, Datenmenge, Frametime-Perzentile, Speicher und Browser dokumentieren.

## Reproduktion

Mit Node 24 und der Lockdatei arbeiten. npm ci, npm test, npm run build und npm run e2e in dieser Reihenfolge ausführen. Für lokale Browserläufe Chromium über Playwright installieren oder PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH setzen. Fehlerfälle werden mit Seed, Pfad, Commit und Browserstand dokumentiert. CI-Artefakte müssen ohne private Kalibrierungen auskommen.

## E1 · Regressionsnachweise für die Fahrzeugfreigabe

| Kontrollpunkt | Ausführbare Gegenprobe |
| --- | --- |
| G01–03 · INV-01, INV-07 | [Zusammenstellung](../tests/vehicles.test.ts) verwendet einen gemeinsam freigegebenen Hash, fremde und doppelte xCUs, unvollständige und gleich große falsche Mengen, einen Rollenwechsel und veraltete Anfragen. Ohne Referenz bleibt die ursprüngliche Semantik erhalten. |
| G04 · INV-01, INV-07, INV-08 | [Manifest](../tests/vehicle-evidence.test.ts) prüft, dass neue Werte und Entscheidungen den alten Nachweis samt Differenzen über beide Sicherungsformate unverändert lassen. Fehlende Entscheidungen und unbekannte Fahrzeuge müssen scheitern. |
| G05 | [CLI](../tests/check-project.test.ts) wird als eigener Prozess mit unbekanntem Fahrzeug, unerlaubter Optionskombination, falscher Referenz, verändertem Byte und Änderung in einem anderen Zweig gestartet. |
| G06 | [Worker](../tests/winter.test.ts) prüft die Trennung von Beispiel- und Arbeitsdaten auch mit gleicher Vergleichsanfrage. [Browser](../e2e/vehicle.spec.ts) prüft Offline-Neustart, sichtbare Sperre trotz aktiver Suche, Freigabe und Folgefahrzeug, geänderte Dateibytes und beide Downloads im echten CLI-Prozess. |

Sollwerte im Winterversuch sind fünf xCUs, zwei geänderte Revisionen, eine Änderung mit Prüfbezug, EgrLimit von 28 % auf 26 % und ShiftUp von 3.200 auf 3.300 rpm. Die Prüfung umfasst keine fachliche Freigabe dieser synthetischen Werte.

Der Direktaufruf über den Vorführlink wird zusätzlich mit leerem Profil und nach Offline-Neustart geprüft. Beide Male muss die IndexedDB-Datenbank des Arbeitsprojekts fehlen. Import, globaler Projektexport und der Name des regulären Beispielprojekts dürfen in der Vorführung nicht auftauchen.

## E2 · Getrennte lokale Arbeitsprojekte

| Prüfebene | Gegenprobe und erwartetes Verhalten |
| --- | --- |
| [Speichermodell](../tests/projects.test.ts) | Zwei verschiedene SQLite-Abbilder mit Zweig Base 100-mal abwechselnd öffnen und jedes Byte vergleichen. Unbekannte ID, fehlendes Abbild, verwaister Eintrag, geänderter Name, doppelter Name, veralteter Hash und fehlgeschlagene Buchung sperren. |
| [Sitzung](../tests/project-session.test.ts) | Eine Kopie behält alle Ereignisse. Eine fehlgeschlagene Sicherungsübernahme darf mit derselben Vorschau wiederholt werden. Nach Erfolg oder Verwerfen sperrt das Ticket. Ein neues A2L-Projekt verlangt Administrator und Kommentar. Die direkte Vorführung darf keine Projektliste anfordern. |
| [Browser](../e2e/projects.spec.ts) | Parallele Tabs, unveröffentlichter Kommentar, zwei gleichnamige Varianten, gezielt veralteter Schreiber und Offline-Neustart. 100 neue Worker nacheinander bei abgeschaltetem Netz starten und über ID, Variante und Rohwert kontrollieren. Fehlende Stammdatei und unbekannte ID dürfen kein anderes Projekt automatisch aktivieren. |
| Wiederherstellung | JSON und SQLite herunterladen, den ursprünglichen Stand ändern, den Import abbrechen und dann separat bestätigen. Das erneut exportierte Ergebnis muss bytegleich sein. [Gezielter Ersatz](../e2e/workbench.spec.ts) bleibt bis zur ausdrücklichen Bestätigung gesperrt. |
| Ohne Sicherung vorführen | Nach Entnahme der Stammdatei stehen der separate Winterversuch und die ausdrückliche Neuanlage von Orion GT zur Verfügung. Beim nächsten Aufruf der Grundadresse muss das Stammprojekt weiterhin als fehlend gemeldet und der neue Stand separat angeboten werden. |
| Einzige lokale Datei beschädigt | Ein frisches Profil verwenden, die Sicherung exportieren und die Stammdatei absichtlich beschädigen. Eine veränderte Sicherung muss scheitern, danach muss die Originaldatei unter neuem Namen und eigener ID starten. Beschädigtes Original und erneuter Export jeweils bytegleich zur eigenen Referenz. |
| Fehler während der Anlage | In einem isolierten Browserprofil nach Anforderung der ersten IndexedDB-Einfügung einen Quotenfehler auslösen. Beim nächsten Versuch beide Einfügungen anfordern und die Transaktion abbrechen. Beide Male den Schlüsselsatz direkt prüfen. Erst ein erfolgreicher dritter Versuch darf genau einen Eintrag sichtbar machen. |

Für die Versionsübernahme zusätzlich das vorherige Produktionspaket in einem temporären Profil öffnen. OPFS und IndexedDB getrennt prüfen. Einen Wert ändern und den SHA-256-Wert des gespeicherten Abbilds bestimmen. Das neue Paket unter derselben Origin laden, den Wert kontrollieren, eine Kopie anlegen und öffnen. Bei beiden Schritten den ursprünglichen Speicherort erneut lesen und die Prüfsumme vergleichen.

## E4.5 · Videoführung und Lizenzstand

- [Katalog und Lizenz](../tests/demos.test.ts) prüfen vier eindeutige Sollpfade, WebM-Kennung, README-Links, Laufzeitfenster, Kapitelabstände, Textlängen und die Lizenzangabe in Paket, Lockdatei und Dokumenten.
- [Aufnahme](demos/README.md) erzeugt die gezeigten Zustände über Playwright. Pro Film gilt ein neuer Kontext. Vor Übernahme müssen die fachlichen Gegenproben und die VP9-, Auflösungs- und Laufzeitprüfung aller vier Filme bestehen. Nach einem geänderten Arbeitsablauf neu aufnehmen.
- [Browserfälle](../e2e/demos.spec.ts) prüfen den gebauten Stand unter dem Pages-Unterpfad. Einstieg ohne Vorabdownload, Entwurf im Ursprungstab, zugänglicher Lizenztext, Wiedergabe und Sprung ins letzte Kapitel jedes Films, Tastatur, 390 Pixel Breite, keine Projektdatenbank in der Hilfe sowie Offline-Text bei fehlendem Video. Der [Updatefall](../e2e/update.spec.ts) prüft weiterhin den Wechsel mit offenem Entwurf.
- Manuell prüfen, ob Fachbegriffe, Zeiger und Werte bei voller Auflösung lesbar sind. Für die Anwenderabnahme gelten die Zielwerte in der [Roadmap](PRODUCT_ROADMAP.md). Eine Browserprüfung allein kann den Lernerfolg nicht belegen.

## I18N.1 · Sprachwechsel vor E3

- [Unit- und Integrationsfälle](../tests/i18n.test.ts) prüfen Vorrang der Sprachwahl, gesperrten Speicher, benannte Platzhalter, Fehlercodes, Rollennamen und die Zuordnung aller 50 Kapitel zu Film und Startsekunde. Die zweisprachige Suche in Orion GT muss denselben Journalinhalt erhalten.
- [Browserfälle](../e2e/i18n.spec.ts) wechseln DE → EN → DE bei offenem Entwurf und im Dialog. Sie prüfen den gespeicherten Wert nach dem Neuladen, dieselbe Projektadresse, einen bestehenden Importfehler, die Auswahl im Winterversuch und die Wiedergabeposition der Videoanleitung. Die englische Druckansicht wird mit dem aktiven Auditfilter geprüft.
- Stopp bei abweichenden Bytes im JSON-Projektexport oder Fahrzeugmanifest, Verlust einer Eingabe, einem geänderten Berechtigungszustand oder einer verschobenen Kapitelzuordnung. Die Tests ersetzen keine fachliche Sprachabnahme.

## E3 · G07 und G08

| Stufe | Unabhängig vorgegebene Erwartungen |
| --- | --- |
| [Regelkorpus](../tests/integration-rules.test.ts) | E1 mit B1 zulässig. E1 mit B2 trotz vorhandener Bremse unzulässig. E2 mit B2 verlangt die Bremse. Bei gleichzeitigem Ausschluss und fehlender Voraussetzung müssen beide Gründe vorliegen. |
| Identität und Beleg | Jeweils fehlende und falsche Hardware, Software, Prüfsumme, RXSWIN und Revision sperren. Typ, Familie, Markt, Pflichtmenge, Fremd- und Doppelbelege, Modellwechsel, Gültigkeitsgrenzen und konkurrierende Attributschreibweisen getrennt prüfen. |
| Replay | Trotz neu berechnetem äußerem Ereignishash geänderte Hardware oder beschädigtes Modell ablehnen. Nach dem Wechsel von v1 auf v2 beide Stände über JSON und SQLite rekonstruieren. Ein früheres Manifest muss bytegleich bleiben. |
| Prüfprozess | Externer CLI-Aufruf mit passender, abweichender und syntaktisch ungültiger Modellprüfsumme. Exitcodes 0, 2 und 1. Keine Artefaktwerte in der Prozessausgabe. |
| [Browser](../e2e/integration-rules.spec.ts) | Manipuliertes Paket abweisen. Als Prüfstelle aktivieren, als Pilot gesperrtes Paar trotz freigegebener Köpfe ablehnen, Sprache wechseln, Istbeleg ersetzen, bei ungültiger Datei sperren und den zulässigen Nachweis offline wieder abrufen. |

Vor einem Fachpiloten bleiben unabhängige Sollentscheidungen der Fahrzeugarchitektur, freigegebene Register und nachvollziehbare Messquellen erforderlich.

## P4.21 · G09 und G10

Die [Sollmatrix](EXCHANGE_PROFILE.md) bindet vorab Speicherreihenfolge, Achsenzuordnung, Skalierung und erwartete Bytes. Alle Prüfungen verwenden synthetische Dateien.

| Prüfpfad | Obligatorische Gegenprobe |
| --- | --- |
| [A2L-Profil](../tests/exchange-profile.test.ts) | Gemeinsame und feste Achsen, zwei Speicherreihenfolgen, Vorwärtsreferenz, Umrechnung und Bereichsgrenzen. Fehlende, mehrdeutige oder widersprüchliche Angaben sperren. Schemawechsel entfernt unpassende Werte. |
| [CDFX](../tests/exchange-cdf.test.ts) | Getrenntes Lesen der physischen XML-Struktur und Implementierungswerte mit Python. Eingriffe in Adressen, Einheiten, Werte, Achsen und Text, abweichendes Schema sowie drohender Metadatenverlust scheitern. Rechte, Begründung und Replay des gemeinsamen Ereignisses prüfen. |
| [HEX und S-Record](../tests/exchange-patch.test.ts) | Fest vorgegebene vollständige Kopien, darunter geteilte Big-Endian-Werte, Segment- und Linearadressen, unveränderte fremde Bytes, Steuerdatensätze und gemischte Zeilenenden. Je Format Prüfsummenfehler, Lücken und Überlappungen zurückweisen. Wiederholung bytegleich. |
| [Browser](../e2e/exchange.spec.ts) | Beispieldownload, Achsenanzeige, eindeutige und mehrdeutige Texte, CDFX-Rückimport, Rollen- und Freigabeweg, Bestätigung und mobile Ausgabe im Offline-Modus. |
| [Separate Referenzprüfung](../scripts/check-exchange.mjs) | `npm run check:exchange` wandelt Originale, Kopien und neu erzeugte Abbilder mit GNU `objcopy` in die jeweils andere Satzfamilie um und prüft alle adressierten Bytes unabhängig. |

Ein bestandener lokaler Lauf belegt die Übereinstimmung innerhalb von Profil 1. Für ein konkretes Werkzeugpaar die Schema- und Werkzeugversionen, das Referenzabbild sowie den unabhängigen Rücklesebericht zusätzlich freigeben.

## P4.22 · G11 bis G13

| Aufbau | Erwartung | Nachweis |
| --- | --- | --- |
| 200 Zielzweige, eine Referenz, eine Komponentenversion | Alle Seiten vor Bestätigung, genau ein Speicherversuch, 200 korrekte Eltern und Werte nach JSON und SQLite. Manipulierte oder gekürzte Gruppen scheitern. | [Serien](../tests/variant-series.test.ts) |
| Einheit, Grenzwert oder fehlendes Gruppenrecht nur am letzten Ziel | Die ganze Serie stoppt. Geänderte Reihenfolge, ausgelassene Variante, veralteter Stand, Ablauf und abgelehnte Speicherung hinterlassen ebenfalls keinen Teilstand. | [Serien](../tests/variant-series.test.ts) |
| Verzweigung, Zusammenführung, Fremd-xCU, begründete Ausnahme, regulierte Quelle | Zielmenge und Reviewpflicht explizit prüfen. Für bekannte Verletzungen, Fehlalarme, übersehene Fälle und zu kleine Stichproben getrennte Sollwerte festlegen. | [Serien](../tests/variant-series.test.ts) |
| Testlauf mit Sollhash, falschem Bezug, unzulässigen Feldern, Fehllauf, Ablösung, Widerruf oder Ablauf | Gültigkeit an der richtigen Revision erzwingen. Nach Änderung keine Übernahme. Alte Fahrzeugbelege bleiben reproduzierbar. | [Berichte](../tests/bench-evidence.test.ts) |
| Browser mit eigenem GT-Projekt und mit Orion GT | Elf Seiten, ausdrückliche Bestätigung, Offline-Neustart, mobile englische Ansicht, Regelanlage, Dateihash, Freigabe und Widerruf. | [Playwright](../e2e/series.spec.ts) |

Der [Beispieldatensatz](VARIANT_SERIES.md) prüft viele Zielzweige mit einer kleinen Komponente. Die Anzahl ist keine Lastzusage für Vollprojekte, viele gleichzeitige Bearbeiter oder das Betreiberumfeld.

## P4.23 · G14 bis G16

| Gegenstand | Aufbau und Soll |
| --- | --- |
| [Schnittstelle](../contracts/e6/openapi.json) | Fünf Pfade mit Operationen, Rechten, Pfadparametern und Antworttypen. Die zwölf Nachrichtenbeispiele gegen die Schemas lesen, jedes Pflichtfeld einzeln entfernen und unzulässige Felder ergänzen. |
| [Orion GT](../tests/enterprise-contract.test.ts) | E3-Projekt mit festem Zeitpunkt erzeugen und erneut einlesen. Projekt-, Modell- und Manifestprüfsumme, Ereignishash und beide Regelentscheidungen gegen die veröffentlichten Werte vergleichen. |
| G14 und G16 | Identische Wiederholung nach Antwortverlust und nach weiterer Version. Bei geänderter Nutzlast, Standortwechsel oder zweitem Urheber unter derselben ID keine neue Buchung. Gleich benannte IDs in zwei Mandanten und zwei Projekten getrennt betrachten. Beide Reihenfolgen konkurrierender Standorte prüfen. |
| G15 | Fehlende Identität, Selbstfreigabe, entzogenes Recht, unpassender Standort, abgelaufene oder verbrauchte Challenge, fehlender Prüfdienst, anderer Stand und abweichende Belegbindung sperren. Der Test setzt den kryptografischen Befund von außen voraus. |
| [Browser](../e2e/enterprise-contract.spec.ts) | Alle acht Schritte mit beiden Nachrichtenseiten, DE und EN, schmale Ansicht, kein Projekt-Worker, keine fachlichen Netzaufrufe, Offline-Download mit Bytevergleich und Erhalt einer offenen Eingabe im ersten Tab. |
| [Zweiter Leser](../scripts/check-openapi.py) | Optional das OpenAPI-Modell mit FastAPI lesen, doppelte Felder, externe oder zyklische Referenzen ablehnen und die Beispiele mit jsonschema gegen die jeweils referenzierten Schemas prüfen. |

`npm run check:contract` isoliert den Vertragslauf. Die öffentliche CI prüft die Definition und die statische Darstellung. Die Betreiberabnahme erfordert zusätzlich erfasste Antworten, echte Signaturen und Ausfallversuche am privaten System.

## P4.24 · Prüfung der gesamten Antwortfolge

| Ebene | Abnahmekriterium |
| --- | --- |
| [G14 und G16](../tests/enterprise-conformance.test.ts) | Zwei Mandanten mit gleichen Kennungen getrennt zählen. Bei einer geänderten Antwort nach dem Versionswechsel, einer falschen Konfliktversion oder einer bestätigten Offline-Überschreibung am ersten Fehler stoppen. Die veränderten Einzelantworten bestehen dabei jeweils die Formprüfung. Zusätzlich jede Antwort mit unveränderter Schrittkennung an allen anderen Positionen einsetzen. Nur eine in Status und Inhalt identische Antwort darf den Lauf bestehen. |
| G15 | Standort, Person, Stand, Regelresultate, Ablauf, einmalige Verwendung und Belegzuordnung über mehrere Antworten verfolgen. Nach Entzug des Freigaberechts die frühere Antwort sperren. Historischen Export und aktuelle Regelprüfung auseinanderhalten. |
| Datei und CLI | Reihenfolge, Vollständigkeit, UTF-8, Feldduplikate einschließlich Escape-Schreibweisen, Version, Größenlimit und fremde Felder prüfen. Exitcodes 0, 1 und 2 unterscheiden. Keine Dateipfade oder Nutzdaten in der Ergebniszeile. |
| [Browser](../e2e/enterprise-conformance.spec.ts) | Für alle sieben Fälle die markierte Position, beide Werte und die heruntergeladene Datei vergleichen. Referenzlauf und veränderte Wiederholung aus den Downloads mit der CLI prüfen. Bei 320 Pixeln offline die Sprache wechseln, einen ungeprüften Schritt per Tastatur öffnen und ohne Projektzugriff zum Vertrag zurückkehren. |
| [Zweiter Leser](../scripts/check-openapi.py) | Unabhängig vom TypeScript-Code den 18 Positionen die erwarteten Operationen zuordnen und die Körper gegen das jeweilige Antwortschema prüfen. |

Der [Prüfplan](../contracts/e6/orion-plan.ts) ist von der Beispieldatei getrennt. `npm run check:contract` enthält die Einzel- und Folgetests sowie die Wiederanlaufprüfung. Nach dem Build laufen die Browserfälle mit `npm run e2e -- e2e/enterprise-conformance.spec.ts`. Für die operative Abnahme sind Vergleichsdaten aus dem tatsächlichen System erforderlich.

## P4.25 · Rücksicherung nach Schritt 9

| Ebene | Abnahmekriterium |
| --- | --- |
| [Vergleich](../tests/enterprise-recovery.test.ts) | Alle vier Auszüge für beide Mandanten in fester Reihenfolge nachweisen. Umordnen der Zeilen zulassen. Fehlende oder fremde Bereiche, Doppelbuchungen und zurückgesetzte Zähler abweisen. Auch identische Lücken in allen Aufnahmen erkennen. |
| Einzeländerungen | Jeden der 107 Werte in den vier Zustandsauszügen einzeln ändern. Jedes der 29 Listenelemente einzeln löschen und einzeln verdoppeln. Für alle 165 Gegenproben muss die erste Abweichung am betroffenen Zeitpunkt liegen. |
| Bindung | Jede der 17 Antwortprüfsummen einzeln ersetzen. Bei unveränderten Antworten genau am betroffenen Zeitpunkt und Mandanten stoppen. Fremde Entscheidungsbelege, verlorene oder mehrfach verbrauchte Challenges sowie neu datierte Konflikte abweisen. |
| Datei und CLI | Beide Dateien separat begrenzen und auf Mehrdeutigkeit prüfen. Die Fehlerklasse zwischen ungültiger Eingabe und Abweichung unterscheiden. Eine gültige Antwortfolge aus einem anderen Challenge-Lauf darf nicht zu den vorhandenen Auszügen passen. |
| [Browser](../e2e/enterprise-recovery.spec.ts) | Für alle sieben Beispiele Referenz und Istwert prüfen. Unveränderte Antworten und die Zustände herunterladen. Referenz und Doppelbuchung über die CLI gegenprüfen. Offline bei 320 Pixeln per Tastatur navigieren, Sprache wechseln und die Auswahl einschließlich offener JSON-Ansicht beibehalten. |
| [Unabhängiger Leser](../scripts/check-openapi.py) | Mit Python die kanonischen Prüfsummen erneut bilden. Pro Mandant, Zeitpunkt und Vorgangsart die Häufigkeiten sowie Versionszähler und Challenge-Verbrauch prüfen. |

Der [synthetische Wiederanlauf](ENTERPRISE_RECOVERY.md) prüft sichtbare Ergebnisse. Der private Nachweis erfordert einen tatsächlichen Ausfall mit getrennt erfassten Belegen aus dem Betrieb.

## P4.26 · Rückverweis und Reihenfolge bei ALM-Ereignissen

| Ebene | Abnahmekriterium |
| --- | --- |
| [Vertrag](../tests/alm-events.test.ts) | Sieben Zustellungen ergeben vier Änderungen und drei Wiederholungen. Bei der späten Wiederholung bestätigt Jira Version 41 und bleibt auf 42. Auch ein späterer Fehler nach beiden Endzuständen muss auffallen. |
| Reihenfolge | Alle sechs zulässigen Anordnungen der beiden geordneten Paare prüfen. In jede Anordnung eine Wiederholung an jeder möglichen Stelle nach ihrer Erstzustellung einfügen. Alle 60 Folgen behalten vier Änderungen und die ursprüngliche Bestätigung. |
| Zuordnung | Mandant, Projekt, Quellvorgang, Revision und jedes Nachweisfeld einzeln ändern. Der historische E6-Export bleibt maßgeblich, auch wenn der aktuelle Import dieselben Hashes trägt. Eine vollständige Umschreibung der Beleg-ID muss ebenfalls scheitern. |
| Abbruch | Kollision, Versionslücke, alte oder doppelt beanspruchte Version, fehlender Endstand, unerlaubte Übergänge und neue Felder zurückweisen. Kein Schritt nach der ersten Abweichung darf als geprüft erscheinen. |
| Datei und CLI | Grenzen, eindeutige Schlüssel, UTF-8 und exakte Versionszahlen prüfen. Das Runden eines Bruchteils auf eine ganze Zahl auch beim Einlesen von E6-Antworten verhindern. Exitcodes 0, 1 und 2 unterscheiden. Keine Dateipfade oder fremden Werte in der Ergebniszeile. |
| [Browser](../e2e/alm-events.spec.ts) | Neun Fälle und Schema herunterladen. Erste Abweichung, betroffene Zeile und beide Werte prüfen. Referenz und verspätete Meldung mit neuer ID über die CLI abgleichen. Offline bei 320 Pixeln Sprache wechseln und die per Tastatur ausgewählte Meldung samt JSON beibehalten. Ungespeicherte Eingabe im Werkstatttab erhalten. |
| [Zweiter Leser](../scripts/check-alm.py) | Mit Python und JSON Schema 2020-12 die sieben Meldungen gegen das Schema, den E6-Export und die separat aufgeschriebenen vier Übergänge prüfen. |

`npm run check:contract` enthält die E6- und E7-Fälle. Für den gezielten Browserlauf nach dem Build `npm run e2e -- e2e/alm-events.spec.ts` verwenden. [Betriebsgrenzen](ALM_EVENTS.md).

## P4.27 · Rundlauf für Kalibrierdaten

| Ebene | Abnahmekriterium |
| --- | --- |
| [E4-Eingaben](../tests/exchange-roundtrip.test.ts) | Aus A2L und HEX die übergebene CDFX bytegleich erzeugen. Auch den [Download aus der Werkstatt](../e2e/exchange.spec.ts) mit der voreingestellten xCU `ECU_02` byteweise vergleichen. Aus den Rückwerten erneut CDFX bilden und mit dem E4-Importer auf dieselben Rohwerte und dieselbe Prüfsumme zurückführen. |
| Zuordnung | Elf eindeutige Schlüssel und Ziele. Geänderte Reihenfolge oder JSON-Formatierung akzeptieren und den neuen Dateihash ausweisen. Auch eine gemeinsam umgeschriebene Übergabe und Rückmeldung stoppen. |
| Einzeländerungen | Jeden der 251 skalaren Einträge in den Zellen einschließlich verschachtelter Achsen, Tabellen und Nullwerte einzeln verändern. Alle Änderungen erkennen. Jede der elf Zellen zusätzlich einzeln entfernen, verdoppeln und mit geändertem Rohwert prüfen. |
| Fachliche Gegenproben | `Band` mit gleichem Text und anderem Code, `Mode` mit verändertem ungenutztem Eintrag und `Torque[4]` mit vertauschten Achsen abweisen. Veränderte Typen, Adressen, Einheiten, Bytefolgen und Skalierungen erkennen. |
| Dateiprüfung | Begrenzung, eindeutige Schlüssel, Zahlendarstellung und Exitcodes 0, 1 und 2 prüfen. Keine Pfade oder unbekannten Rückwerte ausgeben. Das [veröffentlichte Schema](../contracts/e7/bench-return.schema.json) mit dem vom Prüfer verwendeten Datentyp abgleichen. |
| [Browser](../e2e/exchange-roundtrip.spec.ts) | Alle elf Elemente auswählen. Beide Dateiprüfsummen mit den Downloadbytes vergleichen. Referenz und geänderten Rohwert in der CLI prüfen. Alle zehn Fehlerfälle in der Ansicht bestätigen. Nach Offline-Einstieg Auswahl, Prüfsummen und JSON beim Sprachwechsel auf 320 Pixeln erhalten. |
| [Zweiter Leser](../scripts/check-roundtrip.py) | CDFX und HEX unabhängig von TypeScript lesen. Aus den Rückwerten alle 20 Speicherbytes an den Originaladressen rekonstruieren. Koordinaten, physikalische Werte und Tabellenbeschriftungen mit dem XML vergleichen. |

`npm run check:contract` enthält die Rundlauftests. Nach dem Build kann der Browserlauf mit `npm run e2e -- e2e/exchange-roundtrip.spec.ts` einzeln wiederholt werden. [Anleitung und offene Zielsystemabnahme](EXCHANGE_ROUNDTRIP.md).

## E7.2c · Unabhängige Gegenprüfung

| Kontrolle | Erwarteter Befund |
| --- | --- |
| [Vergleich](../tests/independent-review.test.ts) | Zwei Byte Versatz bei 300 Nm stoppen. Fehlender Sollwert, zwei übereinstimmende Leser mit falschem Soll, Rollenüberschneidung, falscher Zeitpunkt, geänderte Prüfsumme und doppelte Mitteilung stoppen ebenfalls. |
| [Zweitverfahren](../scripts/read-independent.py) | Python unter `-I -O` reproduziert die Datei aus einer leeren Arbeitsumgebung ohne Referenz. Geänderte Prüfsumme, Adressen, Achsen, XML-Werte, Speicherordnung oder Freigabeverweise liefern keinen Befund. Ein verschobenes Kennfeld folgt der erweiterten HEX-Adresse. |
| Entscheidungen | Beide Widerrufe getrennt auswerten und bei identischer Historie jeweils betroffene und ausgenommene Fahrzeuge, Aufträge, Prüfungen und Freigaben prüfen. |
| [Browser](../e2e/independent-review.spec.ts) | Sprachwechsel mit ausgewählter Zelle, deutscher Textbericht und sprachunabhängiges JSON, Negativfälle, Offline-Dateien bei 320 px und CLI-Gleichheit prüfen. Geänderte und fehlende Eingaben entwerten frühere Ergebnisse. |

## E7.2b · Portables Nachweispaket und Widerruf

| Kontrolle | Erwarteter Befund |
| --- | --- |
| [Modultests](../tests/evidence-package.test.ts) | Wiederholung aus separater Vereinbarung und Paket. Fehlende, doppelte, zusätzliche und umbenannte Dateien sowie neu berechnete Verzeichnisse mit fremdem Inhalt stoppen. |
| Prüfungen und Freigaben | Erneuerte Prüfsummen verdecken keine falschen Verweise, widersprüchlichen Zeitpunkte oder gleiche Rollenkennungen. Umgekehrte Reihenfolge der Entscheidungsdatei liefert dieselbe Historie. |
| Widerruf | Neuer und alter Bericht liefern entgegengesetzte Auswirkungen. Ein gleichnamiger Bericht aus Solstice übernimmt keinen Widerruf aus Boreal. |
| [Browser](../e2e/evidence-package.spec.ts) | Übergabe in ein frisches Offline-Profil bei 320 px. Sprache und Dateiauswahl wechseln, überzählige Eingaben sperren. Paketbytes und Ergebnisse mit der CLI vergleichen. |
| [Python-Leser](../scripts/check-evidence-package.py) | Für die fünf vereinbarten Dateien beide HEX-Änderungen, Historie und Auswirkungen aus den Freigaben rekonstruieren und mit den CLI-Berichten abgleichen. |

## E7.2a · Projektübergreifender Prüfplan

| Kontrolle | Erwarteter Befund |
| --- | --- |
| [Modultests](../tests/evidence-plan.test.ts) | Zwei vollständige Projekte, umgekehrte Eingabereihenfolge und eine erst zur Laufzeit erzeugte Projektkennung. Die fremde Rücklesung stoppt, bis der neue Lauf durchgängig gebunden ist. Jeder Vorwärtsweg entspricht dem umgekehrten Rückweg. |
| Negative Kontrollen | Fehlende, doppelte, zusätzliche und fremde Einträge sperren die Pfade. Erneuerte Prüfsummen dürfen einen ungültigen Auftrag, eine zweite Änderung, falsche Achsen, einen ungültigen Bericht oder ein anderes Fahrzeug nicht verdecken. |
| [Browser](../e2e/evidence-plan.spec.ts) | Beide Sprachen, Tastatur, 320 px offline, Dateien austauschen und entfernen, bytegleiche Downloads an die CLI, identischer JSON-Befund. |
| [Zweiter Leser](../scripts/check-evidence-plan.py) | Aus den öffentlichen Originalen beide Deltas, sichtbare CDFX-Werte der Änderungen, Standbindungen und drei Fahrzeugwege separat berechnen. Die reale Rücklesung im Einsatzumfeld bleibt offen. |
| [Historische Kontrolle](CHANGE_TRACE.md) | `CR-291` liefert vor und nach Widerruf dieselbe historische Entscheidung. Nur B und C müssen erneut geprüft werden. |

## SEO.01 · Auffindbarkeit der Werkstatt

Die [Modultests](../tests/seo.test.ts) verlangen genau eine kanonische Adresse, konsistente Metadaten, die strukturierte Beschreibung der DE/EN-Anwendung und einen optionalen, geprüften Bestätigungswert. Die [Browsertests](../e2e/seo.spec.ts) prüfen HTML ohne JavaScript, die Linkvorschau, die Sitemap, beide Sprachen und den Offline-Zugriff. Entfernte Seiten müssen HTTP 404 liefern. Der [Update-Test](../e2e/update.spec.ts) simuliert eine Version, die diese Seiten bereits im Cache hatte. Alte Dokumente dürfen nach der Aktualisierung nicht wieder erscheinen. Entwürfe und benötigte Ressourcen aus älteren Tabs bleiben erhalten.

## E7.1c · Rücklesungen je Werkzeugversion

Die [Vertragstests](../tests/readback-corpus.test.ts) prüfen Manifest, Dateizuordnung, Einzelplan, Werkzeug, Zeitreihenfolge und beide Auswerter. Der Referenzfall muss 11 + 6 + 14 Treffer liefern. Für die Gegenprobe wird eine gültig gebundene Rücklesung mit falscher Achse verwendet. Gegenläufige Fehler bei Sollzahlen, eine umbenannte Kopie und das Weglassen eines ganzen Laufs sind eigene Prüfungen. Der [zweite Leser](../scripts/check-readback-corpus.py) verwendet für die öffentlichen Beispiele Python und die Originaldateien.

Die [Browserfälle](../e2e/readback-corpus.spec.ts) vergleichen CLI und JSON-Download, prüfen die fünf Gegenproben, Sprachwechsel, Tastatur, 320 Pixel Breite, axe, Offline-Neustart und den Wechsel lokaler Eingaben ohne Projektzugriff. Die Feldabnahme bleibt nach [Versuchsplan](OEM_PILOT.md) separat.

## E7.1b · Prüfplan, Vollabbild und Rücklesung

[Modultests](../tests/image-readback.test.ts) ändern nach jeder gezielten Abweichung die synthetischen Prüfsummen passend mit. So prüfen sie die Feldsemantik auch bei gültiger äußerer Bindung. Gleiche Fehler in Plan und Rücklesung müssen gegen das Bild auffallen. Ein geändertes Fremdbyte bei weiterhin gültigem HEX-Satz und unverändertem Zellbericht muss an der Bildbindung scheitern. Blockreihenfolge und kurzer Schlussblock sind getrennt zu prüfen.

Der [Python-Leser](../scripts/check-image-readback.py) rekonstruiert alle 14 Zellen ohne den A2L-Parser oder die JSON-Karte zur Adressbestimmung. [Playwright](../e2e/image-readback.spec.ts) vergleicht Downloads und CLI, prüft die fünf Gegenproben, DE/EN, Barrierefreiheit, Offline-Nutzung bei 320 Pixeln und einen offenen Entwurf. Die echte Rücklesung mit freigegebenen Originalen im Zielwerkzeug bleibt gesondert nachzuweisen.

## E7.1a · Unabhängige Rücklesung vorbereiten

| Versuch | Sollbefund |
| --- | --- |
| [Prüfplan und Rücklesung](../tests/tool-readback.test.ts) | Grundfall 11 von 11. Die vertauschten Achsen betreffen nur `Torque[4]`. Der geänderte Fall hat einen eigenen gültigen Beleg. |
| Prüfbereich und Bindung | Fremdes Werkzeugrelease, verändertes Modul, verlorene Achse, zusätzliche Zelle, alte Erfassung unter neuem Beleg und nachträglich geänderter Plan stoppen. Ein anderer vollständiger Projektkontext bleibt auswertbar. |
| Mehrdeutigkeit | 22 und 23 ergeben denselben Text „Hot“. Abweichender oder fehlender Rohcode stoppt. Bei 1.650 statt 1.500 rpm widerspricht die alte Rückmeldung dem Achsenpunkt und zwei abhängigen Kennfeldzellen. |
| [Browser](../e2e/tool-readback.spec.ts) | Sieben Downloads byteweise prüfen, beide Berichte mit der CLI vergleichen. Falsche Kombinationen, Wechsel der Eingaben, Offline-Neustart, Sprachwechsel, 320 px und automatisierte Zugänglichkeitsprüfung abdecken. |
| [Separates Verfahren](../scripts/check-readback.py) | HEX und sichtbare XML-Werte des synthetischen Paares unabhängig von TypeScript lesen. Identische Abweichung und Prüfsummen in den erzeugten Berichten verlangen. |

Die reale Rücklesung und die fachliche Unabhängigkeit des zweiten Teams sind [Feldnachweise](OEM_PILOT.md).

## P4.28 · Vollständigkeit und Widerruf im Nachweisindex

| Versuch | Sollbefund |
| --- | --- |
| [Pflichtmenge](../tests/qualification-evidence.test.ts) | Alle 31 unvollständigen Teilmengen scheitern. Die vollständige Menge in anderer Reihenfolge ist gültig. Doppelte und fremde Verweise sperren. |
| Getrennte Geltung | Ein gültiger Rückimport von ECU_02 kann TQ-01 belegen. Als Fahrzeugmanifest für GT_EU sperrt er SUMS-02 und seine Nachfolger. |
| Änderung am Iststand | Bei gleicher RXSWIN und neuer Software die geänderte Prüfsumme und die verletzte Abhängigkeit GT-02 erkennen. Den Werkzeugtest getrennt bewerten. |
| Historischer Import | Version 9 statt 8 auch bei gleichem Hash erkennen. Nach Widerruf von proof-042 genau SUMS-03 und SUMS-04 sperren. Die vorherige Auswertung bleibt reproduzierbar. |
| [Browser und CLI](../e2e/qualification-evidence.spec.ts) | Die beiden Berichte mit den CLI-Ergebnissen vergleichen. Bei 320 Pixeln offline die Sprache wechseln. Prüffall, Zeitpunkt, Auswahl und offene Details bleiben erhalten. Keine Zugriffe auf Arbeitsprojekte. |

Der [zweite Leser](../scripts/check-qualification.py) prüft die fünf Originaldateien anhand einer eigenen Erwartung für Geltung und Abhängigkeiten. Browser und CLI teilen einen Prüfpfad. Die Erprobung durch eine unabhängige Fachstelle mit echten Betriebsdaten bleibt offen.

## P4.29 · Ein Auftrag, zwei Fahrzeugstände

| Prüfung | Abnahmekriterium |
| --- | --- |
| [Auftrag und Delta](../tests/change-trace.test.ts) | Alle sieben Rohwerte vergleichen. 750 und 1.100 rpm gehören zum zulässigen Bereich. 749,5 und 1.100,5 rpm stoppen. Eine zusätzliche Änderung von EgrLimit und der benachbarte Betriebspunkt stoppen vor der Fahrzeugzuordnung. |
| Archiv und Rückimport | Alle skalaren Einträge einzeln verändern. Auch neu berechnete interne Hashes dürfen den getrennt festgelegten Entscheidungsbeleg nicht ersetzen. Beide CDFX-Dateien lesen. Fehlende Metadaten, gleiche Bezeichnung bei anderem Rohwert und vertauschte Achsen erkennen. |
| Rückwärtssuche | Die Tripel aus Berichts-ID, Hash und ECM-Revision einzeln verfälschen. Nur das richtige Tripel liefert Treffer. A bleibt auf dem Serienstand. Beim Widerruf von BENCH-02 werden B und C erneut geprüft. Die ursprüngliche Entscheidung bleibt auch nach erneutem Einlesen reproduzierbar. |
| [Browser](../e2e/change-trace.spec.ts) | Vorwärts- und Rückwärtssuche, elf Gegenproben, beide Zeitpunkte und Dateigleichheit mit der CLI prüfen. Bei 320 Pixeln offline die Sprache wechseln. Fahrzeug, Zeitpunkt und geöffnete Details erhalten. Kein Arbeitsprojekt verändern. |

Der [zweite Leser](../scripts/check-trace.py) prüft XML, Prüfsummen, Rohwertänderungen und betroffene Fahrzeuge gegen eigene Erwartungen für OrionCold. Die [Abnahme mit zwei Teams](OEM_PILOT.md) bleibt eine gesonderte Prüfung mit freigegebenen Originalen und einem realen Werkzeug.

## P4.30 · Sechs Prüffallpaare

| Prüfweg | Erwartung |
| --- | --- |
| [Vertrag](../tests/pilot-cases.test.ts) | Je Auftrag genau ein geändertes Merkmal. Beide Teams bearbeiten jeden Fall einmal mit entgegengesetzten Ansichten. Fehlende Kontrollen, eingebettete Lösungen und veränderte Pläne stoppen. |
| [Zweiter Leser](../scripts/check-pilot.py) | Aus Archiv, Rückmeldung, Stückliste und Stichtag den Schlüssel separat herleiten. Solltabelle, Abstände im Ablauf, Prüfsummen und beide Beispielabgaben prüfen. |
| Auswertung | Fehlender oder zusätzlicher Fahrzeugtreffer, falscher Stand, falscher Grund, falsche Bestätigung und Abbruch verhindern den Zeitvergleich. Kein Eintrag entfällt. Zeit knapp über der Schwelle oder zusätzliche Übertragungen verfehlen das Ziel auch bei 24 richtigen Antworten. |
| [Browser](../e2e/pilot-cases.spec.ts) | Beide Teams durch alle Fälle führen. Ohne vollständiges Paar keine Lösungen anzeigen. Bei Fehler und Abbruch Bericht mit CLI vergleichen. Den korrekten Musterlauf, Offline-Aufruf, Sprachwechsel, Neuladen und einen ungültigen Zwischenstand prüfen. Werkstattentwurf erhalten. |

Der [Betreiberpilot](OEM_PILOT.md) benötigt separat verwahrte, unabhängige Sollwerte und reale Vergleichsverfahren. Die öffentlich bekannten Fälle eignen sich zur Probe des Ablaufs.

## P4.31 · Qualifizierungsvorlagen für den Pilotfall

| Prüfung | Erwartung |
| --- | --- |
| [Fester Plan](../contracts/e7/qualification-plan.json) | Werkzeugversion, Einsatzgrenze, Archiv, Prüfvorgaben und Quellstände separat prüfen. Fehlende und doppelte Zuordnungen erkennen. |
| [Vertragstests](../tests/qualification-kit.test.ts) | Je Anforderung Analyse oder Beleg entfernen, Beleg vertauschen, Gegenprobe irrtümlich bestätigen und Kontrollbericht ersetzen. Genau die betroffene Zeile sperren. Falsches Feld trotz gleichem Ergebniscode erkennen. |
| Änderungsbewertung | Unbegründete Übernahme, fehlender Anwendungsfall, Kopie der früheren Wiederholungsbegründung und neu berechnete Ersatzbasis stoppen. Kein automatischer TCL oder Freigabestatus. |
| [Browser](../e2e/qualification-kit.spec.ts) | Sechs Datensätze mit CLI vergleichen. Entwurf in beiden Sprachen bearbeiten, Texte erhalten, Belege neu erzeugen, Datei öffnen und die Ausgabe bei ungültiger Eingabe entfernen. Ersten Offline-Aufruf und Sprachwechsel bei 320 Pixeln prüfen. |
| [Zweiter Leser](../scripts/check-kit.py) | Die festen Beispiele mit Python nachrechnen. Die vollständigen Ergebnisse der Kontrolle und des Widerrufs sowie die sechs abweichenden Eingaben und zugehörigen Berichte gegen die 14 Beobachtungen vergleichen. |

Die Tests kontrollieren [Vollständigkeit und Zuordnung](QUALIFICATION_KIT.md). Inhaltliche Begründung, Unabhängigkeit und reales Einsatzumfeld sind separat zu prüfen.

## P4.32 · Abnahmebogen für die Pilotübergabe

| Prüfung | Erwartung |
| --- | --- |
| [Pflichtpunkte](../tests/pilot-handoff.test.ts) | Je Zeile zehn Änderungen getrennt prüfen. Fehlender oder doppelter Punkt, falsche Zuständigkeit, Grenze, Version, offener Status, fehlender, fremder, veralteter oder veränderter Beleg sperren genau diese Zeile. |
| Gesamtentscheidung | Andere Kontexte, erhöhte Zielwerte und fehlende, fremde, doppelte oder offene Abweichungen sperren auch bei sechs erfüllten Zeilen. Eine spätere Prüfung darf geänderte Werte aus einem zurückgegebenen Bericht nicht übernehmen. |
| Wiederanlauf | RTO und RPO am Grenzwert, je eine Sekunde darüber und gemeinsam darüber prüfen. Eine falsche Datei trotz guter Zeiten melden. Bei vertauschter Lauf-ID keine Zeit ausweisen. |
| [Browser](../e2e/pilot-handoff.spec.ts) | Alle neun Bogenvarianten mit der CLI vergleichen. Entwurf vollständig aufbauen und erneut öffnen. Sprachwechsel und Laufwechsel, ungültige Eingabe, Offline-Erstaufruf bei 320 Pixeln und unveränderte Werkstatteingabe prüfen. |
| [Python-Leser](../scripts/check-handoff.py) | Quellen und zwölf Referenzen getrennt berechnen, alle sechs Zeitverläufe mit den erwarteten Stopps vergleichen. Vorlage, Beispiel, Rückgabe und Abschlussbeleg einbeziehen. |

[Echte Betreiberabnahme](OEM_PILOT.md) und [synthetischer Nachweis](PILOT_HANDOFF.md) werden getrennt dokumentiert.

## P4.33 · Rückgabe und Prüfung des Pilotarchivs

| Ebene | Erwartete Beobachtung |
| --- | --- |
| [Dateivertrag](../tests/pilot-archive.test.ts) | Feste Reihenfolge, eindeutige Namen, Bytezahl, Hash und Kontext für Verzeichnis und Inhalt prüfen. Auch nach neuer Indexierung jede der zehn festen Quellen einzeln verändern. |
| Wiederholung | Einen anderen gültigen Bogen mit seinen Originalbytes erhalten. Einen getauschten oder neu formatierten Bericht ablehnen. Bei einer offenen Abweichung die ursprünglichen Gründe auch bei 12/12 und 6/6 ausweisen. |
| Getrennter Vergleich | Zwei intern gültige Archive desselben Auftrags gegeneinander prüfen. Fehlender, ungültiger, unpassender und passender Prüfwert ergeben unterscheidbare Zustände. |
| [Browser](../e2e/pilot-archive.spec.ts) | Tatsächlichen Download in einem frischen Kontext offline öffnen. Ersten und wiederholten Bericht bytegenau vergleichen. CLI, Sprachwechsel, Gegenproben, schmale Ansicht, Fehlerwechsel und unveränderte Werkstatteingabe prüfen. |
| [Python-Leser](../scripts/check-archive.py) | Für die [Beispielrückgabe](PILOT_ARCHIVE.md) Schema, Quelldateien, externen Plan, Inhaltsverzeichnis und Prüfwert separat abgleichen. Bericht aus Regeln, Belegen und Zeitpunkten erneut zusammensetzen. |

## P4.34 · Störung und Rücknahme

[Vertragstests](../tests/pilot-runbook.test.ts) · [Browserfälle](../e2e/pilot-runbook.spec.ts) · [Prüfanleitung](PILOT_RUNBOOK.md)

| Risiko | Gegenprobe | Stoppbedingung |
| --- | --- | --- |
| Rollen oder Reihenfolge vertauscht | Jede Rolle ersetzen, ein Ereignis entfernen oder wiederholen, alle 15 Ereignispaare und 15 Zeitpaare vertauschen. | Annahme eines fehlerhaften Verlaufs |
| Falscher Beginn einer Frist | Stopp 60/61 und Eskalation 180/181 Sekunden ab Ausfall vergleichen. Prüfung eine Sekunde zu spät und Sicherung eine Sekunde zu alt setzen. Auch die vier festgelegten Zeitpunkte einzeln verändern. | Verspätung oder unpassende Rücksicherung bleibt unentdeckt |
| Fremder Beleg | Anderen gültigen Lauf `DR-02`, offene Abweichung, falsche Werkzeugversion, vertauschten Beleg und fremde Prüfsummen verwenden. | Erfolgsbericht trotz Abweichung |
| Wiederholung im zweiten Team | Frisches Offline-Profil bei 320 px, Sprachen wechseln, Berichte mit der CLI und die Referenz mit dem Python-Leser vergleichen. | Fachlicher Unterschied, Projektzugriff, gespeicherter Altbefund bei ungültiger Eingabe oder ungefragter neuer Tab |

## UX.01 · Einstieg und Rückkehr

[Modultests](../tests/workspace-home.test.ts) prüfen Routen, Projekttrennung der letzten Ansicht, ungültige Einstellungen, Zählweise der offenen Aufgaben und die getrennten Ziele in beiden Sprachen. [Browsertests](../e2e/workspace-home.spec.ts) starten am Arbeitsplatz und über den Direkteinstieg. Sie prüfen die Projekt- und Importdialoge, unabhängige Beispiele, Sprachwechsel, Filter auch beim zweiten Aufruf, Rückkehr zum Entwurf, Verwerfen beim Variantenwechsel, mobile Fokusfolge und Offline-Start ohne Zugriff auf Einstellungen.

Für einen Tastaturvergleich in einem frischen Chromium-Profil die deutsche Startseite laden. Ab dem ersten Tab bis zum Link ins Pilotarchiv zählen und nach jedem Schritt die Sichtbarkeit des Fokus prüfen. Bei 1440 und 390 Pixel Breite wiederholen. Danach die erste Sprungmarke mit Eingabe aktivieren und erneut zählen. Zahlen und Grenzen der Prüfung stehen im [Prüfbericht](VALIDATION.md). Ziel einer späteren Prüfung mit assistiven Technologien ist die korrekte Ansage von Projekt, Zielen, Zustand und Fokus.

## UX.02 · Suche und Rückkehr

[Modultests](../tests/workspace-search.test.ts) trennen Anzeigetexte des mitgelieferten Beispiels von importierten Titeln. Sie decken doppelte Namen, Aufgabentreffer aus einer anderen Variante, paginierte Treffer, verbotene und veraltete Leseaufträge, Bericht und Widerruf sowie eine zitierte Prüfsumme ab. Der lesende Testdienst lässt weder Öffnen einer weiteren Datei noch Kopieren, Speichern oder Export zu.

[Browserfälle](../e2e/workspace-search.spec.ts) prüfen Tastaturbedienung, Abbruch, verschachtelte Rückkehr, eindeutige Auftragszuordnung, getrennte Tabs und Offline-Suche. Für die mobile Gegenprobe auf 320 px den zweiten und dritten Abschnitt der Adresssuche `0x` vergleichen, schnell auf eine leere Treffermenge wechseln und danach die Sprache bei gefülltem Suchfeld umschalten. Unpassende Treffer, ein stiller Kontextwechsel oder verlorene Eingaben beim Abbruch oder Zurückgehen sperren die Abnahme.

## UX.03 · Bedienung und Rückkehr

[Die sieben Playwright-Fälle](../e2e/accessibility.spec.ts) beginnen mit dem Tastaturweg am Arbeitsplatz. Sie prüfen sichtbaren Fokus, Lage im sichtbaren Bereich und die Abdeckung am Mittelpunkt. Bei zwei gleichzeitig montierten Editoren muss das aktive Rohwertfeld genau eine Beschriftung haben. **Escape**, **Schließen** und verschachtelte Rückkehr erhalten den richtigen Entwurf. Die Gegenproben umfassen das kompakte Menü mit Datenschutzdialog, eine erfolglose Suche, den Seitenwechsel der Ergebnisse, die falsche und korrigierte Zahl sowie zwei stark verkleinerte Fenster.

Die automatische Prüfung verwendet axe-core mit den WCAG-Tags für A und AA bis 2.2. Sie schaltet keine einzelne Regel ab. Die Prüfung sichtbarer Fokusziele, der Sprachfolge und der fachlichen Verständlichkeit wird separat dokumentiert. Die [Nachspielanleitung](ACCESSIBILITY.md) enthält den englischen Fehlerfall, die deutsche Rückkehr, den Abgleich von DOM und Chromium-Zugänglichkeitsbaum sowie die offenen Prüfungen mit nativen Hilfsmitteln. Jede neue Kernstrecke erhält eine eigene Tastatur- und Screenreader-Gegenprobe. Blockierte Bedienung oder fehlerhafte Zuordnung stoppen die Abnahme.

## UX.04 · Vom Auftrag zum Pilotarchiv

[Bedienweg](GUIDED_TRACE.md) · [Modultests](../tests/guided-trace.test.ts) · [Browserfälle](../e2e/guided-trace.spec.ts)

| Prüffrage | Vorgehen | Stopp bei |
| --- | --- | --- |
| Bleibt der Kontext eindeutig? | Aus einem Entwurf mit Rohwert `843` starten. Einen lokalen Auftrag mit dem Namen `CR-291` und das Beispiel getrennt suchen. Einen Direktlink mit fremdem Projekt, doppelter ID oder unbekanntem Schritt öffnen. | Vermischung von Arbeit und Beispiel, fehlende Eingabe nach Rückkehr oder Ergebnis im ungültigen Kontext |
| Stammt der Beleg aus derselben Akte? | Prüfwert austauschen, Kontext wechseln und eine archivierte Datei bei neu berechnetem äußerem Prüfwert ändern. SHA-256 der angezeigten Belege separat berechnen. | Ergebnis trotz fehlender Bindung, falscher Zuordnung oder abweichender Bytes |
| Ist die Dateifunktion geprüft? | `winter.cdfx` statt `return.cdfx` wählen. Zurückgehen, Sprache ändern und neu laden. Erst dann die Rückgabe prüfen. | Schritt 5 bis 8 mit falscher Datei erreichbar oder richtige Datei dauerhaft gesperrt |
| Ist die historische Aussage stabil? | Von C und B zum Auftrag und zurück gehen. A als Gegenprobe wählen. Die Entscheidung vor und nach Widerruf vergleichen. | Auftragspfad für A, fehlende Nachprüfung für B oder C, nachträglich veränderte Freigabe |
| Bleibt der Weg ohne Netz bedienbar? | Nach Aktivierung des Service Workers offline mit 320 CSS-Pixeln Breite starten. Jeden Schritt und Belegdialog per Tastatur bedienen. Heruntergeladenen Rückimport und Archiv byteweise mit den Originalen vergleichen. | Externer Datenbedarf, Fokusverlust, andere Bytes oder Datenbankzugriff der Übung |
| Wie wird ein Wechsel angekündigt? | Die Statusregion mit `MutationObserver` beim Wechsel vom Auftrag zum Widerruf beobachten. Zusätzlich Tastatur und [virtuellen Screenreader](ACCESSIBILITY.md) in beiden Sprachen einsetzen. | Mehrfache DOM-Aktualisierung für dieselbe Meldung oder Verlust von Fahrzeug, Bericht oder Prüfbedarf |

Der [E7-Referenzfall](CHANGE_TRACE.md), die [Übergabe](PILOT_HANDOFF.md) und die [Archivprüfung](PILOT_ARCHIVE.md) bleiben eigenständig prüfbar. Die Übung simuliert weder eine weitere Abnahme noch den Eingang einer Datei aus einem Zielwerkzeug.

## UX.05 und UX.07 · Lernzentrum

[Modultests](../tests/learning-centre.test.ts) · [Browserfälle](../e2e/learning-centre.spec.ts) · [Recorder](demos/README.md)

| Risiko | Prüfung | Stoppbedingung |
| --- | --- | --- |
| Eine Aufnahme zeigt ein veraltetes Beispiel | `npm run check:learning` und `npm run record:demos -- --check` gegen eine temporäre Produktionsfassung. Alle Ziele in zehn frischen Browserkontexten bedienen. Zusätzlich die Aufnahmeverzeichnisse, Quellprüfwerte und WebM-Dateien prüfen. | Abweichendes Ergebnis, falsche Zielreihenfolge, verdecktes oder fehlendes Ziel, widersprüchlicher Prüfwert |
| Eine Übung greift auf ein lokales Projekt zu | Aus einem Entwurf mit Wert `834` öffnen, Kapitel und Sprache wechseln, zur Werkstatt zurückkehren. Die einzelnen Folgen in leeren Profilen testen. | Geänderter Entwurf, zusätzlicher Projekt-Worker oder angelegte Projektdatenbank beim Lesen |
| Die Untertitel laufen auseinander | Beide WebVTT-Dateien über alle 119 Kapitel prüfen. Bei pausiertem Video Sprache wechseln und dasselbe Kapitel erneut anwählen. | Falsche Sprache, mehrere aktive Anweisungen auf der Kapitelgrenze oder verlorene Zeitposition |
| Ungewollte Übertragung oder fehlende Offline-Kopie | Beim Start WebM-Anfragen zählen. Jede Folge einzeln speichern, Netzwerk abschalten, neu laden, abspielen, exportieren und die Kopie löschen. | Abruf vor Zustimmung, weitere Folge geladen, falscher Export oder gesperrte Textnavigation ohne Video |
| Ein ungültiger Link oder eine fremde Datei wird akzeptiert | Projektfragment, doppelte Folge, falsches Kapitel und ein Bit Differenz bei gleicher Dateilänge prüfen. Den Speicher bei 320 CSS-Pixeln sperren. | Stiller Rückfall, Speicherung oder Wiedergabe veränderter Bytes, nicht erreichbare Warnung oder verlorener Tastaturweg |

Die [Navigationsfälle](../e2e/in-app-navigation.spec.ts) prüfen Tastatur und Suche, den direkten Rücksprung zum Eingabefeld, getrennte Worker, Vor und Zurück im Browser, den Übergabebogen sowie die mobile Offline-Kopie. Ein ungefragter neuer Tab, ein Projektfragment auf einer Übungsseite, ein verlorener Entwurf oder ein geänderter Projektwert stoppen die Abnahme. Ein bewusst angeforderter weiterer Tab bleibt möglich.

Die vier alten Direktlinks, die vorhandenen Filmtests und `node scripts/record-demos.mjs --check` bleiben getrennte Gegenproben. Vor einer fachlichen Bewertung zusätzlich die [manuellen Prüfungen](ACCESSIBILITY.md) im Zielbrowser durchführen. Der Erstnutzungstest UX.06 benötigt neue Personen.

## A2L.01 · Mehrere Dateien vor INV-02

1. [Auflösung](../tests/a2l-includes.test.ts) mit [Einzeldatei](../examples/e4/bench.a2l) und [Dateisatz](../examples/a2l) vergleichen. Parameter, Achsen, Adressen, Rohwerte und Nachbarbytes müssen übereinstimmen. CDFX muss bei einer abweichenden A2L-Prüfsumme stoppen.
2. Quellen umordnen und gemeinsam genutzte Fragmente in zwei Modulen prüfen. Gleiche Dateinamen in verschiedenen Verzeichnissen, fehlende, doppelte, unbenutzte oder zyklische Quellen, offene Blöcke, Pfadausbrüche, fehlerhaftes UTF-8 und überschrittene Budgets separat testen.
3. [Projekt und Replay](../tests/a2l-project.test.ts) über JSON, SQLite und CLI prüfen. Alle Originalbytes, auch BOM und CRLF, müssen erhalten bleiben. Vertauschte Einträge oder ein geänderter Text mit altem Dateihash müssen scheitern.
4. [Browser](../e2e/a2l-includes.spec.ts) in DE und EN mit mehrstufiger Auswahl, Beibehaltung offener Eingaben nach Fehler, Neuladen und Originaldownload sowie bei 320 CSS-Pixeln prüfen.
5. [Gegenprüfung](../scripts/check-exchange.mjs) mit `npm run check:exchange` für beide Beschreibungen wiederholen. Unabhängige Sollwerte und Bildleser kontrollieren Nutzdaten und Fremdbytes. Ein unabhängiger A2L-Import im realen Zielwerkzeug steht für E7.1 aus.

## A2L.02 · Kennfeld und Betriebspunkt

- [Feste Sollwerte](A2L_STD_AXIS.md#festgelegter-speicherplan) für fünf Punkte, sechs Zellen, zwei Nachbarbytes und die Grenze zwischen `0xFFFF` und `0x10000`. [Modultests](../tests/a2l-std-axis.test.ts) variieren Achsenrichtungen, Spalten- und Zeilenablage, Speicherpositionen, Byteordnung, gemischte Achsen und Ausrichtung. Lücken, Zähler, Zeiger, Überlappungen, Typfehler und fehlende Punkte müssen stoppen.
- [Browserfälle](../e2e/a2l-std-axis.spec.ts) prüfen Schrittfolge, Änderung einer Drehzahl bei gleichem Drehmoment, Offline-Neuladen, HEX- und CDFX-Ausgabe, übersetzte Sperrgründe und Erhalt des offenen Entwurfs.
- [Externe Leser](../scripts/check-exchange.mjs) prüfen die erwarteten physischen Listen, alle Rohwerte und Adressen sowie sämtliche Bytes vor und nach dem Patch. Die beiden Formate müssen dieselben drei Datenbytes ändern und 19 weitere erhalten. Die unabhängige A2L-Auswertung durch ein Zielwerkzeug bleibt als eigene Abnahme offen.

## A2L.03 · Zwei Felder an einer Adresse

- [Fachfälle](../tests/a2l-bit-mask.test.ts) decken beide Bytefolgen, die obere Bitposition bis 64 Bit, numerische Grenzen, getrennte und verteilte Masken, drei konkurrierende Felder, Teilimporte, Berechtigungen, Migration und Wiederanlauf ab. Für ein Byte mit zwei verteilten Masken alle 256 Ausgangsbytes prüfen.
- [Browserfälle](../e2e/a2l-bit-mask.spec.ts) prüfen Eingabe, Sperrhinweise, DE/EN, offene Entwürfe, Offline-Neustart und den tatsächlichen Download einer S19-Patch-Kopie. [Gegenrechnung](../scripts/check-exchange.mjs) für beide Dateifamilien mit abweichenden Fremdbits im Ziel. Eine Probe, die nur die beiden Feldwerte zurückliest, reicht nicht.
- [Offene Praxisprüfung](OEM_PILOT.md) mit einem zweiten Werkzeug. Original, Rückgabe, beide logischen Felder und die vollständigen Bytes je Änderung aufbewahren. Bei einer Abweichung keine erfolgreiche Übergabe melden.

## A2L.04 · Lage der Werte aus dem Speicher bestimmen

- [Modultests](../tests/a2l-dynamic-layout.test.ts) vergleichen zwei tatsächliche Längen mit vorgegebenen Adressen, prüfen kompakte und statische Belegung und beide Speicherreihenfolgen. Für ein statisches 4 × 3-Feld werden alle 24 Kombinationen von X-Länge, Y-Länge und Reihenfolge geprüft.
- Jede einzelne Byteposition der drei [Muster](../examples/a2l-dynamic) einmal entfernen. Auflösung, Werteübernahme und Patch müssen stoppen. Zähler, Kapazität, fehlende Ausrichtung, Segmente und Zeigerziele getrennt variieren. Auch ein zweites Ziel mit identischem Inhalt darf eine Verschiebung nicht verdecken.
- Beim Export die Originalreste des Projektstands, beim Patch absichtlich andere Zielreste erwarten. Der [separate Vergleich](../scripts/check-exchange.mjs) liest CDFX mit Python und setzt HEX und S19 mit GNU Binutils um. Nur zwei Datenbytes von `Torque[1]` ändern sich. Alle Adressen werden gegen vorab festgelegte Erwartungen geprüft.
- [Browser](../e2e/a2l-dynamic-layout.spec.ts) prüft gemeinsame Übernahme, Migration, Sprachwechsel mit Entwurf, Offline-Neustart nach Bearbeitung, gesperrte Patch-Kopie und überprüften Download. Replay, JSON und SQLite müssen den ursprünglichen sowie den migrierten Stand reproduzieren.
- Die synthetische Probe prüft das lokale Profil. Ein freigegebener Fremddatensatz mit unabhängig protokollierter Rücklesung und Vergleich der Originalbytes bleibt für E7.1 erforderlich.

## A2L.05 · Formeln und Sollwerte

Die [Testfälle](../tests/a2l-formula.test.ts) fixieren vorab Rohcodes, Einheiten, Offset, Nullpunkt und eine quadratische Kennlinie. Eine falsche Rückformel trifft die Randwerte und versagt bei nur einem inneren Rohcode. Weitere Gegenproben betreffen Definitionslücken, zu große Ausdrücke, Dezimalstellenverlust, Achsen, Bitmasken und eine überholte Bestätigung. Bei gesperrtem Schema müssen auch direkte Schreibbefehle, CDFX und der Patch scheitern.

[Unabhängige Referenz](../scripts/check-exchange.mjs) mit Python `Decimal` für alle 1.017 im Betriebsbereich liegenden Codes beider Beispiele. CDFX, HEX, S-Record und ein abweichendes Patch-Ziel werden separat gelesen. [Playwright](../e2e/a2l-formula.spec.ts) prüft Eingaben in beiden Sprachen, die ungültige Rückformel einer lokalen Datei, Entwurfserhalt, Offline-Neustart und Export. Die Rücklesung in der Zielanwendung bleibt offen.

## A2L.06 · Abdeckung und unabhängiger Sollbestand

[Die Tests](../tests/a2l-compatibility.test.ts) vergleichen Objekt- und Zellanzahl, Herkunft, Einstufung und Adressen. Ein [separater Python-Leser](../scripts/check-compatibility.py) prüft die drei synthetischen Referenzen sowie die tatsächlich erzeugten Berichte. Abweichende Einzeladressen bei unveränderten Gesamtzahlen, doppelte Einträge, fehlende Quellen, weitere Blöcke und Parserabbruch müssen Prozentangaben verhindern. Eine Diagnose verwirft vorherige Importbestätigungen.

[Playwright](../e2e/a2l-compatibility.spec.ts) prüft den Offline-Ablauf mit erhaltenem Entwurf und identischem Export in beiden Sprachen, Kennfeld und indirekte Kennlinie, Wechsel zwischen fehlender, falscher und passender Referenz, Einstieg nach einem gesperrten Import und mobile Modulauswahl über mehrere Ergebnisseiten. Für die Feldabnahme getrennte freigegebene Quellen je Zielversion prüfen.

## A2L.07 · Parameter im vollständigen Speicherabbild

[Die Modultests](../tests/partial-image.test.ts) verlangen für beide Dateiformate dieselben Werte und adressgenauen Bereiche. Jedes der 24 Parameterbytes wird einzeln entfernt. Zusätzliche Kontrollen betreffen geteilte Wörter, Satzgrenzen, ungültige Zeigerziele trotz identischer Werte, Fremdbytes, Überlappungen, Prüfsummen, Basisadresse und den letzten 32-Bit-Speicherplatz. Ein ungültiger oder erfolgreicher Lauf lässt den Projektstand unverändert und sperrt ein vorheriges Importticket.

[Python und GNU objcopy](../scripts/check-exchange.mjs) prüfen die Belegung nach Wechsel der Satzfamilie. Die Referenz liest Rohwerte separat aus festen Adressen. Der [Lastversuch](../scripts/measure-partial-image.mjs) prüft 31 MiB zusätzliche Firmwaredaten und eine um genau ein Byte übergroße Segmentkarte. [Playwright](../e2e/partial-image.spec.ts) vergleicht Downloads und Entwürfe im Offline-Profil, die lokale Dateiauswahl, korrigierte Eingaben, die Fehleranzeige in DE/EN und die Ansicht bei 320 px.

### A2L.07b · Explizite Zuordnung von BIN-Dateien

[Die BIN-Tests](../tests/partial-binary.test.ts) vergleichen alle Zellen und alle Bereiche mit beiden Satzformaten. Die aus sieben Blöcken bestehende Datei wird an jeder inneren Position gekürzt und jedes Byte einmal einzeln geändert. Weitere Gegenproben betreffen vertauschte gültige Werte, unverändert bestätigte und neu bestätigte fehlerhafte Zuordnungen, doppelte Schlüssel, Lücken in der Datei, Überlappungen, Überlauf, letzte 32-Bit-Adresse und fehlende Identität. Eine mit `00` und `FF` belegte Fläche bleibt von der benachbarten Lücke getrennt.

Der [Python-Leser](../scripts/read-exchange.py) verwendet fünf vorab festgelegte Abschnitte ohne Zugriff auf die Karte. Alle 48 Adressen samt Bytewert müssen mit HEX und S19 übereinstimmen. Der Lastversuch mit `--bin` erreicht das Kartenlimit und prüft den Abbruch ein Byte darüber. Die Browserfälle prüfen die Zuordnung eines über zwei Blöcke verteilten Worts, Tastatur und schmale Ansicht, Download, Entwurf und das Entfernen alter Ergebnisse nach Dateifehlern.

## UX.05a · Werkstatt vor der Feldprüfung

- [Fachfälle](../tests/workshop.test.ts) prüfen fehlende Berechtigung und Begründung, veraltete Aufrufe, Entscheidungen auf zwei Zweigen mit identischem Hash und die neue Prüfpflicht nach einer Korrektur. Gegenproben verändern den Kommentar oder den SQLite-Index. Die ursprüngliche Generation bleibt über die Vertragstests bytegenau reproduzierbar.
- Die Zellen einer spaltenweise abgelegten Matrix müssen unabhängig von Suchreihenfolge und Speicherindex an den physischen Achsen liegen. Eine unvollständige Trefferliste darf keine vollständige Matrix vortäuschen.
- [Browserfälle](../e2e/workshop.spec.ts) prüfen Gruppen und Fußzeile, Menübreiten, Zeiger, Fokus, Escape, Touch, erneutes Laden, Audit-Suche und die Trennung von Eingabeentwurf und Beispielprojekt. Die Oberfläche bleibt zweisprachig. Die Sperre gilt unabhängig davon, ob die Schaltfläche angezeigt wird.

## UX.06 · Erstnutzung

[Modultests](../tests/first-use.test.ts) und [Browserfälle](../e2e/first-use.spec.ts) verwenden ausschließlich synthetische Eingaben. Sie prüfen den Ablauf, ohne die [fünf Beobachtungen](FIRST_USE.md) vorwegzunehmen.

| Risiko | Gegenprobe | Stoppbedingung |
| --- | --- | --- |
| Die Aufgabenstellung gibt den Weg vor | Beide Wortlaute mit dem Bogen vergleichen. Gedruckten Auftrag, Offline-Einstieg und Adresse des Arbeitsplatzes prüfen. Gemischte Routen ablehnen. | Fahrzeuglösung, geöffnete Anleitung, Videoabruf oder Projektzugriff beim Lesen |
| Die Erfassung verändert den Befund | Aus der Tastaturbedienung zwischen DE und EN wechseln, dann offline sichern und neu laden. Nach der ersten Marke nochmals einen Beleg setzen. | Verlorene Zeitmarke, doppelte erste Marke, fehlender Fokus am nächsten Schritt oder verlorene Notiz |
| Hilfe und Abbruch verfälschen die Quote | Produkthilfe, Moderationshinweis, fehlenden Beleg und Abbruch getrennt prüfen. Vierte und fünfte Antwort sowie eine falsche Freigabe mit Abbruch vergleichen. | Vorzeitiges Bestehen, fehlender Stopp, Probelauf als Feldbefund oder selbstständige Lösung trotz Hinweis |
| Eine fremde Datei verändert die Reihe | Falsche Revision, zusätzliche Wertung, doppelte Kürzel, widersprüchliche Zeiten, ungültiges UTF-8 und Kurzbericht als Eingabe versuchen. | Eintrag übernommen oder personenbezogene Einzelangaben im Kurzbericht |
| Der Stand ist nicht festgelegt | Ohne Versionsbindung die Sperre der Feldwahl prüfen. Im CI-Build die Bestätigung pro Sitzung, die Wiederaufnahme bis P5 und die vollständige Reihe prüfen. | Feldmodus ohne feste Revision oder Wechsel des Modus in einer laufenden Reihe |

Vor einem Feldtermin die Bedienung mit einer Probereihe üben, den vollständigen Download mit `npm run --silent check:first-use -- /privat/protokoll.json` kontrollieren und in einem leeren Tab laden. Der Probelauf muss Exitcode 2 liefern. Danach eine neue Feldreihe beginnen. Die Wirkung von Hilfen und die fachliche Richtigkeit der gezeigten Belege bewertet eine Person.

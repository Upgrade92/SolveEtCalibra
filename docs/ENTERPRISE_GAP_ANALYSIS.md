# Was muss eine Fahrzeugfreigabe nachweisen?

Analyse vom 22.12.2026 · fortgeschrieben am 28.12.2026 · [Ausgangsstand 60f6e8a](https://github.com/Upgrade92/SolveEtCalibra/tree/60f6e8ab8e17abc33ba1c931a5ce57e1c14bf803) · [Umsetzungsplan](PRODUCT_ROADMAP.md) · [Prüfprotokoll](VALIDATION.md)

Ein Kalibrierverantwortlicher muss bei der Übergabe eines Winterversuchs erklären können, welche Steuergeräte zum vereinbarten Fahrzeug gehören, welche Kalibrierungen sich geändert haben und auf welchen Revisionen die Prüfentscheidungen beruhen. Ein zweites Team soll dieselbe Zuordnung nach weiteren Änderungen selbst reproduzieren können. Diese Produkthypothese prüfen wir zuerst an künstlichen Daten.

## Evidenz und Grenzen

Recherche vom 22.12.2026 mit Ergänzungen vom 27.12.2026. **Herstellerangaben** beschreiben angebotene Funktionen. **Praxisberichte** dokumentieren öffentlich beschriebene Arbeitsweisen. **Referenzen** liefern Begriffe und Prüffragen. **Messungen** betreffen den verlinkten Entwicklungsstand. Alle Zielwerte und Prioritäten im Plan sind eigene Vorschläge.

| ID | Quelle und Fundstelle | Öffentliche Beobachtung | Grenze der Ableitung |
| --- | --- | --- | --- |
| A | [AVL CRETA](https://www.avl.com/en-at/testing-solutions/all-testing-products-and-software/connected-development-software-tools/avl-creta) · Calibration Variant Management, Dashboard, SaaS, Flexible Automated Variant Calibration | AVL beschreibt zentrale Kalibrierdaten, Zuordnung zur Fahrzeugrevision, Varianten, Vorlagen, Ausreißersuche, viele Datensätze im Dashboard, globale Zusammenarbeit und ein CI-Toolkit. | Anbieterbeschreibung. Keine gemessene Leistung, kein Nachweis konkreter Schnittstellenversionen oder eines Einsatzes bei einem bestimmten OEM. |
| AU | [Audi A5, E³ 1.2](https://uploads.audi-mediacenter.com/system/production/uploaded_files/32299/file/730d47929de1e0bc793c3e2a7aa47d3e9410cdbe/240716_A5_Basisinfo_short_EN.pdf#page=11) · Juli 2024, S. 11 | Audi beschreibt fünf Hochleistungsrechner für mehrere Funktionsdomänen. | Motiviert einen domänenübergreifenden Test. Die fünf synthetischen xCUs bilden keine Audi-Topologie nach. |
| BM | [BMW Group, Neue Klasse](https://www.press.bmwgroup.com/deutschland/article/detail/T0448372DE/vier-superbrains-fuer-die-neue-klasse%3A-intelligenter-effizienter-leistungsfaehiger?language=de) · Abschnitt zu CodeCraft | BMW beschreibt eine integrierte Entwicklungsumgebung und bis zu 200.000 Software-Builds pro Tag in der Spitze. | Begründet die Frage nach Automatisierung. Daraus folgt weder eine Kalibrierdatenrate noch ein Leistungsziel für diese App. |
| VW | [Volkswagen Group, RV Tech Wintererprobung](https://www.volkswagen-group.com/en/press-releases/software-defined-vehicles-joint-venture-rv-tech-successfully-completes-winter-testing-20235) · 27.03.2026 | Teams von Volkswagen, Audi, Scout und RV Tech prüften Elektronik und Software an Referenzfahrzeugen über mehrere Monate und Standorte. | Eine solche Übergabe ist ein plausibles Szenario. Die tatsächlich eingesetzten Kalibrierwerkzeuge und Freigabewege bleiben offen. |
| CM | [VDA QMC, Automotive SPICE 4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) · SPL.2.BP1–5, SUP.8.BP4–8 | Release-Inhalt, eindeutige Identifikation, kontrollierte Bestandteile, Freigabe, Baselines, Konsistenz und Wiederherstellung sind prüfbare Prozessaspekte. | Ein Produktmerkmal ergibt keinen Prozessfähigkeitsgrad. |
| R | [UN-Regelung Nr. 156, EU-Veröffentlichung 2021/388](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42021X0388) · 7.1.1.2–7.1.1.6 | Prüffragen an Hersteller betreffen u. a. Softwarestände, Integritätsdaten, Hardware, RXSWIN vor und nach Änderungen, Abhängigkeiten und Zielfahrzeuge. | Die zitierte Fassung dient zur Herleitung. Gültige Fassung und Anwendungsbereich sind projektspezifisch zu klären. Ein Parameterattribut belegt keine RXSWIN-Zuordnung am Fahrzeug. |
| M | [ASAM MCD-2 MC](https://www.asam.net/standards/detail/mcd-2-mc/) · Overview | A2L beschreibt ECU-Variablen, Zugriff, Layouts und Umrechnungen einschließlich mehrdimensionaler Daten. | Einzelne Schlüsselwörter belegen keine vollständige Kompatibilität. |
| C | [ASAM CDF](https://www.asam.net/standards/detail/cdf/) · Overview | Übertragbare Parameterwerte umfassen Kennlinien, Kennfelder sowie Qualitäts- und Prozessmetadaten. | Das interne JSON ist kein CDF-Austauschformat. |
| Q | [ISO 26262-8:2018](https://committee.iso.org/standard/68390.html) und [NIST SSDF 1.1](https://csrc.nist.gov/pubs/sp/800/218/final) · jeweils Abstract | Vertrauen in Werkzeuge und der sichere Entwicklungsprozess sind getrennte Untersuchungsgegenstände. | Ausgangspunkte für eine unabhängige Bewertung. Keine Zertifizierung oder pauschale Pflichtbehauptung. |

Es liegen weder Ausschreibungen dieser Hersteller noch eine unabhängige Vergleichsinstallation vor. Aussagen über Kaufinteresse oder Wettbewerbsvorsprung wären verfrüht. Der Produktvergleich bleibt auf dokumentierte Arbeitsabläufe beschränkt.

## Befunde am Ausgangsstand

**Reproduzierter Fehler.** In einer lokalen Ausführung mit [Testdaten](../tests/fixture.ts) wurden Base, Box und Brake auf drei xCUs freigegeben. Danach wurde Winter von Base ohne neue Werte abgezweigt. Das Kommando zur Bündelung speicherte Winter. Die Fahrzeugansicht meldete Base. Der [damalige Leseweg](https://github.com/Upgrade92/SolveEtCalibra/blob/60f6e8ab8e17abc33ba1c931a5ce57e1c14bf803/src/projection.ts) folgte dem Autor der Revision. Mehrere Zweige können sich denselben Hash teilen. Die korrekte Zuordnung benötigt deshalb den Namen aus dem Bündelungsereignis und den eingefrorenen Hash aus der xCU-Zuordnung.

**Reproduzierte Lücke.** Anschließend akzeptierte die Engine Winter und Box allein. Dies ist ein zulässiges eigenständiges Fahrzeug. Als Folgestand würde Brake fehlen. Am Ausgangsstand gab es kein Feld für diese Absicht. Eine pauschale Pflicht, alle Projekt-xCUs zu übernehmen, würde unabhängige Fahrzeuglinien vermischen.

**Leistungsgrenze.** [Lokale Messreihen P4.11–13](VALIDATION.md) zeigen im Median 147,9 ms bis zur Übersicht mit 200 kleinen Varianten und 1.408 Ereignissen. Der Offline-Neustart lag unter derselben Last bei 1.387,3 ms. In einer getrennten Reihe mit 100.000 Parametern betrug der Median der p95-Bildabstände 50,5 ms. Die beiden Lasten wurden getrennt getestet. 60 FPS und das Verhalten bei vielen unabhängigen Großständen bleiben offen.

## Von der Lücke zum ausführbaren Test

Der Befund bezieht sich jeweils auf den Ausgangsstand. Die Etappen mit Zuständigkeiten und Abnahmegrenzen stehen im [Produktplan](PRODUCT_ROADMAP.md).

| ID · Grundlage | Vorhanden und Ausfallmechanismus | Umsetzung und entscheidende Gegenprobe | Etappe |
| --- | --- | --- | --- |
| G01 · A, CM | Gemeinsamer Hash kann zum falschen Zweignamen führen. | Mitgliedsname und Freigabevariante getrennt führen. Nach Umbenennung und späteren Werten bleiben beide Zuordnungen bytegleich. | E1 |
| G02 · AU, CM | Zwei freigegebene xCUs genügen auch nach einem Fünferstand. Eine Ersetzung bleibt unbemerkt. | Explizite Referenz im Journal. Mengengleichheit in der Engine erzwingen. Weglassen, Hinzufügen, doppeltes Belegen und Austausch bei gleicher Anzahl einzeln testen. | E1 |
| G03 · A, VW | Der Dialog blendet nicht freigegebene Zweige aus. Der Pilot erfährt dort keinen Grund. | Alle Kandidaten mit Fehlwerten, Befunden, Review und Freigabestatus darstellen. Ein ausgeblendeter Fehler bleibt bei Filterung wirksam. | E1 |
| G04 · CM, R | Das Audit enthält Einzelereignisse. Eine Suche nach heutigem Namen kann eine spätere Freigabe zuordnen. | Früheres Fahrzeug aus dem Journalpräfix rekonstruieren, Freigabe und ggf. Review auf denselben Hash binden. Veränderte Attribute und Prüfsummen vor und nach dem Wechsel zeigen. | E1 |
| G05 · BM, CM | Die CLI prüft aktuelle Zweige. Eine Änderung nach der Auslieferung verfälscht eine rückwirkende Aussage. | Eigener Auftrag mit Fahrzeug-ID, optional verlangter Referenz und externer Manifestdatei. Replay und exakter Vergleich. Ein verändertes Byte ergibt einen roten Job. | E1 |
| G06 · VW | Ein lokales Projekt je Origin. Ein Vorführimport könnte den Arbeitsstand ersetzen. | Isoliertes, wiederholbares Beispiel mit identischem Domänenpfad. Danach getrennte Projektspeicher. Parallel geöffnete Projekte, Quotenfehler und Absturz beim Wechsel testen. | E1, E2 |
| G07 · R, AU | Gleiche xCU-Namen können unvereinbare Hardware oder Software enthalten. | Versionierte Sollkonfiguration mit HW-ID, SW-Artefakt, zulässigen Abhängigkeiten und Variantenmerkmalen. Zwei einzeln gültige, gemeinsam verbotene Versionen müssen scheitern. | E3 |
| G08 · R | Freie Attribute lösen lokale Reviews aus. Eindeutige RXSWIN-, Typ- und Zielzuordnung fehlen. | Kontrolliertes Register und Zuordnung vor und nach der Änderung. Fehlende, mehrdeutige oder widersprüchliche Zuordnung im Pflichtprofil sperren. | E3 |
| G09 · M | [A2L-Profil](../src/formats.ts) und [Bildformate](../src/image.ts) sind begrenzt. Ein gültiger Skalar belegt keine Kennfeldtreue. | Referenzfälle mit Achsen, Kurven, Kennfeldern, Skalierung, verbalen Tabellen, Bytefolge und Adressgrenzen. Bestehende HEX- und S-Record-Dateien auf unerwartete Änderungen außerhalb der freigegebenen Bytes und Satzprüfsummen prüfen. Jede Zelle durch unabhängiges Werkzeug zurücklesen. Unbekannte Layouts vor Übernahme abweisen. | E4 |
| G10 · C | JSON und SQLite erhalten interne Historie. Drittsysteme benötigen Werte samt Reifegrad. | CDF-Profil mit Einheiten, Achsen und Qualitätsmetadaten. Import, Export und Gegenimport. Nicht übertragbare Felder vor Speicherung melden. | E4 |
| G11 · A, VW | [Vorlagen](../src/templateTrace.ts) sind rückverfolgbar. Auswahl der Varianten und Kontrolle nach Vererbung bleiben manuell. | Wirkungsanalyse einer Komponentenversion über alle abhängigen Zweige. Unzulässiges Ziel auf letzter Seite blockiert die gesamte geplante Übernahme. | E5 |
| G12 · A | [Vergleichsgruppen](../src/peers.ts) sind manuell. Physikalisch unpassende Serien können unauffällig wirken. | Versionierte Gruppenkriterien und fachliche Regeln mit Grund, Stichprobe, Ausnahmen und Verantwortlichen. Einheitenfehler, geringe Stichprobe und absichtlich eingesäte Fehler getrennt auswerten. | E5 |
| G13 · A, CM | [Aufgaben](../src/taskPolicy.ts) und formale Freigaben sind unabhängig. Fehlende Prüfstandsberichte sperren heute keine Freigabe. | Testlauf-ID, Artefaktdigest, Gültigkeitsbereich, Ablauf und Entscheidung an die Revision binden. Neuer Hash oder Widerruf entwertet den Prüfbeleg. | E5 |
| G14 · A, BM | Datei-CLI und lokaler Worker bilden keinen zentralen Dienst. Wiederholte Anlieferung könnte doppelte Entscheidungen erzeugen. | Versionierter Importvertrag, Idempotenz, Konfliktantwort, Build-ID und maschinenlesbare Regeln. Identische Wiederholung bleibt wirkungslos, abweichender Inhalt mit derselben ID scheitert. | E6 |
| G15 · A, Q | Jede Person kann Rollen wechseln. Ein lokales Journal kann vollständig ersetzt werden. | Betreiberseitige Identitäten, mandantengebundene Rollen, personelle Funktionstrennung und unabhängig verwahrte signierte Belege. Selbstfreigabe und Fremdmandant sperren, widerrufene Rechte online erneut prüfen. | E6 |
| G16 · A, CM | [Lokale Speicherung](../src/storage.ts) erkennt Tabkonflikte. Standortübergreifende Konflikte und Wiederanlauf bleiben offen. | Verbindliche Reihenfolge beim Betreiber, lokale Entwürfe, überprüfter Abgleich, Sicherungs- und Rückspielübung. Offline-Konflikte dürfen keinen Stand überschreiben. | E6 |
| G17 · A, BM | Kleine Varianten und große Einzelstände lassen sich nicht auf kombinierte Last hochrechnen. | Referenzhardware, kalte und warme Läufe, Antwortperzentile, Spitzenspeicher einschließlich WASM, Quoten und Wiederanlauf. Gleicher Export vor und nach Neustart. | E2, E7, E8 |
| G18 · Q, CM | CI, SBOM, Tests und lokale Dokumentation existieren. Unabhängige Eignungsbewertung und Betriebsnachweise fehlen. | Fehlermöglichkeitsanalyse pro Nutzungsfall, Rückverfolgbarkeit, unabhängige Sicherheits- und Fachprüfung, Wiederherstellung und Rücknahme einer fehlerhaften Version üben. | E7, E8 |

## Stand nach dem öffentlichen E6-Vertrag

Die Tabelle oben beschreibt den Ausgangsstand. Für G14–16 stehen [Vertrag 1.0.0](ENTERPRISE_CONTRACT.md), [Beispielnachrichten](../contracts/e6/openapi.json) und [ausführbare Gegenproben](../tests/enterprise-contract.test.ts) bereit. G14 unterscheidet eine identische Wiederholung von einer neuen Nutzlast unter gleicher Kennung. G15 enthält die Bindung der Freigabe an die Person und den Stand. G16 erfordert für zwei gleichzeitige Offline-Änderungen in beiden möglichen Buchungsreihenfolgen genau einen Gewinner und einen expliziten Konflikt. Die Prüfungen arbeiten mit festgelegten Sollentscheidungen. Die tatsächliche Isolation, Signaturen, unterbrechungssichere Speicherung und Wiederherstellung sind beim Betreiber noch zu belegen.

Der [Abgleich über 18 Antworten](ENTERPRISE_CONFORMANCE.md) ergänzt G14–16. Er erkennt beispielsweise den falschen Mandanten bei gleichen Projekt- und Importkennungen, einen trotz Rechteentzug erneut ausgelieferten Beleg und einen durch eine spätere Version verfälschten Konflikt. Die [Gegenproben](../tests/enterprise-conformance.test.ts) verändern einzelne Beobachtungen. Eine korrekte Antwortfolge allein schließt eine doppelte Buchung im Speicher nicht aus.

Der [Wiederanlauftest](ENTERPRISE_RECOVERY.md) hält alle Antworten konstant und variiert stattdessen vier synthetische Auszüge. Bei G14 deckt er fehlende und doppelte Buchungen auf, bei G15 die erneute Verwendung einer Challenge und bei G16 einen zurückgesetzten Versionszähler oder einen überschriebenen Konflikt. Die [Tests](../tests/enterprise-recovery.test.ts) prüfen beide Mandanten und jede gespeicherte Antwortprüfsumme. Offen bleiben echte Ausfallversuche und ein unabhängig erhobener Datenbank- und Journalabgleich im privaten Betrieb.

G11–13 haben einen [lokalen Prüfpfad](VARIANT_SERIES.md). Die [Sammelbuchung](../tests/variant-series.test.ts) umfasst 200 Zielzweige und stoppt auch bei einem isolierten Fehler am letzten Ziel. Die Beispielserie enthält einen absichtlich übersehenen Regelverstoß und einen Fehlalarm der statistischen Auswertung. Die [Berichtspflicht](../tests/bench-evidence.test.ts) sperrt neue Verwendungen bei unpassenden, abgelaufenen oder widerrufenen Belegen. Der [Browserablauf](../e2e/series.spec.ts) prüft den Neustart offline. Reale Messdaten, verifizierte Identitäten und Laufzeiten auf Zielhardware stehen aus.

Für G09 und G10 gibt es jetzt ein [abgegrenztes Profil mit synthetischen Eingaben](EXCHANGE_PROFILE.md). Der [Referenzleser](../scripts/read-exchange.py) und [GNU-Binutils-Vergleich](../scripts/check-exchange.mjs) prüfen die erwarteten Adressen, Zellwerte und Datensatzgrenzen. Die XML-Übernahme setzt die eigene Profilerweiterung voraus. Für die Pilotabnahme fehlen ein repräsentativer Korpus aus dem Zielwerkzeug, dessen Gegenimport sowie eine unabhängig bestätigte Abdeckung zusätzlicher Integritätsprüfungen. Die lokale Bestätigung ersetzt diesen Nachweis nicht.

G07 und G08 haben einen [lokalen Prüfpfad](INTEGRATION_RULES.md) mit einem synthetischen [Orion-Modell](../examples/e3/orion-model.json). Die bedingte Pflicht für THM_01 und die Sperre von zwei einzeln erlaubten Softwareständen sind getrennte Entscheidungen. Der Soll-Ist-Abgleich reicht bis zu den historischen Revisionshashes und RXSWIN-Zuordnungen. Eine vom Hersteller bestätigte Regelquelle und unabhängige Messdaten sind weiterhin offen.

Bei G06 ergänzen [lokale Projekte](../src/projects.ts) und [getrennte Ablage](../src/storage.ts) den isolierten Winterversuch. Die [Browserprüfung](../e2e/projects.spec.ts) testet getrennte Stände, Rückspiel, Speicherausfall und Wiederanlauf. Die Last- und Betriebsziele aus G17 bleiben für E7 und E8 offen. Für G07 und G08 fehlen weiterhin ein fachlich freigegebenes Sollmodell und unabhängige Referenzentscheidungen.

Die [vier Videoanleitungen](demos/README.md) machen diese Abläufe mit synthetischen Beispielen zugänglich. Die fachliche Erprobung mit Erstnutzern bleibt offen. Der [Produktplan](PRODUCT_ROADMAP.md) trennt den lokalen Umfang von den geplanten privaten Erweiterungen. Vor einem Mehrpersonenpilot bleiben Mandantentrennung, verbindliche Identität und Betreiberbelege zwingend. Für die spätere Übergabe kommen die Abnahme der Schnittstellen, das Qualifizierungspaket, die Lizenzprüfung und die Wiederanlaufübung hinzu.

## E7 · Was eine verspätete Meldung bewirken darf

Ein bestätigter Import kann mehrere spätere Statusmeldungen auslösen. In der [E7-Gegenprobe](ALM_EVENTS.md) würde eine erneute Anwendung der fünften Zustellung den bereits geprüften Vorgang auf „In Prüfung“ zurücksetzen. Die [Tests](../tests/alm-events.test.ts) trennen daher die wiederholte Antwort zum alten Vorgangsschritt vom aktuell gültigen Stand. Eine neue ID für dieselbe alte Version stoppt den Lauf. Die Entscheidung bleibt an den historischen Import gebunden, selbst wenn ein späterer Import dieselbe Revision und denselben Nachweishash trägt. Echte Zustellung, dauerhafte Zuordnung und Wiederanlauf mit den Zielsystemen sind weiterhin offen.

## E7 · Wenn derselbe Text zwei Rohwerte verdeckt

Die [E4-Texttabelle](EXCHANGE_PROFILE.md) bildet alle Codes von 21 bis 30 auf „Hot“ ab. Eine rein visuelle Abnahme würde beim Wechsel von 22 auf 23 keinen Unterschied erkennen. Der [E7-Vergleich](EXCHANGE_ROUNDTRIP.md) prüft deshalb zusätzlich den konkreten Code, sämtliche Intervalle und den Ersatztext. Bei einem Kennfeld bleibt selbst ein identischer Zellwert unzureichend, wenn die Achsen vertauscht sind. Der getrennte [Python-Leser](../scripts/check-roundtrip.py) prüft die physischen Koordinaten und rekonstruiert das Speicherabbild aus den Rückwerten. Zu G18 fehlen weiterhin unabhängig erhobene Beobachtungen aus den vereinbarten Zielwerkzeugen und die Bewertung durch die Qualitätssicherung.

## OEM-Vergleich nach P4.27

[Geprüfte Ausgangsversion](https://github.com/Upgrade92/SolveEtCalibra/tree/7d243e78792cf7ac1d1fc142c26130a76db06dec) · [Produktplan](PRODUCT_ROADMAP.md) · [Pilotversuch](OEM_PILOT.md)

**Welche Arbeit würde ein Team tatsächlich anders machen?** Eine Kalibrierung entsteht im Applikationswerkzeug. Bei der Übergabe muss ein anderes Team erklären können, welche Fahrzeugstände von einer Änderung betroffen sind und welcher Nachweis noch gilt. Dafür vergleichen wir die folgenden Aufgaben getrennt. Die Quellen belegen den angebotenen Umfang, keine gemessenen Unterschiede zu SolveEtCalibra.

| Aufgabe und Herstellerbeleg | Konsequenz für den Pilotversuch |
| --- | --- |
| [AVL CRETA](https://www.avl.com/en-at/testing-solutions/all-testing-products-and-software/connected-development-software-tools/avl-creta) beschreibt die Zuordnung zur Fahrzeugrevision, Variantenprüfung und Einbindung in CI/CD. | Eine Revision mit unveränderter RXSWIN ändern. Im automatischen Prüflauf und bei der zweiten Person müssen dieselben zusätzlich betroffenen Steuergeräte erscheinen. |
| [Vector vCDM](https://www.vector.com/de/product/vcdm/) beschreibt verteilte Teams, Arbeitspakete, Parameterberechtigungen und die Migration auf eine neue A2L. | Bei einer A2L-Änderung dürfen frühere Rechte und Prüfungen nicht unbesehen auf gleichnamige neue Parameter übergehen. Zwei Standorte, Rechteentzug und Rücksicherung im selben Versuch prüfen. |
| [ETAS INCA](https://www.etas.com/en/products-services/data-acquisition-processing-tools/software-products/inca-software-products/) umfasst Messung, Applikation und Flashen. [EHANDBOOK](https://ehandbook.etas.com/docs/ehandbook/12.2/tutorials-nav/interoperability_with_ETAS_INCA.html) zeigt INCA-Werte im Funktionsmodell. | Den Anwender vom geänderten Parameter zur passenden Funktionsdokumentation, zum Messkanal und zum Prüfbericht führen. Bei anderer Modellversion den Verweis als ungeklärt ausweisen. |
| ETAS beschreibt [INCA eCDM](https://www.etas.com/de/produkte-und-dienstleistungen/tools-zur-datenerfassung-und-verarbeitung/software-products/inca-software-produkte/ecdm/) als Schnittstelle zu zentralen Speichern. [INCA-QM-BASIC](https://docs.etas.com/inca/docs/V7.6/EN/Subsystems/qmbasic/Content/Topics/KON_Uebersicht_PaCo.htm) und [CANape, S. 18](https://www.vector.com/dam/jcr%3A67ae5dbf-fe3c-4ea5-8008-d285fa47eeb2/CANape_ProductInformation_EN.2026-06-29-07-00-35.pdf#page=18) beschreiben Metadaten beim Dateiaustausch. | Zuerst den Dateirundlauf mit Reifegrad und Kommentaren abnehmen. Parallel API-Zugang, unterstützte Versionen, Rechte und Lizenz für eCDM klären. Die öffentliche Beschreibung belegt keine Kompatibilität mit unserem Profil. |

### Sechs offene Entscheidungen

| Bereich | Beobachtung im Repository | Was den Befund widerlegen oder schließen würde |
| --- | --- | --- |
| [Synchronisation](PRODUCT_ROADMAP.md#offline-entwürfe-und-verbindliche-synchronisation) · G14, G16, G17 | [SQLite im Browser](../src/storage.ts) nutzt OPFS oder IndexedDB. Der [E6-Vertrag](ENTERPRISE_CONTRACT.md) beschreibt fünf Pfade für bereits hinterlegte Artefakte. Transport der Dateien und Abgleich lokaler Entwürfe sind offen. | Echte parallele Sitzungen mit getrennten Mandanten. Auftrag, Datenbank, Bestand der Dateien und Journal nach Ausfall und Wiederholung unabhängig abgleichen. |
| [Identität](PRODUCT_ROADMAP.md#identität-und-unabhängig-prüfbares-journal) · G15 | [Lokale Rollen](../src/core.ts) und [synthetische Entscheidungen](../contracts/e6/orion-plan.ts) belegen keine Identität. Eine neu geschriebene, in sich konsistente Historie braucht eine unabhängige Vergleichsquelle. | Rechteentzug vor der Buchung, ausgetauschter Beleg und verkürztes Journal nach Rücksicherung werden auch bei plausiblen API-Antworten erkannt. |
| [A2L und Abbilder](PRODUCT_ROADMAP.md#seriendaten-aus-a2l-und-vollständigen-abbildern) · G09–10 | [parseA2L und readImage](../src/formats.ts) verlangen direkte Ablagen und beim Werteimport vollständige Zuordnung aller gelieferten Bytes. Der [Decoder](../src/image.ts) begrenzt das Bild auf 2.000.000 Bytes. [SEC-CDFX/1](EXCHANGE_PROFILE.md) braucht die eigene Erweiterung `sec-data`. | Ein unabhängiger Leser bestätigt Adressen, Achsen, Rohwerte und Qualitätsdaten eines vereinbarten Zielprofils. Nicht rekonstruierbare Werte bleiben ausdrücklich ungeklärt. |
| [OEM-Signatur](PRODUCT_ROADMAP.md#integritätsprüfung-und-oem-signatur-für-hex-und-s19) · G09, G15 | [patchImage](../src/patch.ts) prüft `unsigned === true`. Das ist eine Erklärung des Bedieners. Die Kontrolle der Satzprüfsummen erkennt keine OEM-Signatur oder deren Abdeckung. | Nur eine autorisierte Herstellerkette darf ein geschütztes Zielabbild erzeugen. Ein zweiter Prüfer kontrolliert das Endprodukt einschließlich aller erlaubten Änderungen. |
| [Prüfstand](PRODUCT_ROADMAP.md#messung-und-gerätezugriff-in-getrennten-stufen) · G13 | [Prüfberichte](VARIANT_SERIES.md) sind an Revisionen gebunden. Der Hash einer Messdatei allein zeigt weder die angeschlossene ECU noch die aktive Speicherseite oder den Messzeitpunkt. | Ein unabhängiger Prüfstandsversuch erkennt die falsche ECU, einen Seitenwechsel und alte Messwerte trotz korrekter Dateiprüfsumme. |
| [Integration und Qualifizierung](PRODUCT_ROADMAP.md#live-anbindungen-und-qualifizierungspaket) · G08, G10, G18 | [ALM](ALM_EVENTS.md) prüft synthetische Zustellungen. [E7](../contracts/e7/bench-map.json) beschreibt `ECU_02`. Im [Orion-Iststand](../examples/e3/orion-pass.json) kommen nur `ECM_01` und `TCM_01` vor. | Zwei gültige, sachlich getrennte Nachweise als Paar zurückweisen. Ein gemeinsames Referenzprojekt von Auftrag bis Fahrzeug beidseitig auflösen und anschließend am Zielsystem unabhängig wiederholen. |

### Bezugspunkte für die Abnahme

- [ASAM MCD-2 MC, Syntax und Schlüsselwörter](https://www.asam.net/standards/detail/mcd-2-mc/wiki/) beschreibt `/include`, Achsen, Masken und Umrechnungen. [ASAM CDF](https://www.asam.net/standards/detail/cdf/) berücksichtigt auch Qualitäts- und Prozessdaten. Version und unterstützte Teilmenge vorab festlegen.
- [ASAM XCP](https://www.asam.net/standards/detail/mcd-1-xcp/), [UDS-Sitzung und Transport](https://www.iso.org/standard/77322.html) und [ASAM MDF](https://www.asam.net/standards/detail/mdf/) betreffen getrennte Teile des Prüfstands. Ein lesbares Messarchiv belegt keinen funktionierenden Gerätezugriff.
- [OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html), [WebAuthn](https://www.w3.org/TR/webauthn-3/) und [NIST SP 800-53 Rev. 5, AU-9](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) dienen als Entwurfsreferenzen für Anmeldung, vorgangsgebundene Bestätigung und geschützte Protokollierung. Die Freigabepolitik legt der Betreiber fest.
- [UN R156, 7.1.1–7.1.2 in der EU-Veröffentlichung 2021/388](https://eur-lex.europa.eu/eli/reg/2021/388/oj/eng/pdf#page=5) betrifft das Änderungsmanagement des Herstellers. [ISO 26262-8:2018](https://www.iso.org/standard/68390.html) behandelt unter anderem Vertrauen in den Werkzeugeinsatz. [Automotive SPICE 4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf) liefert Prüffragen zu Änderungsanträgen (SUP.10), Konfigurationen (SUP.8) und Auslieferung (SPL.2). Die projektspezifische Bewertung erfordert die maßgeblichen Ausgaben und die zuständigen Fachstellen.

## Pilotgespräche und fairer Vergleich

Für ein Erstgespräch je eine konkrete Entscheidung vorführen. In einem domänenübergreifenden Integrationsgespräch (AU) fällt ein fehlendes Steuergerät auf. Im Gespräch zur Build-Automatisierung (BM) scheitert ein ausgetauschtes Manifest. Bei einer Versuchsübergabe (VW) wird der Stand vor den letzten Änderungen reproduziert. Vor einem Pilotversuch sind die reale Topologie, führenden Identifikatoren, genehmigten Werkzeuge, Pflichtberichte und erlaubten Datenflüsse mit dem Betreiber zu klären.

Ein Vergleich braucht dieselben zugelassenen Eingaben und Sollentscheidungen, dokumentierte Werkzeugversionen, gleichwertig eingewiesene Nutzer und abwechselnde Reihenfolge. Je Aufgabe Erstversuch, Zeit bis zur korrekten Entscheidung, Fehlfreigaben, Rückfragen und verlorene Metadaten protokollieren. Abbrüche separat zählen. Ergebnisse erst nach Gegenprüfung und Freigabe veröffentlichen.

## E7 · Reichweite des Nachweisindex

Für G08 und G18 trennt [P4.28](QUALIFICATION_EVIDENCE.md) den Werkzeugtest von den Fahrzeugnachweisen. Bei einem simulierten Widerruf von `proof-042` bleiben der Werkzeugtest, der beobachtete Iststand und das historische Manifest zugeordnet. Die Entscheidung und die darauf verweisenden Aufträge müssen erneut geprüft werden. Der [Pilotversuch](OEM_PILOT.md) verlangt darüber hinaus eine gemeinsame Datenquelle für den Änderungsauftrag und die betroffenen Fahrzeugstände sowie eine unabhängige Prüfung der Originale.

## E7 · Reichweite des gemeinsamen Projektfalls

[P4.29](CHANGE_TRACE.md) deckt die Zuordnung innerhalb eines synthetischen Projekts ab. Die Prüfung trennt eine A2L-konforme Änderung außerhalb des Auftrags von einem zulässigen Delta. Der Rückweg vom widerrufenen Bericht findet zwei Fahrzeuge trotz unterschiedlicher Begleitsteuergeräte. Die frühere Entscheidung bleibt erhalten. Offen bleiben der Vergleich gegen Originale aus den führenden Systemen, die tatsächliche Unabhängigkeit der Prüfer und die Messung des Aufwands für den [ersten Pilotversuch](OEM_PILOT.md).

## E7 · Was die Teamübung belegt

[P4.30](PILOT_CASES.md) zeigt für G18, dass sich Positivkontrollen und Gegenproben mit identischen Prüfregeln an zwei Teams verteilen und vollständig einschließlich aller Abbrüche auswerten lassen. Der Fallsatz ist öffentlich. Beide Ansichten laufen im selben Browserprodukt. Offen bleiben die unabhängige Werkzeugbewertung, ein geschützter Prüfplan beim Betreiber und der Vergleich gegen dessen heutigen Ablauf mit unbekannten Originalfällen. Die [Abnahmekriterien](OEM_PILOT.md) bleiben unverändert.

## G18 · Werkzeugbewertung des lesenden Pilotfalls

Mit [P4.31](QUALIFICATION_KIT.md) lässt sich für sieben konkrete Fehlwirkungen nachprüfen, welcher Test sie aufdecken soll und ob die Wiederholung denselben Befund liefert. Eine Abweichung im Prüfbericht bleibt erkennbar, auch wenn der Fehlercode stimmt. Die Aussage gilt für die mitgelieferten synthetischen Eingaben.

Offen bleiben insbesondere die Auswahl repräsentativer Daten des Betreibers, eine unabhängige fachliche Beurteilung der Fehlererkennung, die Bewertung der eingesetzten Werkzeugversion und der Nachweis im vorgesehenen Zielsystem. Die [Pilotübergabe](OEM_PILOT.md) benötigt diese Entscheidungen zusätzlich zu einem vollständigen Beispielpaket.

## G18 · Vom vollständigen Beleg zur Pilotübergabe

[P4.32](PILOT_HANDOFF.md) prüft nun, ob Auftrag und Qualifizierungspaket zusammen mit den Nachweisen zu Datenrechten, Vertragsrahmen, Wiederanlauf und Pilotende den vereinbarten synthetischen Umfang abdecken. `DR-05` hält die Zeitziele ein, enthält aber den falschen Auftragsstand. `OBS-01` kann eine Akte mit sechs passenden Belegen sperren. Beide Fehler lassen sich getrennt reproduzieren.

Die Zeiten der Beispielprotokolle tragen keine Aussage über die Leistung eines Kundensystems.

## G18 · Rückgabe an ein zweites Team

Mit [P4.33](PILOT_ARCHIVE.md) kann eine zweite Sitzung die zwölf Dateien ohne Projektzustand prüfen. Ein neu berechnetes Inhaltsverzeichnis verdeckt weder einen fremden Beleg noch einen geänderten Bericht. Zwei intern gültige Archivstände lassen sich erst mit einem vorab getrennt übermittelten Prüfwert der erwarteten Lieferung zuordnen.

Offen bleiben die unabhängige Prüfung der Originalquellen, eine authentisierte Empfangsbestätigung und die Betriebsprobe beim Kunden. Insbesondere fehlen gemessene Zeiten und Verantwortungsnachweise für Eskalation und Rücknahme eines fehlgeschlagenen Updates.

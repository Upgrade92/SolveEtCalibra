# Produktplan · Von der Vorführung zum belastbaren Pilotbetrieb

[Belege und 18 Fehlerbilder](ENTERPRISE_GAP_ANALYSIS.md) · [Prüfprotokoll](VALIDATION.md) · [Entwicklungsstand](../PROGRESS.md)

## Stand am 27.12.2026

E1 und E2 sind als lokale Vorführung und Projektverwaltung umgesetzt. [Direkt zum Winterversuch](https://upgrade92.github.io/SolveEtCalibra/?demo=winter) · [Prüfergebnisse und Grenzen](VALIDATION.md). G01–06 sind für das geprüfte lokale Profil abgedeckt. Bei G17 sind die Trennung und das Rückspielen geprüft. Lastabnahme und Betreiberübung stehen aus. Der lokale Regelpfad für G07–08 ist mit einem synthetischen Modell umgesetzt. Für E4.5 sind die [vier Kurzvideos und ihre interaktive Schrittfolge](demos/README.md) vorgezogen. Das [lokale Austauschprofil 1](EXCHANGE_PROFILE.md) ist für den synthetischen Korpus umgesetzt. Der [lokale E5-Ablauf](VARIANT_SERIES.md) umfasst die 200er-Serie und revisionsgebundene Prüfberichte für G11–13. Ein fachlich freigegebenes E3-Modell, der E4-Gegenimport im Zielwerkzeug, reale Prüfstandsdaten, die Abnahme durch Fachanwender, der private E6-Dienst, die Zielsystemabnahme und das Pilotpaket sind offen.

Die lokale Werkstatt einschließlich der Austauschfunktionen ist auf Deutsch und Englisch bedienbar. [Englischer Einstieg](../README.en.md) und alle 50 Videokapitel teilen sich die bestehenden Abläufe. Die Aufnahmen zeigen die deutsche Oberfläche. Der [öffentliche E6-Entwurf](ENTERPRISE_CONTRACT.md) umfasst die API-Beschreibung, synthetische Vertragstests, den [Abgleich von Antwortfolgen](ENTERPRISE_CONFORMANCE.md) und die [Prüfung der Wiederherstellung](ENTERPRISE_RECOVERY.md). Für E7 sind der [Ereignisvertrag für ALM-Brücken](ALM_EVENTS.md) und der [synthetische Rundlauf für Kalibrierdaten](EXCHANGE_ROUNDTRIP.md) lokal prüfbar. Der nächste öffentliche Schritt ist **P4.28 · E7 Nachweisindex für Tool-Qualifizierung und SUMS**. Die E6-Betriebsabnahme und der Einsatz realer Adapter bleiben offen.

## Priorisierung

**Erstes Ziel ist ein nachvollziehbarer Fahrzeugstand.** In einer kurzen Vorführung muss ein zweites Team eine ausgelassene xCU finden, die betroffenen Revisionen samt Prüfentscheidung nachvollziehen und den exportierten Nachweis lokal reproduzieren können. Diese Kette verbindet Kalibrierung, Fahrzeugverantwortung und Build-Pipeline. Sie ist mit der vorhandenen Offline-Architektur prüfbar. P4.19 trennt die benötigten Arbeitsprojekte und Beispielstände im Browser.

Ein belegter falscher Stand oder drohender Datenverlust hat Vorrang. Dann folgen Voraussetzungen für den nächsten Versuch. Bei gleichem Risiko hat der kürzere unabhängig prüfbare Weg Vorrang. Alle Grenzwerte sind interne Abnahmeziele.

## Etappen und Freigabegrenzen

| Etappe · Priorität | Zuständigkeit und Abhängigkeit | Arbeitspakete | Abnahme und Stoppbedingung |
| --- | --- | --- | --- |
| E1 · P0 · Vorführung | Domäne, UI, CI · auf P4.18 | G01–06 · Variante korrekt binden, Referenz als Sollmenge, Vorprüfung, historisches Manifest, lokaler Prüfjob, isoliertes Beispiel | Fünf xCUs, zwei Stände, ein prüfpflichtiger Wechsel. Alle Gegenproben unten bestanden. Kein Schreibzugriff des Beispiels auf das Arbeitsprojekt. |
| E2 · P0 · Lokale Projekte | Speicher, QA · nach E1 | P4.19, G06, G17 · Projektverzeichnis, stabile Projekt-ID, getrennte SQLite-Ablage, explizite Sicherung, Wiederherstellung und Migration | Bestehendes Projekt bytegleich erhalten. Zwei Projekte mit gleichnamigen Zweigen in zwei Tabs. Abbruch, Speicherknappheit und veraltete Schreibvorgänge verändern kein fremdes Projekt. 100 Wechsel, null Zuordnungsfehler. |
| E3 · P0 · P4.20 | Fahrzeugarchitektur und Prüfstelle · auf E1/E2 | G07–08 · Sollstückliste und Regeln | Jede Sollentscheidung reproduzierbar. Ungeklärte Pflichtmerkmale sperren. |
| E4 · P0 · Datenaustausch | Formatverantwortliche und unabhängiges Referenzlabor · auf E3 | G09–10 · A2L, CDF und In-Place-Patching | Vollständiger Rücklesevergleich. Kein stiller Verlust. |
| E4.5 · P1 · Einstieg | Fachtraining und UI · auf E1/E2, vorziehbar | Tour, Videos und Lesefassung | Vier geprüfte Pfade. Kein Zugriff auf produktive Daten bei der Aufnahme. |
| E5 · P1 · Serien von Varianten | Fachkalibrierung und Testmanagement · auf E3/E4 | G11–13 · Abhängigkeiten, Gruppen, Prüfstandsberichte | Mindestens 200 Ziele. Jede unzulässige Änderung stoppt die ganze Serie. |
| E6 · P0 vor Mehrpersonenpilot | Betreiber, IT-Sicherheit, Integration · nach Entscheidung zur Betriebsform | G14–16 · Enterprise-Server, Identität, API | Zwei Mandanten und zwei Standorte. Keine Selbstfreigabe oder unberechtigte Buchung. |
| E7 · P0 vor Pilotabnahme | Integration und unabhängige Qualitätssicherung · E4–E6 | G17–18 · Brücken und Werkzeugbewertung | Abgenommene Rundläufe, Lastprofil und geprüfte Vorlagen. Kritische Befunde sperren. |
| E8 · P0 vor Übergabe | Betreiber, Lizenzverantwortliche und Pilotkunde · E6/E7 | Installation, Betrieb, Rücknahme und Lizenzpaket | Unabhängige Neuinstallation und Wiederanlauf bestanden. Ohne dokumentierte Freigaben kein Betrieb. |

### Open Core und Verantwortlichkeiten

Dieses öffentliche Repository enthält die lokale Browser-Werkstatt E1–E4.5 unter [AGPL-3.0-only](../LICENSE). Die lokalen E5-Operationen bleiben hier. Zentrale E5-Jobs und alle Multi-User-, Server-, SSO- und HSM-Komponenten sowie die Enterprise-Pakete E6–E8 werden separat in privaten proprietären Repositories entwickelt. Öffentlich bleiben die Schnittstellenbeschreibung und synthetische Vertragstests. Weder private Abhängigkeiten noch Kundendaten gelangen in das Pages-Bündel. Vor jeder geschlossenen Kombination ist die Rechtekette zu prüfen. [Architektur](ARCHITECTURE.md) · [Kommerzielle Lizenzoption](../COMMERCIAL.md)

Für jede Etappe dokumentiert die zuständige Stelle den geprüften Commit, Eingaben, vorab festgelegte Sollentscheidungen, beobachtete Ergebnisse und Abweichungen. **Stopp** sperrt die betroffene Freigabe bis zur Korrektur und erfolgreichen Wiederholung aller betroffenen Gegenproben. Ein fehlender Beleg zählt als offene Abnahme.

## E1 · Abnahmereihenfolge

| Schritt | Versuch | Erfolgskriterium |
| --- | --- | --- |
| E1.1 | Zwei Namen, derselbe Hash. Unvollständige, zusätzliche, doppelte und gleich große falsche xCU-Menge. | Gewählter Name bleibt richtig. Mit Referenz sperrt die Domäne jede Abweichung, auch ohne UI. Eigenständige Altstände bleiben lesbar. |
| E1.2 | Basis, Folgestand und spätere Änderungen einschließlich Projektname. JSON und SQLite erneut öffnen. | Identisches Manifest bis auf Byteebene mit tatsächlicher Freigabe, ggf. Review, Schema- und Wertprüfsummen, Attributen und Referenz. |
| E1.3 | Manifest im lokalen Job gegen vollständiges Projekt prüfen. Ein Byte ändern, falsche Referenz anfordern, Journal beschädigen. | Status 0 für Übereinstimmung, 2 für fachliche Abweichung, 1 für Eingabefehler. Keine Dateipfade oder Kalibrierwerte im Fehlerprotokoll. |
| E1.4 | Vorprüfung und isolierte Wintererprobung im Browser. | Sperre vor dem Speichern sichtbar. Fünf xCUs vor und nach dem Wechsel. Download und lokaler Prüfjob stimmen überein. Arbeitsprojekt nach Beispiel bytegleich. |
| E1.5 | Frische Installation, gesamter Testlauf, Offline-Neustart und ausgelieferte Seite. | Typprüfung, Build, SBOM, Regression und Browserprüfung bestanden. Prüfbericht mit Grenzen und nächstem Arbeitspaket. |

**Weitere Validierung.** Ziel für die moderierte Vorführung sind höchstens fünf Minuten bis zum richtigen Befund und einem geprüften Export bei mindestens vier von fünf erstmals eingewiesenen Fachpersonen. Jede Fehlfreigabe beendet den Versuch. Dieser Benutzertest ist offen. Für die spätere Lastabnahme mindestens 30 kalte und 30 warme Läufe je vereinbartem Profil einschließlich einer kombinierten Last, p50 und p95, Spitzenverbrauch und Fehlerquote dokumentieren. Interne Ausgangsziele für das kleine 200-Varianten-Profil sind p95 unter 500 ms bis zur Übersicht und unter drei Sekunden bis zur Offline-Wiederaufnahme. Die bisherigen Mediane ersetzen diese Prüfung nicht.

## E2 · Abnahme der lokalen Projektverwaltung

| Schritt | Prüfung | Ergebnis |
| --- | --- | --- |
| E2.1 | Migration aus der bisherigen Version für OPFS und IndexedDB | Ursprünglicher Speicherort und Dateiprüfsumme nach Öffnen und Kopieren unverändert. |
| E2.2 | Dieselbe Variante in zwei Projekten und ein dritter Tab mit veraltetem Stand | Getrennte Werte, Entwurf im Ursprung erhalten, veralteter Schreibversuch abgefangen. |
| E2.3 | JSON und SQLite getrennt zurückspielen, neues Projekt aus A2L beginnen | Erneute Exporte bytegleich, eigene ID je Projekt, ursprünglicher Stand erhalten. |
| E2.4 | Quotenfehler, Transaktionsabbruch, fehlende Datei und unbekannte ID | Kein halbfertiger Eintrag, keine stille Ersetzung, intakte Kopie ausdrücklich auswählbar. |
| E2.5 | 100 abwechselnde Offline-Starts des Workers | 100 korrekte Zuordnungen für Projekt-ID, Variante und Rohwert. |

[Prüfaufbau und Einschränkungen](TEST_STRATEGY.md) · [Ergebnisse](VALIDATION.md)

## E3 · Integrationsregeln (P4.20)

1. Der [synthetische Regelkorpus](../tests/integration-rules.test.ts) prüft verbotene Kombinationen, Voraussetzungen, fehlende Belege, falschen Markt, RXSWIN-Wechsel und zwei Modellversionen.
2. Die [versionierte Sollstückliste](INTEGRATION_RULES.md) bindet das Projekt an eine Fahrzeugfamilie, einen Typ und Markt. Gültigkeitszeitraum, Pflicht- und optionale xCUs, Hardwarerevision, Softwarebeleg und RXSWIN-Zuordnung ergänzen die Referenzprüfung. Die Prüfstelle aktiviert die Version. Für eine andere Modellreihe ein eigenes Projekt anlegen.
3. Vorprüfung, Speichern, Manifest und CLI werten dieselben Regeln aus. Der Nachweis nennt Regel-ID, Grund, Sollversion, Inhaltsprüfsumme und geprüfte Iststände. Der [Browserfall](../e2e/integration-rules.spec.ts) prüft Sperre, erlaubte Messung und Offline-Wiederaufruf. Der Prüfjob kann das Modell über `--model-sha256` unabhängig vorgeben.

**Abnahme.** Je Regel mindestens ein positiver und zwei negative Fälle mit unabhängig festgelegten Ergebnissen. Alle verbotenen Kombinationen auch ohne UI gesperrt. Nach einem Modellwechsel bleiben alte Nachweise reproduzierbar. Vor einem Fachpiloten ist ein fachlich freigegebenes Modell erforderlich.

**Stopp.** Fehlende oder mehrdeutige Zuordnung, unbekanntes Pflichtmerkmal, widersprüchliche Regeln, beschädigte Modellversion oder abweichende CLI-Entscheidung. Aus einer A2L folgt keine Gerätefreigabe.

## E4 · Datenaustausch und In-Place-Patching

**P4.21** umfasst [Achsen und verbale Tabellen](../tests/exchange-profile.test.ts), das [CDFX-Profil](../tests/exchange-cdf.test.ts) und [Patch-Kopien](../tests/exchange-patch.test.ts). Der [Browserablauf](../e2e/exchange.spec.ts) ergänzt die Lesetests mit Python und GNU Binutils. [Sollwerte und Grenzen](EXCHANGE_PROFILE.md). Für die fachliche Abnahme bleiben der Rundlauf im vorgesehenen Kundensystem und die unabhängige Bestätigung der Dateien offen.

| Teilpaket | Abnahme | Stopp |
| --- | --- | --- |
| A2L und CDF-Profil | Profilversion, Einheiten, Dimensionen, Achsenreferenzen, Mehrdimensionalität, Layout, Byteordnung, Metadaten und Skalierungstoleranzen vorab registrieren. Referenzwerkzeug liest die exportierten Daten mit denselben Adressen und Rohwerten. | Unbekannte Konstruktion mit Wertwirkung, fehlende Achse, Dimensionsbruch oder stiller Verlust. |
| Verbale Umrechnungstabellen | `COMPU_VTAB` und `COMPU_VTAB_RANGE` mit Einzelwerten, Intervallgrenzen, Lücken und Default-Text gegen den Korpus prüfen. Rückrichtung nur bei eindeutigem Rohwert zulassen. | Überlappungen, widersprüchliche Zuordnungen oder eine automatische Rückrechnung eines mehrdeutigen Texts. |
| Intel HEX und S-Record | Gezieltes Patchen im bestehenden Adressraum auf einer Arbeitskopie. Änderungen auf freigegebene Parameterbytes und betroffene Satzprüfsummen begrenzen. Auch Satzgrenzen, erweiterte Adressen und Big Endian abdecken. Unabhängig zurücklesen und Differenzmenge gegen die Erlaubnisliste prüfen. | Adresslücke, Doppelbelegung, falsche Ausgangsprüfsumme, unklare Signaturabdeckung, geänderter Header, Startsatz, fremdes Firmwarebyte oder unerwartet geänderte Formatierung. Keine Teilausgabe. |

Je Konstruktion und Dateiformat mindestens ein Positiv- und zwei Negativfälle. 100 % der vereinbarten Rohwerte und Adressen exakt. Ein unveränderter Durchlauf muss bytegleich sein. Originaldatei erhalten. Der gewöhnliche Export erzeugt ein neues Parameterabbild. Die optionale Patch-Kopie ist ein getrennter Vorgang und verlangt einen freigegebenen Stand sowie explizit geklärte Signaturabdeckung. Ein Fahrzeugzugriff ist außerhalb des Umfangs.

## E4.5 · Automatisiertes Video-Onboarding und Guided Tour

**Umfang.** Interaktive Schritt-für-Schritt-Hilfe mit einzeln anwählbaren Kapiteln in der UI. Playwright führt Winterversuch, Delta-Merge, lokale SUMS-Freigabe und Wiederherstellung in frischen Profilen aus. Aufnahme, Text und Kapitelmarken verwenden denselben Ablauf. Einstieg über README und Werkstatt, ohne automatische Videodownloads.

**Abnahme.** Vier abspielbare WebM-Dateien von je 45–60 Sekunden. Eingeblendete Schritte, erkennbare Klickziele, lesbare Pausen, Tastaturbedienung und Textzugriff ohne Video. Alle vier Endzustände im Recorder prüfen. Das Öffnen der Hilfe erhält laufende Eingaben. Für die fachliche Abnahme lösen mindestens vier von fünf erstmals eingewiesenen Personen die E1-Aufgabe in fünf Minuten.

**Stopp.** Aufnahmen aus Kundenprofilen, fingierte Prüfergebnisse, unlesbare oder überdeckte Ziele, ein gebrochener Pfad, falsche Freigabe oder Verlust einer Eingabe. Nach Änderungen an den gezeigten Abläufen neu aufzeichnen und nachprüfen.

## E5 · Serien von Varianten (P4.22)

[Bedienung und Berichtsschema](VARIANT_SERIES.md) · [Serientests](../tests/variant-series.test.ts) · [Berichtstests](../tests/bench-evidence.test.ts) · [Browserablauf](../e2e/series.spec.ts)

| Teil | Im lokalen Profil umgesetzt | Ausstehender Praxisnachweis |
| --- | --- | --- |
| G11 | Regelgebundene Auswahl, Vorschau aller Seiten und eine Speicherung der gesamten Serie. | Laufzeit und Speicher mit repräsentativen Kennfeldern und Verzweigungen auf Zielhardware. |
| G12 | Fachgrenzen, Ausnahmen und getrennte Auswertung statistischer Hinweise. | Fachlich bestätigte Grenzwerte und Bewertung von Fehlalarmen an unabhängigen Daten. |
| G13 | Vorgabe je xCU, SHA-256, Revisionsbindung, Gültigkeit und Widerruf. Historie im Fahrzeugmanifest. | Unabhängig verwaltete Messnachweise und verbindliche Berechtigungen. |

**Umfang.** Abhängigkeitsanalyse je xCU, Schema, Regel und Einsatzbereich. Betroffene Varianten und Ausschlüsse vorab auflisten. Sammeländerungen an eine feste Menge von Ausgangsrevisionen binden. Prüfstandsberichte mit ID, Prüfstand, Messkonfiguration, Ergebnis, Dateihash und getesteter Revision verknüpfen.

**Abnahme.** Mindestens 200 Varianten über mehrere Seiten. Alle zulässigen Änderungen gemeinsam buchen und erneut einlesen. Bei einem gesperrten letzten Ziel, abgelaufenen Rechten oder konkurrierender Änderung null Teilbuchungen. Alle bekannten Pflichtverstöße erkennen. Fehlalarme und übersehene statistische Fälle getrennt ausweisen. Nach Wertwechsel gilt ein alter Bericht nur für die alte Revision.

**Stopp.** Unvollständige Vorschau, verdeckte Teilbuchung, ungeklärte Abhängigkeit oder fehlender, veränderter oder falsch zugeordneter Pflichtbericht.

## E6 · Enterprise-Server und kryptografische Identität

**P4.23 · Öffentlicher Vertrag.** [OpenAPI 3.1](../contracts/e6/openapi.json), [synthetische Vertragstests](../tests/enterprise-contract.test.ts) und [acht Schritte in DE und EN](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&lang=de) sind für die Vertragsversion 1.0.0 umgesetzt. Der Fall Graz und Ingolstadt unterscheidet Wiederholung, ID-Kollision und Versionskonflikt. Die Entscheidung nennt Identität, Rolle, Standort, Revision, Sollmodell, Nachweis und Belegreferenz. Die Tests setzen das Ergebnis einer externen Signaturprüfung als Eingabe voraus.

**P4.24 · Abgleich.** Der [Prüfplan](../contracts/e6/orion-plan.ts) bindet 18 synthetische Antworten an zwei Mandanten und zwei Standorte. Die [Folgetests](../tests/enterprise-conformance.test.ts) erkennen vertauschte Mandanten, veränderte Wiederholungen und eine irrtümliche Offline-Buchung auch bei einzeln zulässigen Nachrichten. [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&trace=1&lang=de) und [CLI](ENTERPRISE_CONFORMANCE.md) zeigen die erste Abweichung. Originalprotokolle und Betriebsnachweise bleiben privat.

**P4.25 · Wiederanlauf.** Die [Wiederanlauftests](../tests/enterprise-recovery.test.ts) vergleichen die Antworten aus P4.24 mit [vier getrennten synthetischen Zustandsauszügen](../examples/e6/orion-recovery.json). [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&recovery=1&lang=de) und [CLI](ENTERPRISE_RECOVERY.md) prüfen die einmalige Buchung je Mandant, die gespeicherten Konflikte, den Verbrauch der Challenge und die Bindung der Ergebnisse. Fehlende oder doppelte Einträge, geänderte Belege und unbegründete Versionssprünge stoppen den Vergleich. Die echte Rücksicherung und der unabhängige Abgleich mit dem Betreiberjournal bleiben Voraussetzung für die Betriebsabnahme.

**Umfang.** Zentrale Mandanten-Datenbank, SSO über OIDC, serverseitige Rechte und Funktionstrennung. Lokale Dropdown-Rollen verlieren im Dienst jede Autorität. Die Freigabe bindet Mandant, Person, Rolle, Entscheidung, Revision, Sollmodell und Nachweishash. Je Betreiberprofil eine verifizierte WebAuthn-/Passkey-Assertion mit einmaliger, an diesen Vorgang gebundener Challenge oder eine HSM-Signatur über den Freigabedatensatz mit getrennt belegter Person und Berechtigung. Ein Login allein genehmigt keinen Stand. Widerruf, Rotation, unabhängige Prüfung und Archivierung vorsehen.

Die versionierte REST-API mit OpenAPI, Fehlerkatalog, Autorisierung, Idempotenz, Versionskonflikten und Beispielen für Import, Prüfung, Freigabe und Export dokumentieren. Datenfreigabe, Löschung, Netzgrenzen, Schlüsselverantwortung und externe Nachweise mit dem Betreiber vereinbaren.

**Abnahme.** Zwei Mandanten, zwei Standorte. Je freigegebenem Signaturprofil verifizierbarer Originalbeleg und abgewiesene Gegenproben für veränderte Revision, Mandantenwechsel, wiederholte Challenge, Rechteentzug und Selbstfreigabe. Unterbrochene Übermittlung und Wiederholung buchen genau einmal. Gleichzeitige Offline-Änderungen lösen einen expliziten Konflikt aus. Rücksicherung und API-Vertrag im Betreiberumfeld testen.

**Stopp.** Fremdzugriff, ungeprüfte Identität, ersetzbare Entscheidung, fehlende Nachprüfung oder stiller Konflikt. Bei Ausfall des Identitäts- oder Signaturdienstes keine Freigabe.

## E7 · Ökosystem-Brücken und Tool-Qualifizierung

**P4.26 · Öffentlicher Ereignisvertrag.** Die [Vertragstests](../tests/alm-events.test.ts) binden beide synthetischen Vorgänge an Mandant, Projekt, Revision, Quellversion und den historischen E6-Nachweis. [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&lang=de) und [CLI](ALM_EVENTS.md) bestätigen sieben Zustellungen mit genau vier Statuswechseln. Dieselbe Meldung erhält auch nach einem weiteren Wechsel ihre ursprüngliche Bestätigung. Neue IDs für veraltete oder belegte Versionen, Lücken, fehlende Zuordnung, veränderte Wiederholungen und falsche Nachweise stoppen die Prüfung. Keine Meldung kann eine Fahrzeugfreigabe erteilen. Jira- und Codebeamer-Anbindung, Zugangsdaten, Webhook-Betrieb und Zielsystemabnahme bleiben privat.

**P4.27 · Rundlauf für Kalibrierdaten.** Die [Tests](../tests/exchange-roundtrip.test.ts) erzeugen aus dem [E4-Korpus](EXCHANGE_PROFILE.md) die CDFX-Übergabe und vergleichen sie mit einem separat erfassten synthetischen Rückimport. [Kennfeldansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&roundtrip=1&lang=de) und [CLI](EXCHANGE_ROUNDTRIP.md) prüfen elf Zuordnungen einschließlich Typ, Rohwert, Einheit, Achsen und Texttabellen. Ein optionaler zweiter Leser rekonstruiert alle 20 Speicherbytes. Die Ausgabe hält beide Dateiprüfsummen fest. Unbekannte Versionen, falsche Bindungen, fehlende, zusätzliche oder doppelte Einträge und Bedeutungsänderungen stoppen den Lauf. Die privaten Adapter und reale Gegenimporte in vereinbarten INCA- und CANape-Versionen sind separat abzunehmen.

**P4.28 · Nachweisindex für Tool-Qualifizierung und SUMS.** In `tests/qualification-evidence.test.ts` mit einem rein synthetischen Einsatzfall beginnen. Eine versionierte Zuordnung soll Einsatzgrenze, Anforderung, Fehlwirkung, Erkennungsmaßnahme, Test, Ergebnis und Artefaktprüfsumme verknüpfen. Änderungen an RXSWIN, Softwarestand und Prüfnachweis müssen die betroffenen Verweise sichtbar machen. Fehlende, mehrdeutige, veraltete oder widersprüchliche Belege sperren die Vollständigkeitsbestätigung. Auch ein vollständiger Index erteilt keine Qualifikation oder Freigabe. Projektspezifische Bewertungen, Originalbelege und die unabhängige Abnahme bleiben privat.

**Umfang.** Pro Zielversion dokumentierte Import-/Export-Adapter für vereinbarte INCA- und CANape-Austauschformate. Jira- und Codebeamer-Webhooks mit Ereignis-ID, Rückverweis, Wiederholungs- und Fehlerbehandlung. Versions-, Feld- und Einheitenzuordnungen sowie erlaubte Datenflüsse vorab freigeben.

Das Vorlagenpaket umfasst Einsatzgrenzen, Fehlerwirkungsanalyse, Begründung von Tool Impact und Tool Error Detection, Herleitung des Tool Confidence Level (TCL), Qualifizierungsplan, Prüfkorpus, Ergebnisbericht und Änderungsbewertung. Für SUMS ergänzen eine Zuordnung von RXSWIN, Softwareständen, Änderungen, Prüfungen, Freigaben und Aufbewahrung den Nachweisindex. Bezugspunkte sind [ISO 26262-8](https://www.iso.org/standard/68390.html) und [UN ECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update). Die anzuwendenden Ausgaben und der Einsatzkontext sind projektspezifisch festzulegen. Vorlagen allein qualifizieren kein Werkzeug.

**Abnahme.** Zielwerkzeuge bestätigen alle vereinbarten Rundläufe. Doppelte und vertauschte Ereignisse sowie Ausfälle führen zu keiner falschen Statusbuchung. Unabhängige Qualitätssicherung prüft das ausgefüllte Paket einschließlich Bedrohungsmodell, kombinierter Last nach E1-Messplan und Rückverfolgbarkeit jeder Anforderung zum Test.

**Stopp.** Stiller Datenverlust, unkontrollierter Statuswechsel, offene kritische Abweichung, fehlende unabhängige Bewertung oder unbelegte Qualifikationsbehauptung.

## E8 · Pilot- und Lizenzpaket

**Lieferumfang.** Versionierte Docker-/On-Premise-Referenz mit fixierten Images, SBOM, Konfigurationsvorlage ohne Geheimnisse, Migrations- und Rücknahmeweg. Betriebshandbuch mit Rollen, Überwachung, Störungsmeldung und Updates. SLA- und Backup-Runbook mit Verantwortlichen, Eskalationsfristen, Aufbewahrung, Wiederanlaufzeit (RTO) und maximalem Datenverlust (RPO). Vertrag nennt Nutzungsumfang, Laufzeit, Support, Datenrückgabe und Löschung.

**Abnahme-Checkliste für Entwicklungsdienstleister und Tier-1-Zulieferer**

- [ ] Einsatzgrenze, Lizenzkette, Ansprechpartner, Datenfreigaben, SLA, RTO und RPO vorab schriftlich vereinbart.
- [ ] Betreiber installiert in leerer Zielumgebung anhand des Handbuchs und prüft Mandantentrennung, Rollen, Adapter und einen vollständigen Freigabenachweis.
- [ ] Betreiber übt Ausfall, Eskalation, Rücknahme und Wiederherstellung aus externer Sicherung. Gemessene Zeiten und Datenverlust halten die vereinbarten Grenzen ein. Nachweise bleiben überprüfbar.
- [ ] Datenexport und Pilotende geprobt. Fachverantwortliche, Betrieb und unabhängige Qualitätssicherung zeichnen das Ergebnis ab.

**Stopp.** Ein offener Pflichtpunkt, ungeklärte Rechte, überschrittenes Wiederanlaufziel oder kritischer Befund blockiert die Übergabe. Ein Pilot begründet keine Serienfreigabe.

## Bisherige Arbeitsabläufe bis P4.19

| Arbeitsablauf | Ausgangslage P4.11 | Abnahmekriterium für SolveEtCalibra | Stand und Priorität |
| --- | --- | --- | --- |
| Projekt überwachen | Einzelne aktive Variante und Audit-Log | Mindestens 200 Varianten gemeinsam prüfen, fehlende Werte und offene Reviews getrennt sehen, nach xCU und Status filtern und den betroffenen Stand öffnen | P4.13 · umgesetzt |
| Stände vergleichen | Dreiwege-Merge mit Konfliktentscheidung | Zwei Stände derselben xCU schreibgeschützt gegenüberstellen, Vorgänger und Zweige einbeziehen, physikalische Differenzen von Schema- und Metadatenänderungen trennen und exportieren | P4.14 · umgesetzt |
| Daten in einer Pipeline prüfen | CI prüft die Anwendung | Lokale JSON-Projektdatei unabhängig nachspielen, Ergebnis je Variante maschinenlesbar ausgeben, ungültige oder nicht freigabefähige Stände mit Fehlercode melden | P4.15 · umgesetzt |
| Lange Historien offline öffnen | Lokales SQLite, Dateiimport und Offline-Cache | Wiederanlauf und Speicher für mehrere Journalgrößen messen, Export nach Offline-Neustart mit Eingabe vergleichen | P4.12 · gemessen |
| Variantenübergreifende Plausibilität | Grenzwerte und Statistik je Revisionslinie | Vergleichsgruppen nach xCU, kompatiblem Schema und Einsatzzweck festlegen. Jede Abweichung auf Vergleichsmenge und Regel zurückführen. Unpassende Einheiten ausnehmen | P4.16 · manuell gewählte Gruppe, statistischer Hinweis |
| Vorlagen und Wiederverwendung | Versionierte Komponenten und Delta-Varianten | Vorlagen mit Herkunft und Gültigkeitsbereich, Übernahmevorschau und Verwendungsnachweis bis zum Fahrzeugstand | P4.17 · umgesetzt |
| Projektarbeit und Prüfprozesse | Lokale Rollen, feste Prüfregel und Kommentar | Aufgaben und Zuständigkeiten je Funktion, prüfbare Statusübergänge und Eskalation. Übergeordnete Prüfpflichten müssen unveränderlich bleiben | P4.18 · lokal mit Rollen umgesetzt |
| Datenformate und Werkzeuganbindung | Begrenztes A2L-Profil, HEX, S-Record, SQLite und JSON | Freigegebener Referenzkorpus, unabhängige Gegenprüfung, dokumentierte Formatgrenzen und reproduzierbare Rundläufe mit Zielwerkzeugen | Vor produktiver Nutzung |
| Mehrere Offline-Projekte | Ein aktives Projekt pro Browserprofil und Origin | Projektverwaltung mit getrennten lokalen Speichern und expliziter Sicherung. Kein Datenverlust oder unbemerkter Projektwechsel | P4.19 · lokal umgesetzt |
| Standortübergreifende Arbeit | Statische Anwendung mit lokal simulierter Identität | Für zentrale Verteilung, Synchronisierung und verbindliche Freigaben müssen Identitäten, Dienstbetrieb, Schlüsselverwaltung, Konfliktregeln und externe Nachweise mit dem Betreiber geklärt werden | Architekturentscheidung |
| Qualifikation | Entwicklungsprüfungen mit synthetischen Daten | Repräsentativer Lasttest auf Zielhardware, unabhängige Fach- und Sicherheitsprüfung, geregelte Freigaben und Datenwiederherstellung | Vor produktiver Nutzung |

## Grenzen des aktuellen Auftrags

Die öffentliche GitHub-Pages-Anwendung bleibt lokal und offline nutzbar. Es werden keine Kundendaten in dieses Repository übertragen. Die Auslieferungs-Pipeline testet nur künstliche Daten. Eine Datenprüfung in einer Betreiber-Pipeline läuft in dessen Umgebung. Für verbindliche Freigaben reichen Hashkette und lokal wählbare Rollen allein nicht aus.

Ergebnisse und Einschränkungen werden in [VALIDATION.md](VALIDATION.md) fortgeschrieben. Maßstab sind reproduzierbare Arbeitsabläufe mit dokumentierten Eingabemengen und Fehlerfällen. Herstellerangaben sind keine gemessenen Vergleichswerte.

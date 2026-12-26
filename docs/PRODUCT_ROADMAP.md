# Produktplan · Von der Vorführung zum belastbaren Pilotbetrieb

[Belege und 18 Fehlerbilder](ENTERPRISE_GAP_ANALYSIS.md) · [Prüfprotokoll](VALIDATION.md) · [Entwicklungsstand](../PROGRESS.md)

## Stand am 26.12.2026

E1 und E2 sind als lokale Vorführung und Projektverwaltung umgesetzt. [Direkt zum Winterversuch](https://upgrade92.github.io/SolveEtCalibra/?demo=winter) · [Prüfergebnisse und Grenzen](VALIDATION.md). G01–06 sind für das geprüfte lokale Profil abgedeckt. Bei G17 sind die Trennung und das Rückspielen geprüft. Lastabnahme und Betreiberübung stehen aus. Nächster Schritt ist **E3 / P4.20** mit Testfällen für versionierte Sollkonfigurationen. Die Etappen E3–E7 und die Erprobung mit Fachanwendern sind offen.

## Priorisierung

**Erstes Ziel ist ein nachvollziehbarer Fahrzeugstand.** In einer kurzen Vorführung muss ein zweites Team eine ausgelassene xCU finden, die betroffenen Revisionen samt Prüfentscheidung nachvollziehen und den exportierten Nachweis lokal reproduzieren können. Diese Kette verbindet Kalibrierung, Fahrzeugverantwortung und Build-Pipeline. Sie ist mit der vorhandenen Offline-Architektur prüfbar. P4.19 trennt die benötigten Arbeitsprojekte und Beispielstände im Browser.

Ein belegter falscher Stand oder drohender Datenverlust hat Vorrang. Dann folgen Voraussetzungen für den nächsten Versuch. Bei gleichem Risiko hat der kürzere unabhängig prüfbare Weg Vorrang. Alle Grenzwerte sind interne Abnahmeziele.

## Etappen und Freigabegrenzen

| Etappe · Priorität | Zuständigkeit und Abhängigkeit | Arbeitspakete | Abnahme und Stoppbedingung |
| --- | --- | --- | --- |
| E1 · P0 · Vorführung | Domäne, UI, CI · auf P4.18 | G01–06 · Variante korrekt binden, Referenz als Sollmenge, Vorprüfung, historisches Manifest, lokaler Prüfjob, isoliertes Beispiel | Fünf xCUs, zwei Stände, ein prüfpflichtiger Wechsel. Alle Gegenproben unten bestanden. Kein Schreibzugriff des Beispiels auf das Arbeitsprojekt. |
| E2 · P0 · Lokale Projekte | Speicher, QA · nach E1 | P4.19, G06, G17 · Projektverzeichnis, stabile Projekt-ID, getrennte SQLite-Ablage, explizite Sicherung, Wiederherstellung und Migration | Bestehendes Projekt bytegleich erhalten. Zwei Projekte mit gleichnamigen Zweigen in zwei Tabs. Abbruch, Speicherknappheit und veraltete Schreibvorgänge verändern kein fremdes Projekt. 100 Wechsel, null Zuordnungsfehler. |
| E3 · P0 · Integrationsregeln | Fahrzeugarchitektur, Prüfverantwortliche · E1 und freigegebenes Sollmodell | G07–08 · Versionierte Sollstückliste, Bedingungen für Markt und Hardware, Softwarebelege, Abhängigkeiten, RXSWIN-Zuordnungen und Entscheidungsgründe | Positiv- und Negativkorpus je Regel mit unabhängiger Sollentscheidung. Alle verbotenen Kombinationen gesperrt. Unbekannte Pflichtmerkmale ergeben eine Sperre. Keine automatische Ableitung einer Gerätefreigabe aus A2L. |
| E4 · P0 · Datenaustausch | Formatverantwortliche, unabhängiges Referenzlabor · Umfang parallel zu E2 klären | G09–10 · Korpus registrieren, A2L-Achsen und mehrdimensionale Werte, Speicherabbild, CDF-Profil, Rücklesevergleich | Pro unterstützter Konstruktion mindestens ein Positiv- und zwei Negativfälle. 100 % der vereinbarten Rohwerte und Adressen exakt. Einheiten, Skalierungstoleranz und Metadaten je Profil vorab festgelegt. Kein stiller Verlust. |
| E5 · P1 · Serien von Varianten | Fachkalibrierung, Testmanagement · E3, E4 | G11–13 · Abhängigkeitsanalyse, regelgebundene Gruppen, kontrollierte Sammeländerungen, Bindung von Prüfstandsberichten | 200 Varianten, ein unzulässiges Ziel auf der letzten Seite, null Teilbuchungen. Alle bekannten Pflichtverletzungen erkannt. Für statistische Hinweise Fehlalarme und übersehene Fälle getrennt ausweisen. |
| E6 · P0 vor Mehrpersonenpilot | Betreiber, IT-Sicherheit, Integration · Betreiberentscheidung vor Implementierung | G14–16 · Verträge für API und CI, zentral bestätigte Identität und Rechte, getrennte Mandanten, externe Belege, Konflikt- und Wiederanlaufverfahren | Zwei Mandanten, zwei Standorte. Keine Selbstfreigabe, kein mandantenfremder Zugriff, kein doppelter Import. Entzug, konkurrierende Offline-Änderung, unterbrochene Übermittlung und Rücksicherung im Betreiberumfeld testen. |
| E7 · P0 vor Produktiveinsatz | Unabhängige Qualitätssicherung und Betreiber · E2–E6 | G17–18 · kombinierte Last, Fehleranalyse, Bedrohungsmodell, Werkzeugbewertung, Incident- und Rücknahmeübung | Risiken, Geltungsbereich und Prüfergebnis dokumentiert. Keine ungelöste kritische Abweichung. Vereinbarte Wiederanlaufzeit und Datenverlustgrenze durch Rückspielversuch bestätigt. Ausdrückliche fachliche und betriebliche Freigabe erforderlich. |

**Architekturgrenze.** Für E6 braucht es eine gesondert verantwortete Betreiberumgebung. Die lokale Ausgabe kann einen Integrationsvertrag ausprobieren, aber keine unabhängige Identität garantieren. Ein Pilot benötigt gesonderte Datenfreigabe, Zugriffs- und Löschregeln, Netzgrenzen, Schlüsselverantwortung und eine schriftliche Definition des Einsatzbereichs.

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

## E3 · Nächster Prüfumfang

P4.20 beginnt mit einem synthetischen Regelkorpus. Zwei einzeln zulässige Softwarestände müssen in einer verbotenen Kombination gemeinsam scheitern. Ein fehlender Hardwarebeleg oder ein unbekanntes Pflichtmerkmal muss den passenden Sperrgrund liefern. Die Entscheidung soll auf die damals aktive Version des Sollmodells zurückführen. Für einen Fachpiloten bleiben ein freigegebenes Sollmodell und unabhängig bewertete Referenzfälle erforderlich.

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

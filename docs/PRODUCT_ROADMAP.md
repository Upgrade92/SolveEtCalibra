# SolveEtCalibra · Produktvergleich und Abnahmekriterien

Stand 22.12.2026. Als Bezug dient die öffentliche [Produktbeschreibung von AVL CRETA 6](https://www.avl.com/en-at/testing-solutions/all-testing-products-and-software/connected-development-software-tools/avl-creta), abgerufen am 22.12.2026. AVL beschreibt unter anderem die gemeinsame Analyse vieler Datensätze, Prüfen und Vergleichen von Ständen, konfigurierbare Abläufe, Aufgabenverteilung, Offline-Abonnements und Automatisierung. Ein direkter Test der kommerziellen Anwendung liegt diesem Vergleich nicht zugrunde. Die folgenden Kriterien sind eigene Entwicklungsziele. Eine Gleichwertigkeit ist damit nicht belegt.

## Arbeitsabläufe und Lücken

| Arbeitsablauf | Ausgangslage P4.11 | Abnahmekriterium für SolveEtCalibra | Stand und Priorität |
| --- | --- | --- | --- |
| Projekt überwachen | Einzelne aktive Variante und Audit-Log | Mindestens 200 Varianten gemeinsam prüfen, fehlende Werte und offene Reviews getrennt sehen, nach xCU und Status filtern und den betroffenen Stand öffnen | P4.13 · umgesetzt |
| Stände vergleichen | Dreiwege-Merge mit Konfliktentscheidung | Zwei Stände derselben xCU schreibgeschützt gegenüberstellen, Vorgänger und Zweige einbeziehen, physikalische Differenzen von Schema- und Metadatenänderungen trennen und exportieren | P4.14 · umgesetzt |
| Daten in einer Pipeline prüfen | CI prüft die Anwendung | Lokale JSON-Projektdatei unabhängig nachspielen, Ergebnis je Variante maschinenlesbar ausgeben, ungültige oder nicht freigabefähige Stände mit Fehlercode melden | P4.15 · umgesetzt |
| Lange Historien offline öffnen | Lokales SQLite, Dateiimport und Offline-Cache | Wiederanlauf und Speicher für mehrere Journalgrößen messen, Export nach Offline-Neustart mit Eingabe vergleichen | P4.12 · gemessen |
| Variantenübergreifende Plausibilität | Grenzwerte und Statistik je Revisionslinie | Vergleichsgruppen nach xCU, kompatiblem Schema und Einsatzzweck festlegen. Jede Abweichung auf Vergleichsmenge und Regel zurückführen. Unpassende Einheiten ausnehmen | P4.16 · manuell gewählte Gruppe, statistischer Hinweis |
| Vorlagen und Wiederverwendung | Versionierte Komponenten und Delta-Varianten | Vorlagen mit Herkunft und Gültigkeitsbereich, Übernahmevorschau und Verwendungsnachweis bis zum Fahrzeugstand | P4.17 · umgesetzt |
| Projektarbeit und Prüfprozesse | Lokale Rollen, feste Prüfregel und Kommentar | Aufgaben und Zuständigkeiten je Funktion, prüfbare Statusübergänge und Eskalation. Übergeordnete Prüfpflichten müssen unveränderlich bleiben | P4.18 · nächster Schritt |
| Datenformate und Werkzeuganbindung | Begrenztes A2L-Profil, HEX, S-Record, SQLite und JSON | Freigegebener Referenzkorpus, unabhängige Gegenprüfung, dokumentierte Formatgrenzen und reproduzierbare Rundläufe mit Zielwerkzeugen | Vor produktiver Nutzung |
| Mehrere Offline-Projekte | Ein aktives Projekt pro Browserprofil und Origin | Projektverwaltung mit getrennten lokalen Speichern und expliziter Sicherung. Kein Datenverlust oder unbemerkter Projektwechsel | Nächste Ausbaustufe |
| Standortübergreifende Arbeit | Statische Anwendung mit lokal simulierter Identität | Für zentrale Verteilung, Synchronisierung und verbindliche Freigaben müssen Identitäten, Dienstbetrieb, Schlüsselverwaltung, Konfliktregeln und externe Nachweise mit dem Betreiber geklärt werden | Architekturentscheidung |
| Qualifikation | Entwicklungsprüfungen mit synthetischen Daten | Repräsentativer Lasttest auf Zielhardware, unabhängige Fach- und Sicherheitsprüfung, geregelte Freigaben und Datenwiederherstellung | Vor produktiver Nutzung |

## Grenzen des aktuellen Auftrags

Die öffentliche GitHub-Pages-Anwendung bleibt lokal und offline nutzbar. Es werden keine Kundendaten in dieses Repository übertragen. Die Auslieferungs-Pipeline testet nur künstliche Daten. Eine Datenprüfung in einer Betreiber-Pipeline läuft in dessen Umgebung. Für verbindliche Freigaben reichen Hashkette und lokal wählbare Rollen allein nicht aus.

Ergebnisse und Einschränkungen werden in [VALIDATION.md](VALIDATION.md) fortgeschrieben. Maßstab sind reproduzierbare Arbeitsabläufe mit dokumentierten Eingabemengen und Fehlerfällen. Herstellerangaben sind keine gemessenen Vergleichswerte.

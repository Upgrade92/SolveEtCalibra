# E7 · Ein Auftrag, zwei Fahrzeugstände

[Auf Deutsch öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&trace=1&lang=de) · [Open in English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&trace=1&lang=en) · [Prüfplan](../contracts/e7/change-plan.json) · [Referenzfall](../examples/e7/cold/trace.json) · [JSON-Schema](../contracts/e7/change-trace.schema.json)

Für den ersten Durchgang führt die [Übung in acht Schritten](GUIDED_TRACE.md) vom Auftrag bis zum Pilotarchiv. Hier lassen sich einzelne Zuordnungen und Gegenproben im Detail prüfen.

## Welches Fahrzeug muss zurück auf den Prüfstand?

Der Auftrag `CR-291` in Version 3 betrifft den Kaltstart bei niedriger Batteriespannung. Am 12. Dezember 2026 prüft die fiktive Stelle `QA-07` den Stand `Winter_02`. Eine Woche später wird der vorgeschriebene Prüfstandsbericht `BENCH-02` widerrufen. **B und C müssen erneut geprüft werden. A bleibt auf dem Serienstand.** Die Zuordnung lässt sich am selben Datensatz in zwei Richtungen nachvollziehen.

1. Im **Referenzlauf** mit **Bei Freigabe** beginnen. Der Auftrag führt über Build, A2L, zwei geänderte Zellen, CDFX-Rückimport und Prüfbericht zu den Zielfahrzeugen B und C. Unter **Historische Entscheidung** stehen Zeitpunkt, Prüferkennung, Hashes und das ursprüngliche Entscheidungsobjekt.
2. **Nach Widerruf** wählen. Beide Winterfahrzeuge tragen den Hinweis **Erneut zu prüfen**. A behält seinen bisherigen Bericht. Die archivierte Entscheidung bleibt lesbar.
3. **Fahrzeug C** wählen. Die Rückwärtssuche führt trotz der anderen zweiten xCU zum selben Auftrag und zu `Engineer-12`. Den Bericht **BENCH-02** anklicken. Die Umrandung kennzeichnet alle Fahrzeuge mit dieser Berichtskette.
4. Über **Suche ab** den Bericht **BENCH-01** wählen. Nur A erscheint als Treffer. In der Belegkette von A fehlt der Winterauftrag bewusst. Die Tabelle darunter zeigt zum Vergleich weiterhin den Umfang des Auftrags.
5. Den Prüffall **EgrLimit außerhalb des Auftrags** öffnen. Die A2L lässt 36 % zu. Die Änderung von 35 auf 36 % stoppt die Zuordnung mit `SCOPE`. Es erscheint keine Fahrzeugliste aus der vorherigen Prüfung.

## Vorwärts vom Auftrag

Alle Artefakte gehören zum synthetischen Mandanten `DEMO-EU` und Projekt `OrionCold`. Die Daten stehen getrennt von den vorherigen Orion- und Werkstattbeispielen. Die Prüfvorgabe `orion-cold/1` ist Teil des ausgelieferten Prüfers und kann vom eingereichten Fall nicht geändert werden.

| Quelle | Geprüfte Zuordnung |
| --- | --- |
| ALM | Begründung, Verantwortlicher, Version, Ausgangs- und Zielstand, erlaubte Parameter und Kriterium `COLD-20V10` |
| Build | `BLD-291`, synthetische Commit-Kennung, [nicht ausführbares Softwareartefakt](../examples/e7/cold/controller.txt), [A2L](../examples/e7/cold/engine.a2l), `ECM_01`, Hardware, Software und RXSWIN |
| PLM | `BOM-291.2`, EU, Regelversion `COLD-EU/2`, Gültigkeit und drei vollständige Fahrzeugzuordnungen mit vorheriger ECM-Revision |
| Kalibrierung | Alle sieben Rohwerte beider Datensätze, Parameteradressen, physikalische Werte und Betriebspunkte |
| Austausch | [Übergabe](../examples/e7/cold/winter.cdfx), [Rückimport](../examples/e7/cold/return.cdfx), Werkzeugprofil und sieben separat angegebene Beobachtungen in `exchange.cells`. Der Import heißt `IMP-291` und trägt Version 2. |
| Prüfstand | `RIG-07`, Lauf, Konfiguration, Datensatz, Revision, Ergebnis, Gültigkeit und SHA-256 des jeweiligen E5-Berichts |
| Entscheidung | `DEC-291`, `PROOF-291`, Prüferkennung, Prüfplanversion, Zeitpunkt, Auftrag, Import, Zielrevision, Bericht und Hash des vollständigen Archivs |

### Was darf sich ändern?

Die A2L rechnet Drehzahlen mit 0,5 rpm je Rohwertschritt um. Die Auftragsgrenzen 750 und 1.100 rpm sind eingeschlossen. Die Prüfung leitet die Differenz aus beiden vollständigen Datensätzen ab. Sie akzeptiert keine mitgelieferte Änderungsliste.

| Parameter | Betriebspunkt | Serie_01 | Winter_02 |
| --- | --- | --- | --- |
| `IdleSpeed` | Skalar | 1600 → 800 rpm | 1800 → 900 rpm |
| `StartSpeed[0]` | Kühlmittel −20 °C, Batterie 10 V | 1900 → 950 rpm | 2100 → 1.050 rpm |

Die drei anderen StartSpeed-Zellen, EgrLimit und Mode müssen gleich bleiben. Eine fachlich zulässige Änderung innerhalb des Intervalls kann trotzdem von der archivierten Revision abweichen. Dann scheitert der Nachweis über genau diese historische Entscheidung.

## Rückwärts vom Bericht

| Fahrzeug | Stand | ECM-Revision, gekürzt | Begleitende xCU | Bericht und Lauf | Nach dem Widerruf |
| --- | --- | --- | --- | --- | --- |
| A | Serie_01 | `fdbcdb88f0` | TCM_01 | BENCH-01 · RUN-291 | Unberührt |
| B | Winter_02 | `e6bf664f1a` | TCM_01 | BENCH-02 · RUN-292 | Erneut zu prüfen |
| C | Winter_02 | `e6bf664f1a` | THM_01 | BENCH-02 · RUN-292 | Erneut zu prüfen |

Die Suche vergleicht Berichts-ID, vollständigen Berichtshash und vollständige ECM-Revision gemeinsam. Die Begleitsteuergeräte und die RXSWIN sind Bestandteil der geprüften Stückliste. Sie sind keine eindeutigen Suchschlüssel für einen Prüfstandslauf.

Die Simulation trennt die Zeitpunkte `2026-12-12T10:00:00Z` und `2026-12-19T10:00:00Z`. In beiden Ansichten bleibt das Objekt `history` identisch. Nur die spätere Prüfung zieht das separate Widerrufsereignis hinzu. Eine unvollständige oder widersprüchliche Eingabe liefert weder eine bestätigte Historie noch eine vermeintlich leere Treffermenge.

## Gegenproben

| Geänderte Eingabe | Erster Befund |
| --- | --- |
| EgrLimit zusätzlich geändert oder StartSpeed am falschen Punkt | `SCOPE` |
| Rohwert 2201 entspricht 1.100,5 rpm | `RANGE` |
| Gleiche Drehzahl, vertauschte Achsen | `AXES` |
| Mode 11 statt 10, beide zeigen „Cold“ | `RAW` |
| Andere Software bei gleicher RXSWIN | `BUILD` |
| Importversion 3 bei identischem Revisionshash | `IMPORT` |
| Fremdes Projekt oder fehlender Reifegrad | `CONTEXT` bzw. `METADATA` |
| Bericht nennt den Serienstand oder C fehlt in der Stückliste | `BENCH` bzw. `PLM` |

## Lokal nachprüfen

Node ab Version 24 und installierte Abhängigkeiten vorausgesetzt. Den zweiten Aufruf für den erwarteten Widerruf einzeln ausführen.

```sh
npm run --silent check:trace -- examples/e7/cold/trace.json
npm run --silent check:trace -- --after-revocation examples/e7/cold/trace.json
```

**Fall speichern** exportiert den gewählten Fall. Die CLI akzeptiert seinen Dateipfad anstelle des Beispiels. **Prüfbericht speichern** enthält das Ergebnis für den ausgewählten Zeitpunkt einschließlich aller geprüften Fahrzeugpfade. Die Suche in der Ansicht filtert die Hervorhebung. Sie verändert weder Fall noch Prüfbericht.

- Exitcode `0` bestätigt den vollständigen synthetischen Nachweis zur Freigabe.
- Exitcode `2` meldet einen fachlichen Stopp. Beim simulierten Widerruf enthält `recheck` genau B und C.
- Exitcode `1` meldet einen Fehler bei Aufruf, Datei, Schema oder Ausführung. Das JSON-Limit beträgt 256 KiB. Doppelte Schlüssel, gerundete Ganzzahlen und zusätzliche Felder sind unzulässig.

Die optionale Gegenprobe `python3 scripts/check-trace.py` benötigt das Python-Paket `jsonschema`. Sie rekonstruiert den festen Referenzfall ohne Anwendungscode und liest die physischen XML-Werte einschließlich Achsen und Texten. [Vertragstests](../tests/change-trace.test.ts) · [Browserfälle](../e2e/change-trace.spec.ts) · [Prüfprotokoll](VALIDATION.md)

**Grenze des Nachweises.** Beide CDFX-Dateien verwenden das lokale Profil SEC-CDFX/1. Der Rückimport wurde aus synthetischen Beobachtungen mit dem lokalen Schreiber erstellt. Das Beispiel enthält eine fiktive Quellrevision, einen Text als Softwareartefakt und vorgegebene Prüferkennungen. Ein echter Gegenimport, signierte Originale und die fachliche Gegenprüfung im [Betreiberpilot](OEM_PILOT.md) stehen aus. Die Demo erteilt keine Fahrzeugfreigabe.

**Weitere Projekte prüfen.** Für andere Kennungen den [projektübergreifenden Prüfplan](EVIDENCE_PLAN.md) mit gesondert verwahrter Planprüfsumme und eigenem Quellensatz verwenden. Der Prüfer für `CR-291` behält seine festen Zuordnungen, die historische Entscheidung und die Gegenprobe A gegenüber B und C.

**Weiter mit zwei Teams.** Der [Pilotversuch](PILOT_CASES.md) übt die Zuordnung mit zwölf separaten Kurzfällen. Die Angaben aus CR-291 gelten nur für diesen Referenzfall. Fahrzeuge und Stände in jedem Kurzfall neu aus der dortigen Stückliste bestimmen.

## Den Prüfer selbst überprüfen

Die [Qualifizierungsvorlagen](QUALIFICATION_KIT.md) nutzen sieben Paarungen aus diesem Referenzfall. [Fallgenerator](../contracts/e7/change-cases.ts) und [Prüfer](../contracts/e7/change-trace.ts) sind für beide Ansichten identisch. Für die Vollständigkeit des Werkzeugtests zählen bei einer Gegenprobe sowohl der erwartete Stopp als auch sein konkreter Grund und das betroffene Feld.

# E7 · Qualifizierungsvorlagen für den Pilotfall

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&kit=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&kit=1&lang=en) · [Leere Vorlage](../examples/e7/qualification-template.json) · [Beispiel](../examples/e7/qualification-kit.json) · [Prüfplan](../contracts/e7/qualification-plan.json) · [JSON-Schema](../contracts/e7/qualification-kit.schema.json)

**Was lässt sich nachweisen?** Der Auftrag `CR-291` erlaubt Änderungen an IdleSpeed und einem StartSpeed-Punkt. Eine zusätzliche Änderung von EgrLimit kann laut A2L zulässig sein und trotzdem den Auftrag verletzen. `REQ-01` prüft, ob die Software genau diese Abweichung erkennt. Für jede der sieben Anforderungen verbindet das Paket die mögliche Fehlwirkung mit einer Kontrolle, einer Gegenprobe und einem versionierten Beleg.

Das Profil `orion-kit/1` gilt für die lesende Wiederholung des [Referenzfalls OrionCold](CHANGE_TRACE.md) mit SolveEtCalibra 0.1.0, `orion-cold/1` und Auftrag `CR-291` in Version 3. Es enthält keine Daten eines Kunden oder Fahrzeugs. [Teamübung](PILOT_CASES.md) und [SUMS-Nachweisindex](QUALIFICATION_EVIDENCE.md) haben einen eigenen Zweck. Weder Abgaben aus der Übung noch Fahrzeugfreigaben ersetzen einen Werkzeugtest.

## In der Werkstatt ausprobieren

1. **Ausgefülltes Beispiel** öffnen und **REQ-07 · Widerruf** wählen. Die gültige Kontrolle gehört zum Zeitpunkt der ursprünglichen Entscheidung. Die Gegenprobe verwendet dasselbe Archiv nach dem Widerruf von `BENCH-02`. Die historische Entscheidung bleibt unverändert. B und C benötigen eine erneute Prüfung, A ist ausgenommen.
2. **Falscher Befund** wählen. Die Gegenprobe meldet erneut `REVOKED · BENCH-02`. Im Paket steht `BENCH-01`. Die Ansicht zeigt die betroffene Zeile, die sechs übrigen Prüfpaare und den Gesamtstopp `RESULT`. Unter **Beleg und Prüfsummen** sind die Hashes des nachgespielten Falls und die eingetragenen Daten getrennt einsehbar.
3. **Unbegründete Übernahme** wählen. Alle sieben Prüfpaare stimmen. Das Paket bleibt unvollständig, weil die Übernahme nicht begründet ist und der vorherige Stand fehlt. **Befunde** zeigt sämtliche Ursachen.
4. Über **Vorlage ausfüllen** einen eigenen Entwurf beginnen. Einsatz, Grenzen, Tool Impact, Tool Error Detection, Verfahren, Kriterien und Änderungsbewertung eintragen. Zu jeder Anforderung den Text, die mögliche Fehlwirkung und die Erkennung beschreiben. Pro Feld genügt eine Sprache. Die andere Fassung lässt sich über DE oder EN ergänzen. **Beispieltexte ergänzen** befüllt nur Felder, die in beiden Sprachen leer sind.
5. Mit **Prüfpaare ausführen** alle Gegenproben neu berechnen. **Paket speichern** exportiert den prüfbaren Datensatz. **Prüfbericht speichern** enthält die Ergebnisse, Befunde und Prüfsummen. Beides vor dem Schließen oder Neuladen des Tabs sichern.
6. Mit **JSON öffnen** das gespeicherte Paket erneut prüfen. Eine geöffnete Datei bleibt schreibgeschützt. **Vorlage ausfüllen** arbeitet am separaten Entwurf des Tabs. Ein nachträgliches Öffnen einer Datei ersetzt diesen Entwurf nicht.

Die leere Vorlage enthält die festgelegten IDs und den Einsatzkontext. Die Beschreibungen, Änderungsbewertung und Belegliste sind noch leer. Eine Wiederholung beim Öffnen erzeugt die Vergleichswerte für die Anzeige. Sie trägt keine fehlenden Belege in die Vorlage ein.

## Prüfplan

Als gemeinsame Positivkontrolle dient die unveränderte Belegkette `Serie_01` → `Winter_02`. Sie muss den Auftrag, genau zwei geänderte Zellen sowie die Mengen B und C beziehungsweise A zurückgeben. Jede Zeile besitzt eine eigene Kontrollkennung. Die sieben Kontrollen teilen dieselbe gültige Eingabe und dasselbe Ergebnis.

| Anforderung | Fehlwirkung | Kontrolle und Gegenprobe | Erwarteter Stopp der Gegenprobe | Beleg v1 |
| --- | --- | --- | --- | --- |
| REQ-01 | FX-01 · nicht beauftragte Änderung | CTL-01 / NEG-01 · EgrLimit von 35 auf 36 % | `SCOPE · EgrLimit` | EV-01 |
| REQ-02 | FX-02 · falsche Software trotz gleicher RXSWIN | CTL-02 / NEG-02 · ECM-SW-8 statt ECM-SW-7 | `BUILD · build` | EV-02 |
| REQ-03 | FX-03 · späterer Import | CTL-03 / NEG-03 · IMP-291 in Version 3 statt 2 | `IMPORT · exchange` | EV-03 |
| REQ-04 | FX-04 · projektfremde Rückmeldung | CTL-04 / NEG-04 · OrionOther statt OrionCold | `CONTEXT · project` | EV-04 |
| REQ-05 | FX-05 · falscher Betriebspunkt | CTL-05 / NEG-05 · umgekehrte Achsen bei gleichem Wert | `AXES · StartSpeed[0]` | EV-05 |
| REQ-06 | FX-06 · verdeckte Rohwertänderung | CTL-06 / NEG-06 · Mode 11 statt 10, beides „Cold“ | `RAW · Mode` | EV-06 |
| REQ-07 | FX-07 · widerrufener Bericht | CTL-07 / NEG-07 · späterer Prüfzeitpunkt | `REVOKED · BENCH-02` | EV-07 |

Der Plan liegt außerhalb der Eingabedatei. Jedes Ergebnis ist über Fallkennung, SHA-256 der Eingabebytes und SHA-256 des kanonischen Prüfberichts gebunden. Die Prüfung kontrolliert auch die Ursachen eines Stopps. Jede Gegenprobe muss mit dem vorgesehenen Code und Feld enden.

## Änderungsbewertung

| Feld | Bedingung für dieses Beispiel |
| --- | --- |
| `change.summary`, `change.reason` | Änderung, Auswirkungen und Begründung dokumentieren. Leerzeichen genügen nicht. |
| `change.affected` | Alle sieben Anforderungskennungen genau einmal. |
| `retest` | Alle Prüfpaare erneut ausführen. `previousBasisSha256` bleibt leer (`null`). Diesen Weg verwendet der Editor. |
| `reuse` | Nur für die identische, separat fixierte Basis des veröffentlichten Beispiels. Den Wert `basisSha256` aus dem früheren Bericht in `change.previousBasisSha256` eintragen. Eine eigene Übernahmebegründung ist erforderlich. Der ursprüngliche Wiederholungstext allein reicht nicht aus. Auch hier laufen alle Prüfpaare. |

Die Bewertungsbasis umfasst das gesamte Paket außer `change`. Die Reihenfolge von JSON-Objektschlüsseln ist unerheblich. Bei der Übernahme bindet die Prüfsumme auch die Reihenfolge der Listen und die Texte. Eine veränderte Basis mit selbst neu berechneter Prüfsumme ist keine zulässige frühere Bewertung. Neue Versionen oder Konfigurationen erfordern einen eigenen Plan und neue Belege.

## Lokal nachprüfen

Node ab Version 24 mit installierten Projektabhängigkeiten. Die letzte Zeile ist eine absichtliche Gegenprobe.

```sh
npm run --silent check:kit -- examples/e7/qualification-kit.json
npm run check:contract
python3 scripts/check-kit.py
npm run --silent check:kit -- examples/e7/qualification-template.json
```

| Exitcode | Bedeutung |
| --- | --- |
| `0` | Alle sieben Paare und alle formalen Voraussetzungen des Beispielprofils sind erfüllt. |
| `1` | Aufruf, Dateizugriff, Größenlimit, Eingabeformat oder Ausführung fehlerhaft. |
| `2` | Das Paket ist unvollständig, falsch zugeordnet, veraltet oder die Wiederholung scheitert. |

Bei einer fachlichen Abweichung enthält `findings` die Ursachen mit Feld und gegebenenfalls Anforderungs-ID. `complete` zählt die einzeln vollständigen Paare. Maßgeblich für den gesamten Befund ist `ok`. Bei unlesbarer Eingabe oder fehlgeschlagener Referenzprüfung entsteht keine Liste bestätigter Paare. Eine Datei darf höchstens 256 KiB umfassen. Mehrdeutige JSON-Schlüssel, nicht vorgesehene Felder und eingetragene Freigaben werden abgewiesen.

Der [Python-Prüfer](../scripts/check-kit.py) benötigt `jsonschema`. Er berechnet die erwarteten Berichte und Prüfsummen der festen Beispiele ohne TypeScript-Code. Der [zweite Leser für den Referenzfall](../scripts/check-trace.py) prüft zusätzlich die CDFX-Dokumente. [Vertragstests](../tests/qualification-kit.test.ts) · [Browserfälle](../e2e/qualification-kit.spec.ts) · [Prüfprotokoll](VALIDATION.md)

## Grenze der Aussage

`purpose` lautet `completeness-only`. Die Anwendung prüft, ob Begründungen eingetragen sind. Ihre fachliche Tragfähigkeit, Identität und Unabhängigkeit der Beteiligten lassen sich aus einem lokalen JSON-Dokument nicht ableiten. `independentReview`, `tcl` und `approval` bleiben immer `null`. Die Übung bescheinigt weder Werkzeugqualifikation noch eine Fahrzeugfreigabe. Echte Belege, die Bewertung des konkreten Einsatzfalls und die Entscheidung des Betreibers verbleiben im [privaten Pilotverfahren](OEM_PILOT.md).

## Übergabe an den Pilotbetrieb vorbereiten

Der [E8-Abnahmebogen](PILOT_HANDOFF.md) verwendet die unveränderten Bytes des ausgefüllten Beispiels als `KIT-291` v1. Die sieben Prüfpaare werden vor der Auswertung wiederholt. Ein lokal bearbeiteter Freitextentwurf gehört zu einer anderen Bewertungsbasis und ersetzt den im Übergabeplan fixierten Beleg nicht. Die unabhängige Beurteilung bleibt beim Betreiber.

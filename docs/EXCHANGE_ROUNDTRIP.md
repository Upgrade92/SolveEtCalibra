# E7 · Kalibrierdaten im Rundlauf

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&roundtrip=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&roundtrip=1&lang=en) · [Vertragstests](../tests/exchange-roundtrip.test.ts) · [Prüfbericht](VALIDATION.md)

## Warum der angezeigte Wert allein nicht genügt

Im Beispiel bedeutet jeder Code zwischen 21 und 30 „Hot“. Ein Gegenimport könnte den Text erhalten und dabei den konkreten Code verlieren. Bei einem Kennfeld kann ein Wert am falschen Betriebspunkt stehen, obwohl Zahl und Einheit stimmen. Der Vergleich prüft daher die Speicherwerte, die Zuordnung und die physikalische Bedeutung gemeinsam.

1. Öffne den **Referenzlauf**. Klicke im Kennfeld auf **300**. Bei 1.500 rpm und 30 °C muss `Torque[4]` dem Ziel `TQ[1,1]` entsprechen. Die beiden Spalten zeigen die Angaben vor und nach dem Austausch.
2. Wähle **Gleicher Text, anderer Rohwert**. Bei `Band` stehen zweimal „Hot“, aber die Codes sind 22 und 23. Zehn Elemente stimmen überein. Das elfte stoppt die Prüfung mit `RAW`.
3. Wähle **Achsen vertauscht**. Beide Seiten enthalten weiterhin 300 Nm. Die Reihenfolge Drehzahl, Temperatur wurde jedoch umgekehrt. Der Vergleich stoppt bei `Torque[4]` mit `AXES`.
4. Über **Eintrag im Rückimport als JSON** kannst du die ausgewählte Beobachtung nachlesen. **Dateien und Prüfsummen** zeigt die beiden vollständigen SHA-256-Werte. Die Schaltflächen oben speichern die Zuordnung, die unveränderte Übergabe und den gesamten gewählten Rückimport.

Alle Fälle verwenden synthetische Daten. Der Browser öffnet kein Projekt und sendet keine Daten an Zielsysteme. Nach einer vollständigen Installation der Anwendung lässt sich der Vergleich offline öffnen.

## Welche Dateien gehören zusammen?

| Artefakt | Funktion |
| --- | --- |
| [bench.a2l](../examples/e4/bench.a2l) und [values.hex](../examples/e4/values.hex) | Das [lokale E4-Profil](EXCHANGE_PROFILE.md) bestimmt die Struktur und 20 Speicherbytes für elf Zellen. |
| [bench.cdfx](../examples/e7/bench.cdfx) | Übergabe für `ECU_02` im Profil `SEC-CDFX/1`. Die Tests erzeugen diese Datei aus den beiden E4-Eingaben erneut und verlangen Bytegleichheit. |
| [bench-map.json](../contracts/e7/bench-map.json) | Fest vereinbarte Zuordnung `bench-ecu/1` mit xCU, A2L-Hash, Übergabehash und elf unterschiedlichen Zielkennungen. |
| [bench-return.json](../examples/e7/bench-return.json) | Separat erfasste synthetische Beobachtung in anderer Zeilenfolge. Das lokale Format macht die gelesenen Eigenschaften ausdrücklich sichtbar. |
| [bench-return.schema.json](../contracts/e7/bench-return.schema.json) | JSON Schema 2020-12 für die Struktur der Beobachtung. Zusätzlich prüft der [Vergleich](../contracts/e7/exchange-roundtrip.ts) die Version, die Bindungen und alle Werte. |

Zum Nachstellen in einer frischen Werkstatt `bench.a2l` als neue xCU-Variante importieren. Die voreingestellte xCU `ECU_02` beibehalten. Das A2L-Modul heißt `ECU`. Anschließend `values.hex` in diese Variante importieren und ohne weitere Änderung über **Export → CDFX · Profil 1** ausgeben. Der [Browsertest](../e2e/exchange.spec.ts) vergleicht den tatsächlichen Download byteweise mit `bench.cdfx`. Eine abweichende xCU-Kennung gehört zu einer anderen Übergabe.

Der Rundlauf hat zwei getrennte Dateiprüfsummen. Eine andere Einrückung oder Zeilenfolge der Rückmeldung verändert deren SHA-256-Wert. Bei gleichen Elementen bleibt das Vergleichsergebnis positiv. Die übergebene CDFX muss exakt mit der vereinbarten Datei übereinstimmen. Wer die Übergabe ändert und den neuen Hash in die Rückmeldung schreibt, scheitert bereits am unabhängig gespeicherten Übergabehash.

| Datei im Referenzlauf | SHA-256 über die Originalbytes |
| --- | --- |
| `bench.cdfx` | `ba9f514f472806599c0e2693da43f0fb73b4e64bf751ace9132587b81d7b02d1` |
| `bench-return.json` | `a2a16e278ad27e6e32b348e07c19a4dc54fb9a9b030fcbc1e246c0a2ac86f4af` |

## Vertrag für die Rückmeldung

`format` muss `solve-et-calibra/bench-return/1` sein. `mapping` benennt `bench-ecu/1`. Dazu kommen `xcu`, `a2lSha256`, `handoffSha256` und `elements`. Die Datei enthält keine eigene Zuordnungsvorschrift. Die Rückmeldung kann weder die Sollmenge noch die Vergleichsregeln verändern.

| Quelle | Ziel | Erwartete Bedeutung |
| --- | --- | --- |
| `Torque[0]` bis `Torque[5]` | `TQ[x,y]` | `x = i mod 3` und `y = floor(i / 3)`. Das Kennfeld hat drei Spalten und zwei Zeilen. X läuft zuerst. Drehzahl über `Speed`, Temperatur über `Air`. UWORD mit höchstwertigem Byte zuerst. |
| `Speed[0]` bis `Speed[2]` | `N[0]` bis `N[2]` | Rohwerte 100, 150 und 200. Faktor 10 ergibt 1.000, 1.500 und 2.000 rpm. UWORD mit niedrigstwertigem Byte zuerst. |
| `Mode` | `MODE` | SBYTE mit Einzelwerttabelle. Der Code 1 bedeutet „Drive“. Verglichen werden auch −1 und 0. |
| `Band` | `BAND` | SBYTE mit Bereichstabelle. Der Code 22 bedeutet „Hot“. Die Grenzen sämtlicher Intervalle und der Ersatztext „Other“ bleiben verbindlich. |

Je Element müssen Quell- und Zielkennung, Objektart, Typ, Bytefolge, Adresse, Rohwert, Einheit, Anzeigewert, Faktor und Offset übereinstimmen. `layout`, `dimensions` und `indices` legen die Position fest. `axes` beschreibt die Achsen in logischer Reihenfolge einschließlich Art, Eingangsgröße, Referenz, Einheit und Stützpunkt der Zelle. `table` enthält alle Intervalle und den Ersatztext oder ist bei numerischen Zellen `null`. Leere Listen, leere Einheiten und ausdrückliche Nullwerte haben eine festgelegte Bedeutung. Es gibt keine automatische Einheitenumrechnung oder Toleranz für abweichende Werte.

## Lokal nachprüfen

Node ab Version 24 und die installierten Projektabhängigkeiten genügen. Übergabe zuerst, Rückmeldung danach. Nur synthetische Dateien verwenden.

```sh
npm run --silent check:roundtrip -- examples/e7/bench.cdfx examples/e7/bench-return.json
npm run check:contract
```

Ein erfolgreicher Lauf liefert `ok: true`, `checked: 11`, `total: 11` sowie `mapping`, `handoffSha256` und `returnSha256`. Bei einer Abweichung benennt `issue` den Code, das Feld und gegebenenfalls den bekannten Quellschlüssel. Die Ergebniszeile enthält keine Dateipfade oder frei eingegebenen Rückwerte.

| Exitcode | Bedeutung |
| --- | --- |
| `0` | Zuordnung und sämtliche Elemente stimmen überein. |
| `1` | Aufruf oder Datei unzulässig, Prüfung nicht ausführbar oder JSON-Eingaberahmen fehlerhaft. |
| `2` | Übergabe, Rückverweis, Version, Eintrag oder fachlicher Vergleich weicht ab. |

Die CLI liest höchstens 256 KiB pro Datei. Für JSON gelten UTF-8 ohne BOM, höchstens zwölf verschachtelte Container, eindeutige Schlüssel und der [gemeinsame Schutz gegen Zahlenrundung](ENTERPRISE_CONFORMANCE.md). Der Rahmen erlaubt bis zu 128 Zeilen für die Fehlerdiagnose. Genau elf eindeutig zugeordnete Zeilen können bestehen. Unbekannte Felder sind unzulässig.

## Wann stoppt der Vergleich?

Zuerst werden die feste Übergabe und die Bindung der Rückmeldung geprüft. Dann folgen die eindeutige Zuordnung und die Vollständigkeit des gesamten Bestands. Erst danach werden die einzelnen Werte in aufsteigender Adressfolge verglichen. `checked` zählt vollständig übereinstimmende Zellen vor dem ersten Fehler. Nach einem Stopp bleibt die Einsicht in die Beispieldaten möglich.

| Prüffall | Code | Befund |
| --- | --- | --- |
| Gleicher Text, anderer Rohwert | `RAW` | `Band` ist 23 statt 22. |
| Achsen vertauscht | `AXES` | Temperatur steht vor Drehzahl. |
| Falsche Einheit | `UNIT` | `Torque[4]` kommt in Nmm an. |
| Vorzeichen geändert | `TYPE` | `Speed[1]` verwendet SWORD. |
| Texttabelle verändert | `VERBAL` | Bei `Mode` fehlt der ursprüngliche Text für Code 0. |
| Falsche Zuordnung | `MAPPING` | `Torque[4]` verweist auf `TQ[3,1]`. |
| Wert fehlt | `MISSING` | `Speed[1]` fehlt. |
| Doppelter Eintrag | `DUPLICATE` | `Mode` wurde zweimal erfasst. |
| Zusätzlicher Eintrag | `EXTRA` | `ModeCopy` ist nicht vereinbart. |
| Unbekannte Version | `VERSION` | Die Rückmeldung nennt `bench-ecu/2`. |

Weitere Codes sind `INPUT` für unzulässige Eingaben, `HANDOFF` für die falsche Übergabe oder A2L, `BINDING` für einen falschen Bezug und `SCHEMA` für einen ungültigen Eintrag. `ADDRESS`, `SCALE` und `PHYSICAL` bezeichnen Abweichungen bei Speicheradresse, Skalierung und physikalischem Zahlenwert.

## Unabhängige Kontrolle und Grenzen

Mit Python ab 3.10 und `jsonschema` prüft `python3 scripts/check-roundtrip.py` den mitgelieferten Referenzfall. Der [zweite Leser](../scripts/check-roundtrip.py) wertet XML und HEX mit dem [E4-Referenzleser](../scripts/read-exchange.py) aus. Er ordnet die beobachteten Rohwerte nach Adresse, Datentyp und Bytefolge ein und vergleicht das Ergebnis mit dem ursprünglichen Speicherabbild. Zusätzlich erzeugen die TypeScript-Tests aus den Rückwerten erneut CDFX und lesen dieses mit dem E4-Importer ein.

Das Beobachtungsformat ist ein lokaler Testvertrag von SolveEtCalibra. Das Beispiel stammt aus keinem Herstellerwerkzeug. Es belegt keine allgemeine CDFX-Kompatibilität, Werkzeugqualifikation oder Serienfreigabe. Für die [Betriebsabnahme](PRODUCT_ROADMAP.md) müssen die Beteiligten die konkreten Werkzeugversionen, das Austauschprofil und die Zuordnung freigeben, echte Gegenimporte getrennt erfassen und die Ergebnisse unabhängig prüfen. Herstelleradapter und Originaldaten bleiben privat.

## E7.1a · Separater Prüfplan

Für den nächsten Versuch unter **Integration & API → Gegenimport prüfen** die [Vorprobe](TOOL_READBACK.md) öffnen. Sie rekonstruiert die ausgehende CDFX aus A2L, Parameterabbild und vereinbarten Metadaten und verlangt eine eigene Beobachtungsdatei mit Laufbeleg. Das Profil `bench-ecu/1` bleibt unverändert.

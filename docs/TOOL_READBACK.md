# E7.1a · Unabhängigen Gegenimport vorbereiten

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&readback=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&readback=1&lang=en) · [Beispieldaten](../examples/e7/readback) · [Prüfbericht](VALIDATION.md)

Mit [E7.1c](READBACK_CORPUS.md) lassen sich mindestens drei vorab festgelegte Einzelprüfungen für dieselbe Werkzeugversion und Konfiguration gemeinsam auswerten.

Dieses Profil gilt für die Übergabe reiner Parameterdateien. Für eine vollständige HEX-, S-Record- oder BIN-Datei mit gesonderter Segmentkarte steht der [Vollabbildabgleich E7.1b](IMAGE_READBACK.md) bereit.

**Stehen die 300 Nm noch am richtigen Betriebspunkt?** Das Beispiel `RB-17` verwendet das [eingebettete Kennfeld](A2L_STD_AXIS.md) mit drei Drehzahlpunkten, zwei Temperaturen und sechs Drehmomentwerten. Das fiktive Werkzeug `LAB 1.0.0` steht für eine synthetische Rücklesung. Das Ergebnis gilt für den vorgelegten Dateisatz. Die Abnahme in INCA oder CANape ist offen.

## Im Browser ausprobieren

1. Im Arbeitsplatz **Integration & API → Gegenimport prüfen** öffnen. Alternativ in der Werkstattsuche nach `RB-17` oder „Rücklesung“ suchen. Die Prüfung läuft in einem eigenen Tab ohne Zugriff auf das aktive Projekt.
2. **Referenzlauf** zeigt elf übereinstimmende Zellen. Bei `Torque[4]` stehen links die erwarteten Angaben aus Plan und Originalen, rechts die beobachteten. Am Speicherort `0x00010008` liegen 300 Nm bei 1.500 rpm und 30 °C.
3. **Achsen vertauscht** zeigt denselben Rohwert und dieselbe Adresse. Rechts steht jetzt die Temperatur auf X und die Drehzahl auf Y. Der Bericht markiert die Achsenzeile und meldet `AXES` an Position 10 des Prüfplans. Zehn Zellen stimmen überein. Das Ergebnis ist gesperrt.
4. Über **Zelle auswählen** die gespeicherten Stützstellen ansehen. `Torque.X[1]` enthält den Rohcode 150 und damit 1.500 rpm. `Torque.Y[0]` belegt genau ein Byte und hat den Wert −20 °C.
5. Unter **Originale und Prüfsummen** die sieben Dateien eines Beispiels sichern. Für jede Probe einen eigenen Ordner verwenden. **Prüfbericht speichern** schreibt den Befund als JSON. Ein Sprachwechsel oder eine andere ausgewählte Zelle ändert ihn nicht.

| Weitere Gegenprobe | Erwarteter Befund |
| --- | --- |
| Rohwert fehlt | `RAW`. Die Anzeige ersetzt keinen gespeicherten Code. |
| Adresse verschoben | `ADDRESS`. Die Rücklesung nennt `0x0001000A` statt `0x00010008`. |
| Übergabe zurückgegeben | `ECHO`. Die ausgehende CDFX oder ihr `sec-data`-Block genügt als Rückmeldung nicht. |

Bei den Gegenproben erstellt die Vorführung für die gezielt veränderten Beispieldaten einen passenden synthetischen Beleg. Für eigene Dateien erzeugt sie weder einen Beleg noch fehlende Werte.

## Versuch vorbereiten

**Vor der Übergabe.** Die planende Stelle vereinbart Lauf, Projekt, Prüfbereich, Modul, xCU, Werkzeugrelease, Konfigurationskennung und die vollständige Zuordnung. Sie friert den Prüfplan samt Originalprüfsummen ein. Die prüfende Stelle übernimmt dessen SHA-256-Wert vorab über einen getrennten Weg und bewahrt ihn unabhängig auf. Beim öffentlichen Beispiel liegen alle Dateien zur Wiederholung gemeinsam im Repository.

**Nach der Übergabe.** Ein zweites Team liest im vereinbarten Werkzeug jede Zelle unabhängig aus. Es sichert den unveränderten Werkzeugexport, Konfiguration, Beobachtungen und die Zuordnung zum Versuch beim Betreiber. Die beobachteten Felder werden für diese Vorprobe in das lokale JSON-Profil übertragen. Fehlende Angaben dürfen weder aus dem Prüfplan noch aus der Übergabe ergänzt werden. Auch bei gleichen Anzeigetexten muss der Rohcode tatsächlich vorliegen. Das Team dokumentiert den Lauf in einem separaten Beleg.

**Gegenprüfung.** Unter **Eigene Dateien prüfen** zuerst die vorab gesicherte Prüfsumme, dann die sechs übrigen Dateien gemeinsam auswählen. Im zweiten Feld ist die Reihenfolge beliebig. Der Dateiname ordnet die Rolle zu. Das Prüfergebnis hängt von den Originalbytes ab. Alle sieben Eingaben sind erforderlich.

| Rolle und CLI-Reihenfolge | Beispiel | Bindung |
| --- | --- | --- |
| 1 · Unabhängig verwahrte Prüfsumme | [plan.sha256](../examples/e7/readback/plan.sha256) | 64 kleine Hexzeichen, optional mit abschließendem LF oder CRLF |
| 2 · Prüfplan | [plan.json](../examples/e7/readback/plan.json) | [Schema](../contracts/e7/readback-plan.schema.json) mit Sollmenge, Metadaten, Ziel und drei SHA-256-Werten |
| 3 · A2L | [torque.a2l](../examples/a2l-std/torque.a2l) | Original mit dem im Plan benannten Modul. Bei mehreren Modulen bleibt die gesamte Datei gebunden. |
| 4 · Vollständiges Parameterabbild | [torque.hex](../examples/a2l-std/torque.hex) | Intel HEX oder S-Record im lokalen Profil. `imageFormat` ist `hex` oder `s19`. |
| 5 · Ausgehende Übergabe | [transfer.cdfx](../examples/e7/readback/transfer.cdfx) | `SEC-CDFX/1` muss sich aus Modul, Abbild und Metadaten bytegenau wiederherstellen lassen. |
| 6 · Beleg der Rücklesung | [receipt.json](../examples/e7/readback/receipt.json) | [Schema](../contracts/e7/readback-receipt.schema.json) mit Lauf, Werkzeug, Zeit, getrennter Bearbeiterkennung und SHA-256 von Plan, Übergabe und Erfassung |
| 7 · Beobachtete Werte | [capture.json](../examples/e7/readback/capture.json) | [Schema](../contracts/e7/readback-capture.schema.json) mit Lauf, Planprüfsumme und eigenständig erfassten Zellen. Die Liste darf anders sortiert sein. |

**Verwendung in der Nachweiskette.** [E7.2a](EVIDENCE_PLAN.md) prüft `RB-17` zusammen mit Auftrag, Build, A2L, Änderung, Prüfbericht und Fahrzeugständen. Der spätere Nachweisplan verweist auf den zuvor gesicherten Rückleseplan. Die eigenständige Gegenprüfung vor der Stichtagsprüfung bleibt erforderlich.

## Vertrag und Grenzen von `E7.1a/1`

- Pro Datei gelten 256 KiB. Der vorbereitende Vergleich umfasst ein vollständiges Modul mit 1 bis 512 gespeicherten Zellen aus einer eigenständigen A2L. Für Includes ist die [separate Diagnose](A2L_COMPATIBILITY.md) verfügbar. Vollständige Firmwareabbilder bleiben außerhalb dieses Profils.
- `run`, `project`, `scope`, `module`, `xcu` und `tool` müssen in Plan und Beleg übereinstimmen. `tool` enthält `name`, konkrete numerische `version` und eine beim Betreiber eindeutig auflösbare `configuration`. `LAB` ist eine Übungskennung. Die Kennungen `INCA` und `CANape` starten keine Herstelleranwendung.
- `preparedBy` und `readBy` müssen verschiedene Kennungen sein. `readAt` liegt nach `frozenAt`. Beide Zeiten stehen in UTC mit Sekundengenauigkeit. `method` muss `separate-export` lauten. Die Aufnahme bindet `run` und `planSha256` zusätzlich selbst. Ein neuer Beleg allein kann eine alte Erfassung nicht auf einen anderen Plan umbuchen.
- `key` und `target` müssen jeweils eindeutig sein. Alle Speicherzellen einschließlich gespeicherter Achsen sind Pflicht. `address` ist die dezimale Byteadresse. `raw`, `physical` und `axes[].value` sind Zeichenketten. Für Zahlen gilt die Schreibweise von `String(number)` im lokalen Profil, für verbale Tabellen der exakte Anzeigetext. Es gibt keine Rundung oder Toleranz beim Vergleich.
- `indices` enthält die logischen Indizes ab null. `axes` enthält die geordnete Liste aus Eingangsgröße, referenzierter Stützstelle, Einheit und Wert. Eine virtuelle feste Achse hat `ref: null`. Eine leere Achsenliste ist ausdrücklich anzugeben. `quality` muss `draft`, `checked` oder `critical` sein. `attributes` enthält die vollständigen vereinbarten Prozessdaten wie Kommentar und Vorgangskennung.
- Ein struktureller Stopp bestätigt keine Zelle. Bei vergleichbaren Zeilen zählt `checked` alle exakt übereinstimmenden Zellen. `issue` bezeichnet die erste Abweichung in Planreihenfolge, gegebenenfalls mit der Position ab eins. Weitere betroffene Zellen sind in der Auswahl markiert.
- Der exportierte Befund enthält Zähler, feste Feldnamen, Fehlercodes und Prüfsummen. Dateipfade, Projekt- und Personennamen sowie Zellwerte bleiben außerhalb des Berichts. Auch Prüfsummen können vertrauliche Bestände wiedererkennbar machen.

## Reproduzieren

Im Repository mit Node 24 und installierten Projektabhängigkeiten ausführen.

```sh
d=examples/e7/readback
npm run --silent check:readback -- "$d/plan.sha256" "$d/plan.json" \
  examples/a2l-std/torque.a2l examples/a2l-std/torque.hex \
  "$d/transfer.cdfx" "$d/receipt.json" "$d/capture.json"
python3 scripts/check-readback.py
```

Für den Achsentausch die letzten beiden Dateien durch [swapped.receipt.json](../examples/e7/readback/swapped.receipt.json) und [swapped.capture.json](../examples/e7/readback/swapped.capture.json) ersetzen. Nur eine der beiden zu wechseln löst bereits `BINDING` aus.

| Exitcode | Aussage |
| --- | --- |
| `0` | Technische Übereinstimmung im vorgelegten Profil. `fieldAcceptance` bleibt `open`. |
| `1` | Aufruf, Dateizugriff, Größenlimit, Eingabeformat oder Ausführung fehlerhaft |
| `2` | Bindung, Beleg, Rekonstruktion oder fachlicher Vergleich fehlgeschlagen |

Browser und [CLI](../scripts/check-readback.mjs) verwenden denselben [Prüfer](../contracts/e7/tool-readback.ts). Der [zweite Leser](../scripts/check-readback.py) prüft ausschließlich das synthetische Paar. Er rekonstruiert die Rohwerte aus den 20 HEX-Bytes und vergleicht die öffentlichen XML-Werte ohne Auswertung der Verarbeitungsanweisung. Die [Tests](../tests/tool-readback.test.ts) vergleichen beide Ergebnisse.

**Grenze des Nachweises.** Prüfsummen und getrennte Kennungen dokumentieren die Zuordnung. Sie beweisen weder die Identität des Bearbeiters noch die unabhängige Herkunft der eingetragenen Werte. Wer alle Unterlagen einschließlich der getrennt verwahrten Planprüfsumme ersetzt, kann einen anderen stimmigen Versuch vorlegen. Die reale [Feldabnahme](OEM_PILOT.md) erfordert freigegebene Originale, die festgelegte Werkzeugversion und eine unabhängige Prüfung der Originalrücklesung beim Betreiber.

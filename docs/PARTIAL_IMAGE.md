# A2L.07 und A2L.07b · Vollabbilder schreibgeschützt prüfen

[Editor öffnen](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [Prüfsatz](../examples/partial-image) · [English quick start](#english-quick-start) · [Prüfbericht](VALIDATION.md)

**Vollabbild abgleichen** öffnet die [Prüfung einer getrennten Rücklesung](IMAGE_READBACK.md) in einem eigenen Tab. Dort die vorab verwahrte Planprüfsumme, die Originale und die Rücklesebelege neu auswählen. Projekt und Entwurf bleiben im Editor.

Ein Steuergeräteabbild kann Programme, Daten und unbelegte Adressen enthalten. Wie viele Bytes gehören zu den vereinbarten Kalibrierwerten? Die Werkstatt liest die Datei lokal und zeigt pro Segment die Belegung sowie die ausdrücklich vereinbarten Zellen. Diese Prüfung erzeugt weder eine Variante noch eine Patch-Kopie.

## In einer Minute ausprobieren

1. **Kalibrierdaten → Import → Vollabbild prüfen → Beispiel HEX** öffnen. Das Beispiel verwendet ein synthetisches ECM mit der Zielkennung `ORION-W2`.
2. Im Segment **Cal** die **Adressbereiche** aufklappen. Die eingebetteten Achsen und das Kennfeld belegen gemeinsam 20 Bytes von `0x0000FFF8` bis einschließlich `0x0001000B`. Der Übergang in die nächste HEX-Bank erzeugt keine Lücke.
3. Unter **Zelle suchen** nach `Torque[4]` suchen. Die beiden Bytes an `0x00010008` und `0x00010009` stammen aus getrennten Datensätzen. Gemeinsam ergeben sie 300 Nm. Die Suche nach `0x00010010` liefert die zwei Felder `FanDuty` (30 %) und `HeatLevel` (6) im selben Speicherwort.
4. **Bericht als JSON speichern** und **Beispiel S19** wählen. Die Sprache und der Suchfilter verändern den Bericht nicht. Zwischen HEX und S19 unterscheidet sich nur `format`.
5. **Beispiel BIN** wählen und **Dateibereiche und Zieladressen** aufklappen. Die Dateipositionen 37 und 38 liegen in zwei Bereichen. Sie bilden ein Wort an `0x00010008`. Alle drei Berichte stimmen bei den 14 Zellen und den vollständigen Bereichsbilanzen überein.

| Segment | Inklusive Adressen | Parameterbytes | Fremdbytes | Lücken | Größe |
| --- | --- | ---: | ---: | ---: | ---: |
| Boot | `0xFF00–0xFF3F` | 0 | 16 | 48 | 64 B |
| Cal | `0xFFF0–0x1001F` | 24 | 8 | 16 | 48 B |

**Parameterbytes** zählen physische Speicherplätze. Geteilte Wörter zählen einmal. Die Einzelwerte enthalten nur ihre freigegebenen Bits. **Fremdbytes** sind belegte Adressen außerhalb dieser Wörter, einschließlich Kennung, Steuerfeldern und Reserven. **Lücken** sind unbelegte Adressen innerhalb des jeweiligen Segments. Der Balken zeigt die Anteile, die aufklappbare Liste die tatsächliche Lage. Adressen zwischen den Segmenten gehören zu keiner Bilanz und dürfen keine Daten tragen.

## Eigene Dateien und Bestätigung

Unter **Eigene Dateien prüfen** gleichzeitig eine [A2L](../examples/partial-image/orion.a2l), eine passende Karte und genau ein Abbild auswählen. Die Reihenfolge der drei Dateien ist frei. Für [HEX](../examples/partial-image/orion.hex) und [S-Record](../examples/partial-image/orion.s19) gilt die [Segmentkarte](../examples/partial-image/orion.map.json). Für [BIN](../examples/partial-image/orion.bin) ist die [BIN-Karte](../examples/partial-image/orion.bin.map.json) erforderlich.

Die drei Vorgaben vorab mit der für den Datenstand verantwortlichen Stelle vereinbaren und über einen getrennten Weg erhalten. Nur für die öffentlichen Übungsdateien gelten diese Angaben.

| Eingabe | Übungswert |
| --- | --- |
| Zielkennung | `ORION-W2` |
| Basisadresse | `0xFF00` oder `65280` |
| SHA-256 der Segmentkarte für HEX und S19 | `a710e633378794bb79b4f590b6cb298348dfc364250038afe69b24368920be77` |
| SHA-256 der Segmentkarte für BIN | `485c5e13ab3ab0b9d87cc0515210526f31eb2aa2246b18507c3dcd5892d55db4` |

**Dateisatz prüfen** startet den Abgleich. Bei einer Abweichung gibt es keinen Teilbericht. Eine geänderte Auswahl oder Vorgabe entfernt den vorherigen Befund. Die Rückkehr zum Editor erhält den Entwurf. Die JSON-Datei enthält Kalibrierwerte, Zielkennung, Moduldaten, Karten- und A2L-Prüfsumme, Adressen und Belegungsinformationen. Beim Weitergeben die vereinbarte Vertraulichkeit beachten.

## Profil `A2L.07/1`

Die Karte ist UTF-8-JSON mit eindeutigen Feldnamen und ganzzahligen Adressen in Dezimalschreibweise. Der [Prüfer](../src/partial-image.ts) weist zusätzliche Felder und doppelte Schlüssel ab.

| Feld | Bedingung |
| --- | --- |
| `profile`, `module`, `a2lSha256` | Genau `A2L.07/1`, Name des einzigen Moduls und SHA-256 der unveränderten A2L-Datei in kleinen Hexziffern. Zeilenenden zählen mit. |
| `target`, `epkAddress` | Genau ein `EPK` und ein `ADDR_EPK` in `MOD_PAR`. Das Profil verlangt 1–64 ASCII-Zeichen aus Buchstaben, Ziffern, Punkt, Unterstrich und Bindestrich. Im Abbild liegt die vollständige Kennung mit abschließendem Nullbyte an der angegebenen Adresse in einem Firmwaresegment. |
| `base` | Niedrigste belegte Datenadresse und Anfang des ersten Segments. HEX- und S-Record-Adressen gelten absolut. Die Einsprungadresse spielt für die Basis keine Rolle. |
| `segments` | Aufsteigend sortierte, eindeutig benannte Bereiche mit `name`, `start`, positiver `length` und `role`. Halb offene Intervalle innerhalb von 32 Bit. `calibration` stimmt nach Name, Start und Länge exakt mit den A2L-`MEMORY_SEGMENT`-Einträgen überein. `firmware` beschreibt weitere Bereiche ausschließlich in der Karte. |
| `cells` | Für jede aufgelöste Speicherzelle genau ein Paar aus `key` und absoluter Anfangsadresse `addr`, einschließlich gespeicherter Achsen. Das gesamte Wort muss im selben Kalibriersegment liegen. Auch ein indirektes Ziel muss die vereinbarte Adresse treffen. |

Die A2L ist eine Einzeldatei mit dem unterstützten Modulprofil. In `MOD_PAR` sind neben der Kennung und ihrer Adresse eine optionale Version und eindeutige `DATA`-Segmente mit fünf Offsets `-1` vorgesehen. Herstellerabhängige Adressregeln, Seitenumschaltung, zusätzliche Module und Includes sind in diesem Prüfpfad ausgeschlossen. Die [bestehenden Layoutregeln](A2L_DYNAMIC_LAYOUT.md) gelten auch hier. Bei dynamischen Datensätzen müssen Zähler, Zeiger und Reserven vorliegen.

## BIN mit expliziter Zuordnung

Eine rohe Binärdatei trägt keine Zieladressen. Das Profil `A2L.07b/1` übernimmt alle Regeln der Segmentkarte, setzt `profile` auf `A2L.07b/1` und verlangt zusätzlich `ranges`. Für jeden Block gibt die verantwortliche Stelle vier Felder vor.

| Feld | Bedeutung |
| --- | --- |
| `offset` | Ganzzahlige Byteposition in der Datei ab 0. Der nächste Bereich schließt unmittelbar an. |
| `start` | Absolute 32-Bit-Zieladresse des ersten Bytes. Der erste Block beginnt an der bestätigten Basis. |
| `length` | 1 bis 1.048.576 Byte. Jeder Block liegt vollständig in einem Segment. |
| `sha256` | SHA-256 der unveränderten Blockbytes in 64 kleinen Hexziffern. |

Die Karte darf 1 bis 1.024 Blöcke enthalten. Die Dateibereiche decken die gesamte BIN-Datei bis 32 MiB genau einmal ab. Die Zielbereiche steigen ohne Überlappungen an. Unbelegte Adressen zwischen ihnen bleiben Lücken. Ein geliefertes Byte mit Wert `00` oder `FF` ist belegt. Header ohne Zieladresse, umsortierte Speicherbänke und implizite Füllbereiche sind ausgeschlossen. Größere zusammenhängende Bereiche vor der Freigabe der Karte in Blöcke bis 1 MiB aufteilen.

**Beispiel für `Torque[4]`.** Ab Dateiposition 29 liegen neun Bytes an `0x00010000` bis `0x00010008`. Der nächste Block beginnt an Position 38 und Zieladresse `0x00010009`. An den Positionen 37 und 38 stehen die Bytes `01` und `2C`. Die A2L legt die Bytefolge fest. Das Ergebnis ist 300 Nm.

| Stopp | Ursache und nächster Prüfschritt |
| --- | --- |
| `IMAGE_FILES` oder `IMAGE_MAP` | Passendes Profil, eindeutige Felder und Dateiauswahl prüfen. Für BIN ist eine eigene Karte erforderlich. |
| `IMAGE_PIN` oder `IMAGE_BASE` | Getrennt bestätigte Prüfsumme, Basis und ersten Bereich abgleichen. |
| `IMAGE_BIN_MAP` | Reihenfolge, Überdeckung, nicht zugeordnete Dateibytes oder Segmentgrenzen prüfen. |
| `IMAGE_BIN_SIZE` | Dateiende und erlaubte Länge abgleichen. Auch zusätzliche Bytes stoppen. |
| `IMAGE_BIN_DIGEST` | Der gelesene Inhalt weicht von der bestätigten Karte ab. Original und Datenstand vor Ort prüfen. |

Der BIN-Bericht enthält zusätzlich `fileRanges` mit `offset`, `start` und `length`. Dateinamen, Blockprüfsummen und fremde Byteinhalte kommen darin nicht vor. Die Positionen neben den Zellwerten sind dezimal, die Zieladressen in der Ansicht hexadezimal. Der BIN-Vergleich setzt eine **vorab unabhängig bestätigte** Karte voraus. Wer bei einem Fehler die Karte aus derselben fraglichen Datei neu erstellt, verliert diesen Vergleich.

## Grenzen und Stoppfälle

- Bildtext bis 96 MiB, Intel HEX oder S-Record (`.s19`, `.s28`, `.s37`, `.mot`, `.srec`). ASCII-Zeilen unter 530 Zeichen. Der Worker liest in 64-KiB-Blöcken. Die A2L darf 8.000.000 Byte groß sein, die Karte 256 KiB.
- Höchstens 128 Segmente mit zusammen 32 MiB Adressumfang, 512 KiB belegte Kalibriersegmentdaten, 4.096 Zellen und 32.768 zusammenhängende Bereiche. Einheiten bis 128 und Textwerte bis 512 UTF-16-Codeeinheiten. Diese Grenzen beschreiben Eingaben und Ergebnisse. Der gesamte Speicherbedarf hängt von Laufzeit und Browser ab.
- Prüfsummenfehler, fehlender Dateischluss, Überlappungen auch bei identischen Bytes, Daten außerhalb der Karte, ein unvollständiges Wort, ungültige Achsen oder Werte außerhalb ihrer A2L-Grenzen stoppen. Bei einem fehlenden direkten Parameterbyte nennt der Fehler Schlüssel und Adresse. Kein Auffüllen mit Nullen.
- Bei HEX und S19 können Änderungen an fremden Inhalten bei gleicher Belegung denselben Bericht ergeben. Bei BIN bindet die bestätigte Karte auch die Inhalte jedes gelieferten Blocks. Die Herkunft und die Vollständigkeit gegenüber einem realen Steuergerät bleiben unabhängig nachzuweisen. Der Bericht erteilt keine Schreib- oder Fahrzeugfreigabe. Der normale [Werteimport und die Patch-Kopie](EXCHANGE_PROFILE.md) bleiben getrennt.

## Reproduzieren

```sh
npx vitest run tests/partial-image.test.ts tests/partial-binary.test.ts
npm run check:exchange
node --max-old-space-size=128 scripts/measure-partial-image.mjs
node --max-old-space-size=128 scripts/measure-partial-image.mjs --bin
npm run build
npm run e2e -- e2e/partial-image.spec.ts
```

[Python und GNU objcopy](../scripts/check-exchange.mjs) prüfen die beiden Satzformate. Der [Python-Leser](../scripts/read-exchange.py) ordnet die 48 BIN-Bytes anhand von fünf festen Bereichen ohne Zugriff auf die Karte zu. Der [Lasttest](../scripts/measure-partial-image.mjs) erzeugt temporär zusätzliche synthetische Firmwaredaten und kontrolliert den Stopp ein Byte über dem Kartenlimit. Die unabhängige Rücklesung mit freigegebenen Originalen im Zielwerkzeug bleibt offen.

## English quick start

Open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) and select **Import → Inspect full image → HEX example**. Expand **Address ranges** under **Cal**. Search for `Torque[4]` to see 300 Nm at `0x00010008`. Save the JSON report and repeat with **S19 example**. Both files produce the same 14 cells and segment totals.

Choose **BIN example** and expand **File ranges and target addresses**. File offsets 37 and 38 span two blocks and produce the same 300 Nm. The three formats agree on every cell and segment range.

For local files, select a single-module A2L, the matching map and one image together. Use `A2L.07/1` for HEX or S-Record and [`A2L.07b/1`](../examples/partial-image/orion.bin.map.json) for BIN. Enter the target, base address and map digest from a separately confirmed source. The table above applies only to the public fixtures.

BIN requires 1–1,024 ordered ranges with a zero-based file `offset`, absolute target `start`, positive byte `length` up to 1 MiB and a lowercase `sha256` digest per block. Map every byte exactly once in ascending order, starting at the confirmed base. Each block must fit in one segment. The file and total mapped address budget are each 32 MiB. Both `00` and `FF` occupy addresses. Missing bytes, wrong identity, overlaps and digest mismatches stop the check. The read-only report includes calibration values, addresses and BIN file ranges. Keep it within the agreed scope.

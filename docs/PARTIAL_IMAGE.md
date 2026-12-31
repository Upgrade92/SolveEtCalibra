# A2L.07 · Vollabbilder schreibgeschützt prüfen

[Editor öffnen](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [Prüfsatz](../examples/partial-image) · [English quick start](#english-quick-start) · [Prüfbericht](VALIDATION.md)

Ein Steuergeräteabbild kann Programme, Daten und unbelegte Adressen enthalten. Wie viele Bytes gehören zu den vereinbarten Kalibrierwerten? Die Werkstatt liest die Datei lokal und zeigt pro Segment die Belegung sowie die ausdrücklich vereinbarten Zellen. Diese Prüfung erzeugt weder eine Variante noch eine Patch-Kopie.

## In einer Minute ausprobieren

1. **Kalibrierdaten → Import → Vollabbild prüfen → Beispiel HEX** öffnen. Das Beispiel verwendet ein synthetisches ECM mit der Zielkennung `ORION-W2`.
2. Im Segment **Cal** die **Adressbereiche** aufklappen. Die eingebetteten Achsen und das Kennfeld belegen gemeinsam 20 Bytes von `0x0000FFF8` bis einschließlich `0x0001000B`. Der Übergang in die nächste HEX-Bank erzeugt keine Lücke.
3. Unter **Zelle suchen** nach `Torque[4]` suchen. Die beiden Bytes an `0x00010008` und `0x00010009` stammen aus getrennten Datensätzen. Gemeinsam ergeben sie 300 Nm. Die Suche nach `0x00010010` liefert die zwei Felder `FanDuty` (30 %) und `HeatLevel` (6) im selben Speicherwort.
4. **Bericht als JSON speichern** und **Beispiel S19** wählen. Die Sprache und der Suchfilter verändern den Bericht nicht. Zwischen den Beispielen unterscheidet sich nur `format`. Die 14 Werte und die vollständige Bilanz stimmen überein.

| Segment | Inklusive Adressen | Parameterbytes | Fremdbytes | Lücken | Größe |
| --- | --- | ---: | ---: | ---: | ---: |
| Boot | `0xFF00–0xFF3F` | 0 | 16 | 48 | 64 B |
| Cal | `0xFFF0–0x1001F` | 24 | 8 | 16 | 48 B |

**Parameterbytes** zählen physische Speicherplätze. Geteilte Wörter zählen einmal. Die Einzelwerte enthalten nur ihre freigegebenen Bits. **Fremdbytes** sind belegte Adressen außerhalb dieser Wörter, einschließlich Kennung, Steuerfeldern und Reserven. **Lücken** sind unbelegte Adressen innerhalb des jeweiligen Segments. Der Balken zeigt die Anteile, die aufklappbare Liste die tatsächliche Lage. Adressen zwischen den Segmenten gehören zu keiner Bilanz und dürfen keine Daten tragen.

## Eigene Dateien und Bestätigung

Unter **Eigene Dateien prüfen** gleichzeitig eine [A2L](../examples/partial-image/orion.a2l), eine [Segmentkarte](../examples/partial-image/orion.map.json) und genau ein [HEX](../examples/partial-image/orion.hex)- oder [S-Record](../examples/partial-image/orion.s19)-Abbild auswählen. Die Reihenfolge ist frei.

Die drei Vorgaben vorab mit der für den Datenstand verantwortlichen Stelle vereinbaren und über einen getrennten Weg erhalten. Nur für die öffentlichen Übungsdateien gelten diese Angaben.

| Eingabe | Übungswert |
| --- | --- |
| Zielkennung | `ORION-W2` |
| Basisadresse | `0xFF00` oder `65280` |
| SHA-256 der Segmentkarte | `a710e633378794bb79b4f590b6cb298348dfc364250038afe69b24368920be77` |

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

Die A2L ist eine Einzeldatei mit dem unterstützten Modulprofil. In `MOD_PAR` sind neben der Kennung und ihrer Adresse eine optionale Version und eindeutige `DATA`-Segmente mit fünf Offsets `-1` vorgesehen. Herstellerabhängige Adressregeln, Seitenumschaltung, zusätzliche Module, Includes und Rohbinärdateien sind in diesem Prüfpfad ausgeschlossen. Die [bestehenden Layoutregeln](A2L_DYNAMIC_LAYOUT.md) gelten auch hier. Bei dynamischen Datensätzen müssen Zähler, Zeiger und Reserven vorliegen.

## Grenzen und Stoppfälle

- Bildtext bis 96 MiB, Intel HEX oder S-Record (`.s19`, `.s28`, `.s37`, `.mot`, `.srec`). ASCII-Zeilen unter 530 Zeichen. Der Worker liest in 64-KiB-Blöcken. Die A2L darf 8.000.000 Byte groß sein, die Karte 256 KiB.
- Höchstens 128 Segmente mit zusammen 32 MiB Adressumfang, 512 KiB belegte Kalibriersegmentdaten, 4.096 Zellen und 32.768 zusammenhängende Bereiche. Einheiten bis 128 und Textwerte bis 512 UTF-16-Codeeinheiten. Diese Grenzen beschreiben Eingaben und Ergebnisse. Der gesamte Speicherbedarf hängt von Laufzeit und Browser ab.
- Prüfsummenfehler, fehlender Dateischluss, Überlappungen auch bei identischen Bytes, Daten außerhalb der Karte, ein unvollständiges Wort, ungültige Achsen oder Werte außerhalb ihrer A2L-Grenzen stoppen. Bei einem fehlenden direkten Parameterbyte nennt der Fehler Schlüssel und Adresse. Kein Auffüllen mit Nullen.
- Die Prüfung belegt den beschriebenen Ausschnitt. Die Prüfsumme der Karte bindet die A2L und die vereinbarten Adressen. Sie authentifiziert weder den Urheber noch das gesamte Firmwareabbild. Änderungen an fremden Inhalten bei gleicher Belegung können denselben Bericht ergeben. Der Bericht erteilt keine Schreib- oder Fahrzeugfreigabe. Der normale [Werteimport und die Patch-Kopie](EXCHANGE_PROFILE.md) bleiben getrennt.

## Reproduzieren

```sh
npx vitest run tests/partial-image.test.ts
npm run check:exchange
node --max-old-space-size=128 scripts/measure-partial-image.mjs
npm run build
npm run e2e -- e2e/partial-image.spec.ts
```

[Python und GNU objcopy](../scripts/check-exchange.mjs) prüfen die beiden öffentlichen Dateien anhand ihrer Adressen. Der [Lasttest](../scripts/measure-partial-image.mjs) erzeugt temporär weitere 31 MiB synthetische Firmwaredaten und kontrolliert den Stopp ein Byte über dem Kartenlimit. Die unabhängige Rücklesung mit freigegebenen Originalen im Zielwerkzeug bleibt offen.

## English quick start

Open [Calibration data](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=en) and select **Import → Inspect full image → HEX example**. Expand **Address ranges** under **Cal**. Search for `Torque[4]` to see 300 Nm at `0x00010008`. Save the JSON report and repeat with **S19 example**. Both files produce the same 14 cells and segment totals.

For local files, select a single-module A2L, an `A2L.07/1` map and a HEX or S-Record file together. Enter the separately confirmed target, base address and map digest. For the public fixtures only, use the three values in the table above. This is a read-only check. Missing parameter bytes, wrong identity, overlaps and addresses outside the map stop the entire check. The report excludes firmware contents but includes calibration values and addresses. Keep it within the agreed scope.

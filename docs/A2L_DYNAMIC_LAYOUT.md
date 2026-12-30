# A2L.04 · Wie viele Stützstellen sind tatsächlich belegt?

[Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [Beispieldateien](../examples/a2l-dynamic) · [Austauschprofil](EXCHANGE_PROFILE.md) · [Prüfbericht](VALIDATION.md)

`Torque` hat Platz für vier Drehzahlpunkte. Die Datei `curve.a2l` allein verrät noch nicht, wo der erste Drehmomentwert steht. Erst das Byte an `0x2000` legt fest, wie viele Stützstellen vor den Werten liegen. Alle Beispiele sind synthetisch und enthalten keine ausführbare Firmware.

## In der Werkstatt ausprobieren

1. In einer Projektkopie als **Kalibrierpilot** die **Kalibrierdaten** öffnen. **Import → Dynamische Kennlinie · NO_AXIS_PTS_X → 2 Punkte · DIRECT** wählen. Die Vorschau zeigt vier Parameter, davon zwei Stützstellen. `FNC_VALUES` beginnt bei `0x00002008`. Mit Kommentar als neue Variante `CurveShort` übernehmen.
2. Unter **Import** die Probe **3 Punkte · DIRECT** öffnen. Bei gleicher Beschreibung beginnt das Feld nun zwei Bytes später. Als `CurveLong` hinzufügen, um beide Varianten zu vergleichen. Bei Wahl von **Aktive Variante migrieren** ersetzt die Bestätigung alle Werte des Zielstands durch das vollständige Parameterabbild. Der frühere Stand bleibt im Journal.
3. **3 Punkte · PWORD / PLONG** als `CurveIndirect` hinzufügen. Bei `Torque[1]` erscheinen 200 Nm bei 2.000 rpm, die Belegung 3 / 4 und die Adresse `0x00002082`. Mit einem Kommentar den Rohwert auf 520 ändern. Nach erneutem Öffnen zeigt **Export** den zugehörigen Speicherplan.
4. Zum Vergleich der Ausgaben die unten angegebenen Bytes prüfen. Für eine Patch-Kopie ist ein freigegebener Stand erforderlich. Die bisherigen Rollen-, Prüfstands- und Zielbedingungen gelten unverändert. Nur die dafür vorgesehenen synthetischen Abbilder verwenden.

Für eigene Eingaben die A2L, alle erforderlichen `/include`-Quellen und genau **ein** vollständiges HEX- oder S-Record-Parameterabbild zusammen auswählen. Die Oberfläche erlaubt insgesamt bis zu 32 Dateien. Die Quellen zusammen dürfen höchstens 8 MB belegen, der Bildtext höchstens 16 MB mit maximal zwei Millionen adressierten Bytes. Der Import erfolgt lokal in einem Schritt. Die Vorschau zeigt die ersten acht Datensätze, geprüft werden alle. Die bisherigen Formate ohne bildabhängiges Layout behalten den getrennten Struktur- und Werteimport.

## Speicherplan zum Gegenlesen

Beide direkten Proben verwenden [curve.a2l](../examples/a2l-dynamic/curve.a2l) mit `MSB_FIRST`. Die Zeigerprobe verwendet [indirect.a2l](../examples/a2l-dynamic/indirect.a2l) mit `MSB_LAST`. Adressen in der Tabelle sind hexadezimal, Werte in den Spalten für Drehzahl und Drehmoment dezimal.

| Abbild | Punkte / Kapazität | Drehzahlen in rpm | Drehmomente in Nm | Änderung von `Torque[1]` |
| --- | --- | --- | --- | --- |
| [short.hex](../examples/a2l-dynamic/short.hex) · [S19](../examples/a2l-dynamic/short.s19) | 2 / 4 | ab `2002` mit 1000, 2000 | ab `2008` mit 100, 200 | `200A–200B` von `00 C8` auf `02 08` |
| [long.hex](../examples/a2l-dynamic/long.hex) · [S19](../examples/a2l-dynamic/long.s19) | 3 / 4 | ab `2002` mit 1000, 2000, 3000 | ab `200A` mit 100, 200, 300 | `200C–200D` von `00 C8` auf `02 08` |
| [indirect.hex](../examples/a2l-dynamic/indirect.hex) · [S19](../examples/a2l-dynamic/indirect.s19) | 3 / 4 | ab `2040` mit 1000, 2000, 3000 | ab `2080` mit 100, 200, 300 | `2082–2083` von `C8 00` auf `08 02` |

Bei der direkten Ablage folgen auf den Zähler ein Füllbyte `A5`, die aktiven X-Punkte, das reservierte Byte `B6` und das Füllbyte `C7`. Die indirekte Probe belegt im Kopf zwölf Bytes. An `2002` verweist `40 20` auf die Achse, an `2008` verweist `80 20 00 00` auf das Wertefeld. Dazwischen stehen `B6 C7 D8 E9`. Die Lücken zwischen Kopf, Achse und Werten gehören keinem Feld. Die Werkstatt erzeugt dort keine Daten.

**Gegenprobe.** Der [Modultest](../tests/a2l-dynamic-layout.test.ts) kopiert die unveränderten Zielwerte zusätzlich nach `2090` und ändert den Zeiger im Patch-Ziel auf diese Adresse. Schon der andere Zeiger stoppt die Kopie mit `LAYOUT_MISMATCH`. Ein unveränderter Zeiger mit abweichenden Füllbytes ist dagegen erlaubt. Diese Bytes bleiben aus der Zieldatei erhalten.

## Regeln für die Übernahme

| Bereich | Unterstützter Umfang und Stopp |
| --- | --- |
| Objekte | `CURVE` und `MAP` mit ausschließlich eingebetteten `STD_AXIS`. Je Achse eine explizit feste Anzahl oder ein `NO_AXIS_PTS_X` bzw. `NO_AXIS_PTS_Y` vom Typ `UBYTE`, `UWORD` oder `ULONG`. Bei kompakter Ablage steht der Zähler vor der betroffenen Achse und vor den Funktionswerten. Positionen ab 1, ohne Lücken oder Wiederholungen. |
| Grenzen | Die Kapazität aus `AXIS_DESCR` muss im Zählertyp darstellbar sein. Eine deklarierte `MATRIX_DIM` beschreibt die Kapazitäten. Die tatsächliche Länge liegt je Achse zwischen 1 und der Kapazität. Pro Datensatz maximal 100.000 Zellen einschließlich Achsen bei Vollbelegung, insgesamt höchstens 100.000 aktive Parameter. |
| Anordnung | Kompakte Felder belegen ihre aktuelle Länge. `STATIC_RECORD_LAYOUT` verwendet die Kapazitäten auch für den Abstand der Zeilen oder Spalten. Inaktive Zellen bleiben unverändert. `ROW_DIR` lässt X zuerst laufen, `COLUMN_DIR` Y. |
| Ausrichtung | Lokale `ALIGNMENT_*`-Angaben gehen `MOD_COMMON` vor. Ohne Angabe ist ein natürlich ausgerichteter Beginn erforderlich. Für Füllbytes zwischen Feldern muss die Ausrichtung explizit sein. Unterstützt sind 1, 2, 4 oder 8, sofern die Grenze die jeweilige Feldbreite teilt. `RESERVED` belegt `BYTE`, `WORD` oder `LONG`. |
| Zeiger und Segment | `PWORD` und `PLONG` lesen eine absolute, ausgerichtete 16- bzw. 32-Bit-Adresse in der Bytefolge des Objekts. Ein Verweis pro Feld, keine Nulladresse und keine Ketten. Nur eindeutige, disjunkte `DATA`-Segmente mit fünf Offsets `-1` und ohne Unterblöcke. Der gesamte Datensatz einschließlich der Ziele muss in dasselbe Segment passen. Keine Aliase, auch in Füllbytes. |
| Bild und Revision | Zähler, Zeiger, aktive Felder, Füllbytes, Reserven und statische Restflächen vollständig liefern. Zusätzliche Datenbytes stoppen den Parameterimport. Der bestätigte Bildtext wird mit den A2L-Quellen im lokalen Projektjournal abgelegt. Projekt- und vollständige Auditexporte entsprechend vertraulich behandeln. |
| Weitere Änderungen | Die Werkstatt editiert aktive Zellen. Anzahl und Zeiger sind keine editierbaren Kalibrierwerte. Für geänderte Längen oder Adressen A2L und Bild erneut zusammen prüfen. Bei unverändertem Plan genügt für reine Wertänderungen der Bildimport mit identischen geschützten Bytes. |
| Export | HEX und S19 erhalten die geschützten Bytes aus dem Import. Eine Patch-Kopie fordert vollständige Datensätze sowie gleiche Zähler und Zeiger, prüft die Achsen der berührten Objekte und behält alle nicht gewählten Bits des Ziels. CDFX bindet den aufgelösten Plan, enthält aber keine Füllbytes. Für die Wiederherstellung JSON oder SQLite verwenden. |

## Nachweisgrenze

`npm run check:exchange` lässt GNU Binutils HEX und S19 wechselseitig umsetzen. Python liest die Adressen und die XML-Werte getrennt aus. Die Solladressen und Datenbytes sind im [Prüfskript](../scripts/check-exchange.mjs) unabhängig vom Layoutleser hinterlegt. Die [Browserfälle](../e2e/a2l-dynamic-layout.spec.ts) prüfen außerdem beide Sprachen, einen Offline-Neustart und den gesperrten Download.

Das ist ein begrenztes lokales Profil für [ASAM MCD-2 MC](https://www.asam.net/standards/detail/mcd-2-mc/). Ein zweiter A2L-Parser, der reale Rückimport in einer benannten Version von INCA oder CANape und die Erprobung mit freigegebenen Kundendaten stehen für [E7.1](OEM_PILOT.md) aus. Vollständige Firmwareabbilder als Eingabe, segmentübergreifende oder herstellerspezifische Adressierung und das Schreiben an einem Steuergerät bleiben außerhalb des Profils.

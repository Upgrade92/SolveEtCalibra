# A2L.03 · Zwei Kalibrierwerte in einem Speicherwort

[Werkstatt öffnen](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [English quick start](../README.en.md#try-a-shared-word) · [Beispieldaten](../examples/a2l-mask) · [Prüfbericht](VALIDATION.md)

Ein Lüfter und eine Heizstufe teilen sich die Adresse `0x1234`. Die A2L beschreibt sechs der 16 Bits. Ein Benutzer darf die Lüfterleistung ändern, ohne die Heizstufe oder die zehn übrigen Bits umzuschreiben. Zwei Dateien mit denselben Kalibrierwerten können in diesen zehn Bits voneinander abweichen.

## In der Werkstatt ausprobieren

1. In einer Projektkopie die **Kalibrierdaten** als **Kalibrierpilot** öffnen. Unter **Import → Gemeinsames Speicherwort · BIT_MASK → 1 · Struktur prüfen · flags.a2l** die Vorschau ansehen. Die zwei Parameter bekommen die neue Variante `BitFields` mit der xCU `ECU`. Einen Kommentar eingeben und **Import übernehmen**.
2. Erneut **Import** öffnen und **2 · Werte prüfen · flags.hex** wählen. In der Vorschau steht ein Speicherwort mit unbelegten Bits. Mit einem Kommentar übernehmen. Alternativ die [S19-Datei](../examples/a2l-mask/flags.s19) im Dateidialog auswählen.
3. `FanDuty` zeigt 30 % beim Rohwert 3. Die Speichermaske `0x0038` belegt die Bits 3 bis 5. Die Rohwertmaske `0x7` erlaubt hier die ganzen Zahlen 0 bis 7. Mit 8 bleibt **Änderung speichern** gesperrt. Jetzt 5 eingeben, den Wechsel auf 50 % begründen und speichern. `HeatLevel` steht weiter auf 6.
4. Über **Export → Intel HEX** das neue Parameterabbild prüfen. In der Datenzeile stehen an `0x1234` die Bytes `A6 6B`. Auch nach einem Offline-Neustart und erneuter Auswahl von `BitFields` müssen diese Bytes erhalten bleiben.
5. Für die gemeinsame Änderung `HeatLevel` auf 2 setzen und speichern. Jetzt ergibt der Export `A2 6B`. Bei **Export → CDFX · Profil 1** erscheinen die physischen Werte 50 und 2. Der Rückimport prüft beide logischen Felder gegen die identische A2L.

Die [A2L](../examples/a2l-mask/flags.a2l) und das [HEX-Parameterabbild](../examples/a2l-mask/flags.hex) sind in der Anwendung enthalten. Das zweite Angebot erscheint nur bei der leeren Beispielstruktur. Eigene A2L-Dateien mit dem passenden Parameterabbild über die lokale Dateiauswahl laden.

## Sollwerte und unabhängige Gegenprobe

Die Beispiele verwenden `UWORD` mit `MSB_FIRST`. Bit 0 ist das niederwertigste Bit des dekodierten Wortes. Die Anzeige nennt die Maske im Speicher und die Maske für die Eingabe nach der Verschiebung.

| Bereich | Maske im Wort | Anfangswert | Änderung |
| --- | --- | --- | --- |
| `FanDuty` | `0x0038` | Roh 3, physisch 30 % | Roh 5, physisch 50 % |
| `HeatLevel` | `0x0700` | Roh 6 | Roh 2 |
| Unbelegte Bits | `0xF8C7` | `0xA043` im Parameterabbild | `0xC042` im separaten Patch-Original |

**Patch-Probe.** Den Stand aus Schritt 5 unter **Prüfung** mit Begründung freigeben. Unter **Export → HEX / S-Record · Bestehende Datei patchen** eines der synthetischen Originale für [HEX](../examples/a2l-mask/original.hex) oder [S19](../examples/a2l-mask/original.s19) öffnen. Nur für diese unsignierten Testdateien die Voraussetzung bestätigen. Vor jeder Probe wieder das jeweilige Original wählen. Die Bytes `AB` davor und `CD` danach gehören zu keinem Parameter.

| Ausgewählte Änderungen | Parameterabbild aus `A6 5B` | Patch-Kopie aus `C6 5A` | Geänderte Datenbytes im Patch |
| --- | --- | --- | --- |
| Keine Wertänderung | `A6 5B` | `C6 5A` | 0 |
| `FanDuty` | `A6 6B` | `C6 6A` | 1 |
| `HeatLevel` | `A2 5B` | `C2 5A` | 1 |
| `FanDuty, HeatLevel` | `A2 6B` | `C2 6A` | 2 |

Die Spalte „Parameterabbild“ zeigt jeweils einen vollständigen Stand mit der angegebenen Änderung. Die Auswahl einzelner IDs erfolgt nur beim Patch. Beim unveränderten Durchlauf bleibt der Text des Patch-Originals bytegleich. Bei Änderungen dürfen sich nur ausgewählte Bits und betroffene Satzprüfsummen ändern. Das Zielwort muss vollständig vorliegen, selbst wenn nur ein Bit geändert wird.

`npm run check:exchange` vergleicht beide Adressbelegungen und die drei Patch-Ergebnisse über GNU Binutils und einen Python-Leser mit festen Sollwerten. Der XML-Leser prüft die beiden Namen, Rohwerte, physischen Werte und die gemeinsame Adresse. Die [Modultests](../tests/a2l-bit-mask.test.ts) prüfen u. a. alle 256 Ausgangsbytes eines weiteren Beispiels mit nicht zusammenhängenden Masken. Die [Browserfälle](../e2e/a2l-bit-mask.spec.ts) verfolgen die Änderung einschließlich Download.

## Woher kommen die übrigen Bits?

- **Parameterabbild.** Der bestätigte Import hinterlegt die unbelegten Bits separat im Journal. Beim regulären Export werden diese Bits mit sämtlichen definierten Feldern zusammengesetzt. Wenn alle Bits durch die A2L belegt sind, reichen die vollständigen Feldwerte.
- **Änderung und Projektkopie.** Ein Einzelwert, eine Vorlage und CDFX liefern keine unbelegten Bits. Vorhandene Bits bleiben am Ziel. JSON, SQLite und Replay erhalten die Herkunft über den bestätigten Import. Beim Verzweigen gilt zunächst derselbe Stand. Ein Merge übernimmt die unbelegten Bits des Zielzweigs.
- **Neues Schema.** Bei jeder A2L-Migration entfällt die bisherige Belegung der übrigen Bits. Ein geänderter Maskenwert, eine andere Adresse oder Bytefolge machen zudem das betroffene logische Feld inkompatibel. Ein erneuter Werteimport setzt die erforderlichen Bits auch bei gleichen Kalibrierwerten. Ein abweichendes Original im selben Stand erfordert eine eigene neue Variante aus der A2L.
- **Patch-Kopie.** Maßgeblich sind die nicht gewählten Bits des ausdrücklich ausgewählten Originals. Das gilt auch für ein zweites Kalibrierfeld im selben Byte. Die [Prüfungen zur Freigabe und Signaturabdeckung](EXCHANGE_PROFILE.md#patch-kopie) bleiben bestehen.

## Unterstütztes Profil und Stoppbedingungen

Fachlicher Bezug ist [ASAM MCD-2 MC](https://www.asam.net/standards/detail/mcd-2-mc/), Version 1.7.1, Abschnitt 4.7.29. Die folgende Auswahl ist das lokale Profil von SolveEtCalibra.

- Direkte skalare `CHARACTERISTIC` vom Typ `VALUE` mit `UBYTE`, `UWORD`, `ULONG` oder `A_UINT64`. Der Parser akzeptiert positive dezimale und hexadezimale Masken innerhalb der Wortbreite. Ein Speicherwort hat eine gemeinsame Startadresse, Breite und Bytefolge. Alle Masken darin müssen paarweise disjunkt sein. Deklarierte Speichersegmente müssen das gesamte Wort eindeutig enthalten.
- Die Verschiebung erfolgt bis zum niedrigsten gesetzten Maskenbit, danach greift die Umrechnung. Lücken bleiben erhalten. Bei `0x0A` sind die Rohwerte 0, 1, 4 und 5 möglich. Der Wert 2 würde ein nicht zugeordnetes Bit setzen. Das gesamte Wort wird mit Ganzzahlarithmetik verarbeitet. Logische Rohwerte müssen als sichere JavaScript-Ganzzahlen darstellbar sein.
- `BIT_MASK` sperrt unzulässige Masken oder Typen, `MASK_OVERLAP` doppelt beanspruchte Bits, `ADDRESS` überlappende oder unvollständige Wörter und `TYPE` nicht darstellbare Rohwerte. Bei `MASK_SOURCE` fehlt eine vollständige, gültige Belegung. `MASK_MISMATCH` meldet abweichende unbelegte Bits im selben Zielstand.
- Vorzeichenbehaftete Masken, Fließkommamasken, maskierte Achsen oder Blöcke und `BIT_OPERATION` bleiben außerhalb des Profils. Die synthetische Prüfung bestätigt weder die Zuordnung zu einem realen Steuergerät noch einen Gegenimport in INCA oder CANape. [E7.1 und Praxistest](OEM_PILOT.md) bleiben offen.

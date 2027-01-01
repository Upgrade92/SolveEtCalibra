# E7.1b · Vollabbild mit einer getrennten Rücklesung abgleichen

[Beispiel öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&imageReadback=1&lang=de) · [English quick start](#english-quick-start) · [Prüfsatz](../examples/e7/image-readback) · [Abbild, Karte und A2L](../examples/partial-image) · [Prüfbericht](VALIDATION.md)

Mit [E7.1c](READBACK_CORPUS.md) lassen sich mindestens drei vorab festgelegte Einzelprüfungen für dieselbe Werkzeugversion und Konfiguration gemeinsam auswerten.

**Sind 300 Nm wirklich derselbe Messpunkt?** Im synthetischen Lauf `IR-42` liegt `Torque[4]` bei `0x00010008`, 1500 rpm und 30 °C. Unter **Integration & API → Vollabbild abgleichen** stimmen im Referenzlauf alle 14 Zellen überein. Unter **Falscher Betriebspunkt** meldet die zweite Stelle denselben Wert an derselben Adresse bei 2000 rpm. Jetzt stimmen 13 Zellen überein. Der Abgleich stoppt mit `DIFFERENCE · axes`. Im Beispiel hebt die Tabelle die abweichende Angabe hervor.

Vom [Vollabbildbericht](PARTIAL_IMAGE.md) öffnet sich die Prüfung in einem eigenen Tab. Es werden keine Dateien oder Entwürfe übernommen. Die Suche findet die Ansicht über `IR-42`. Für reine Parameterdateien mit CDFX gilt weiterhin der separate [Vertrag E7.1a](TOOL_READBACK.md).

## Vor der Übergabe

1. Die fachliche Stelle vereinbart Lauf, Projekt, Umfang, Modul, Steuergerät, Zielkennung, Revision, Werkzeug samt Version und Konfiguration. Sie legt die Originale, alle Zellen und Betriebspunkte im [Plan](../examples/e7/image-readback/plan.json) fest. Die SHA-256-Prüfsumme der exakten Plandatei wird **vor der Übergabe getrennt verwahrt**. Ein gemeinsam mit der Antwort ausgetauschter Plan samt Prüfsumme würde keine unabhängige Vorgabe liefern.
2. Eine andere Person liest die Originale am vereinbarten Arbeitsplatz zurück. Sie erfasst die Beobachtungen als [Rücklesung](../examples/e7/image-readback/capture.json) und stellt dazu einen [Beleg](../examples/e7/image-readback/receipt.json) mit Lauf, Plan- und Rückleseprüfsumme, Kennung, Zeitpunkt und Methode `separate-export` aus. Die Angaben müssen mit der Rücklesung übereinstimmen. Personenkennungen müssen sich auch ohne Groß-/Kleinschreibung unterscheiden. Die Rücklesung muss nach der Planfestlegung liegen. Zeiten in UTC mit ganzen Sekunden.
3. Unter **Eigene Dateien prüfen** zuerst die separat verwahrte Prüfsumme, dann die sechs Dateien in beliebiger Reihenfolge auswählen. Jede Rolle muss genau einmal vorkommen. Eine neue Auswahl verwirft den bisherigen Befund. Es gibt keine Ergänzung aus dem Beispiel.
4. Bei einem Stopp das betroffene Feld beim Betreiber prüfen und den Originallauf erhalten. Geänderte Vorgaben erfordern einen neuen Plan. Für die Weitergabe steht der zusammengefasste JSON-Befund bereit.

| Rolle | Dateiname im Browser | Inhalt und Grenze |
| --- | --- | --- |
| Separater Nachweis | `plan.sha256` | 64 kleine Hexzeichen, optional LF oder CRLF |
| [Plan](../contracts/e7/image-plan.schema.json) | `plan.json` | 1 bis 512 eindeutige Zellen, alle Zellen des Bildbefunds |
| Beschreibung | `*.a2l` | Ein Modul gemäß Vollabbildprofil, höchstens 8.000.000 Byte |
| Karte | `map.json` | `A2L.07/1` für Satzdateien oder `A2L.07b/1` für BIN |
| Original | `*.hex`, `*.s19`, `*.s28`, `*.s37`, `*.mot`, `*.srec` oder `*.bin` | Höchstens 96 MiB Satzdatei bzw. 32 MiB BIN, maximal 32 MiB kartiert |
| [Beleg](../contracts/e7/image-receipt.schema.json) | `receipt.json` | Bindet die exakten Bytes von Plan und Rücklesung |
| [Rücklesung](../contracts/e7/image-capture.schema.json) | `capture.json` | 1 bis 512 Beobachtungen mit Rohwert und physikalischem Wert |

Für JSON sind Präfixe mit Punkt wie `orion.bin.map.json` zulässig. Je JSON-Datei gelten höchstens 256 KiB. Zusätzliche Felder, doppelte Schlüssel und durch Rundung verfälschte Ganzzahlen sind unzulässig. Die Schemata beschreiben die Struktur. Der [Prüfcode](../contracts/e7/image-readback.ts) prüft zusätzlich Bezüge, Grenzen und Originale.

## Was wird verglichen?

- `a2lSha256` und `mapSha256` binden die unveränderten Dateien. `imageFormat`, `imageBytes` und `imageBlocks` binden das gesamte Abbild einschließlich Fremdbytes und Zeilenenden. Für `imageBlocks` ab Dateiposition 0 je 1.048.576 aufeinanderfolgende Originalbytes in Dateireihenfolge mit SHA-256 prüfen. Den letzten Teil in seiner tatsächlichen Länge verwenden. Die Einträge sind kleine Hexzeichen. Die separaten Adressbereiche der BIN-Karte behalten ihre eigenen Prüfsummen.
- Zielkennung, Basis, EPK, Zuordnung und Speicherbereiche müssen die [Vollabbildprüfung](PARTIAL_IMAGE.md) bestehen. Die Werkstatt rekonstruiert den vollständigen Umfang aus A2L, Karte und Bild. Eine gemeinsam in Plan und Rücklesung falsch angegebene Adresse oder Stützstelle stoppt bereits hier.
- Der Schlüssel `key` bestimmt die Zelle unabhängig von der Reihenfolge. Adresse, Bytebreite, Bitmaske, Einheit, Indizes und geordnete Achsen mit Eingang, Referenz, Stützstellenwert und Einheit müssen übereinstimmen. Feste Achsen haben `ref: null`. Ohne Maske gilt `bitMask: null`. Rohwert, physikalischer Wert und Stützstellen werden als exakte Zeichenketten verglichen. Es gibt keine Rundung oder implizite Toleranz.
- `checked` zählt vollständig übereinstimmende Zellen. Bei `DIFFERENCE` zählt `differences` je Feld die betroffenen Zellen. Eine Zelle kann in mehreren Feldzählern erscheinen. Eine fehlende Beobachtung zählt unter `missing`. Strukturelle Fehler beenden die Prüfung mit null bestätigten Zellen. Dazu gehören zusätzliche oder doppelte Schlüssel, eine falsche Revision und ein als Rücklesung wiederverwendeter Werkstattbericht (`ECHO`).

## Lokal wiederholen

```sh
d=examples/e7/image-readback
s=examples/partial-image/orion
npm run --silent check:image-readback -- "$d/plan.sha256" "$d/plan.json" \
  "$s.a2l" "$s.bin.map.json" "$s.bin" "$d/receipt.json" "$d/capture.json"
npm run --silent check:image-readback -- "$d/plan.sha256" "$d/plan.json" \
  "$s.a2l" "$s.bin.map.json" "$s.bin" "$d/shift.receipt.json" "$d/shift.capture.json"
python3 scripts/check-image-readback.py
```

Die CLI liefert eine JSON-Zeile. Exit `0` bedeutet vollständige Übereinstimmung, `1` einen Eingabe-, Datei- oder Ausführungsfehler und `2` einen fachlichen Stopp einschließlich fehlender Bindungen. Der zweite Aufruf endet absichtlich mit `2`. Der [Python-Leser](../scripts/check-image-readback.py) prüft das öffentliche BIN-Beispiel über feste Dateipositionen, Bytefolgen und Masken unabhängig von der Anwendung. Die [Modultests](../tests/image-readback.test.ts) und [Browsertests](../e2e/image-readback.spec.ts) decken Referenz, Gegenproben und lokale Übergabe ab.

## Aussagegrenze

Nur für die öffentlichen Beispiele werden Originalangaben nebeneinander angezeigt und sieben Beispieldateien angeboten. Eigene Dateien bleiben im lokalen Prüfablauf ohne Projektimport oder Upload. Der Worker gibt ausschließlich Profil, Status, feste Fehler- und Feldnamen sowie Zähler zurück. Die Ergebnisdatei enthält weder Parameterkennungen, Werte und Adressen noch Personen, Dateinamen oder Prüfsummen. Der Vollabbildbericht selbst enthält detaillierte Daten und bleibt beim Betreiber.

`fieldAcceptance` bleibt auch bei `ok: true` auf `open`. Kennungen, Uhrzeiten und Prüfsummen belegen allein weder die Identität der Person noch die Herkunft aus einem Fremdwerkzeug. Ein umgeschriebener oder erfundener Beleg lässt sich damit nicht generell ausschließen. `LAB` bezeichnet die synthetische Vorprobe. Die fachliche Stelle muss Originale, tatsächliche Werkzeugversion, getrennte Ausführung, Qualität und Herkunft vor Ort bestätigen. Keine Freigabe, kein Schreiben und kein Fahrzeugzugriff.

## English quick start

Open [Compare full image](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&imageReadback=1&lang=en) and select **Wrong operating point**. The address, 300 Nm and 30 °C all match. One observation reports 2000 rpm instead of 1500 rpm. The check stops at 13 of 14 cells. Switch to **Reference run** to see a complete match.

For **Check local files**, keep the original plan digest separately before handoff. Select it first, then the plan, A2L, segment map, original HEX/S-record/BIN, receipt and independently captured values. See the table and CLI examples above. Only the public fixtures show actual values. The exported result contains status, field names and counts. A successful comparison grants no approval. Independent readings from a named INCA or CANape release on authorised originals are still pending.

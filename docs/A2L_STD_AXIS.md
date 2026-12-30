# A2L.02 · Eingebettete Achsen in Kennlinien und Kennfeldern

[Werkstatt](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [English quick start](../README.en.md#try-embedded-axes) · [Beispieldaten](../examples/a2l-std) · [Prüfergebnisse](VALIDATION.md)

Ein Kalibrierwert kann an der richtigen Adresse stehen und trotzdem zum falschen Betriebspunkt gehören. Im Beispiel liegen Drehzahl und Temperatur zusammen mit sechs Drehmomentwerten in einem Datensatz. Wer die Anfangsadresse des Datensatzes für die erste Kennfeldzelle hält, würde beim Schreiben die erste Drehzahl überschreiben.

## Im Browser ausprobieren

1. **Kalibrierdaten** in einer Projektkopie als **Kalibrierpilot** öffnen. Unter **Import → Eingebettete Achsen · STD_AXIS** auf **1 · Struktur prüfen · torque.a2l** klicken. Die Vorschau zeigt elf Parameter. **Neue xCU-Variante hinzufügen** wählen. Die Vorschläge `DirectMap` und `ECU` bei Bedarf anpassen, einen Kommentar eintragen und **Import übernehmen**. In der neuen Variante fehlen noch die Werte.
2. Erneut **Import** öffnen. Bei der leeren Beispielvariante ist **2 · Werte prüfen · torque.hex** sichtbar. Die elf Werte nach Prüfung mit einem Kommentar übernehmen. Der zweite Schritt wird nur für die leere Beispielstruktur angeboten. Mit einer eigenen A2L die dazugehörige Wertedatei selbst auswählen.
3. Im Kennfeld die Zelle **300** auswählen. `Torque[4]` enthält 300 Nm bei 1.500 rpm und 30 °C. Unter **Achsen und Layout** stehen die aufgelösten Betriebspunkte.
4. `Torque.X[1]` suchen. Den Rohwert von 150 auf 165 ändern, begründen und speichern. `Torque[4]` erneut ansehen. Die Zelle enthält weiter 300 Nm. Die Drehzahl der mittleren Spalte beträgt jetzt 1.650 rpm. Beim Wechsel zur Temperaturachse behält das Kennfeld die Einheit Nm.
5. Über **Export → CDFX · Profil 1** die Werte einschließlich eingebetteter Achsen sichern. Das unveränderte Dokument lässt sich in dieselbe xCU mit identischer A2L zurücklesen. Beim erneuten Import eines identischen Stands ist keine Buchung nötig.

Die [Kennfeldbeschreibung](../examples/a2l-std/torque.a2l) und die reinen Parameterabbilder [Intel HEX](../examples/a2l-std/torque.hex) und [S-Record](../examples/a2l-std/torque.s19) lassen sich auch als Einzeldateien importieren. Die beiden `original`-Dateien enthalten zusätzliche Bytes und sind ausschließlich für die Patch-Probe vorgesehen.

## Festgelegter Speicherplan

Die Adressspannen schließen beide Endpunkte ein. Die Bytefolge im Beispiel ist `MSB_FIRST`. Feldpositionen im `RECORD_LAYOUT` geben die Reihenfolge der Felder an. Der Adressabstand ergibt sich aus der Anzahl und der Breite ihrer Elemente.

| Position | Adressen | Typ und Schlüssel | Erwartete Rohwerte |
| --- | --- | --- | --- |
| 1 · `AXIS_PTS_X` | `0xFFF8–0xFFFD` | `UWORD` · `Torque.X[0]` bis `Torque.X[2]` | 100, 150, 200 mit Faktor 10 rpm |
| 2 · `AXIS_PTS_Y` | `0xFFFE–0xFFFF` | `SBYTE` · `Torque.Y[0]` und `Torque.Y[1]` | −20, 30 in °C |
| 3 · `FNC_VALUES` | `0x10000–0x1000B` | `UWORD` · `Torque[0]` bis `Torque[5]` | 10, 20, 30, 40, 300, 60 in Nm |

**Patch-Probe.** Nach Schritt 4 zusätzlich `Torque[4]` auf 520 setzen, die Revision prüfen und freigeben. In einer Testkopie über **Export → HEX / S-Record · Bestehende Datei patchen** das [synthetische HEX-Original](../examples/a2l-std/original.hex) oder [S19-Original](../examples/a2l-std/original.s19) öffnen. Nur für diese synthetischen, unsignierten Dateien die Voraussetzung bestätigen.

- Nur `Torque[4]` auswählen. `PATCH_AXIS` stoppt die Kopie, weil die mittlere Drehzahl des Originals von der freigegebenen Drehzahl abweicht.
- `Torque.X[1], Torque[4]` auswählen. Die Kopie ändert drei Datenbytes. An `0xFFFB` wird `96` zu `A5`, ab `0x10008` wird `01 2C` zu `02 08`. Alle übrigen 19 Datenbytes bleiben erhalten, einschließlich `AB` vor und `CD` hinter dem Datensatz. Die betroffenen Zeilenprüfsummen werden angepasst. Header und Startadresse bleiben erhalten.

Die Gegenprüfung gilt für die im Datensatz eingebetteten Achsen. Sie bestätigt weder die Herkunft der übrigen Firmware noch externe Achsenspeicher. [Voraussetzungen und Grenzen von Patch-Kopien](EXCHANGE_PROFILE.md) bleiben verbindlich.

## Zulässiges Profil und Stoppbedingungen

Die [ASAM-Übersicht](https://www.asam.net/standards/detail/mcd-2-mc/wiki/) und die [Übersicht der Layoutfelder](https://www.asam.net/fileadmin/Standards/MCD-2_MC/ASAM_AE_MCD-2_MC_BS_V1-7-0_JP.pdf) dienen zur fachlichen Einordnung. Die folgenden Grenzen sind Entscheidungen für das lokale Profil.

| Bereich | Verarbeitung |
| --- | --- |
| Struktur | `CURVE` und `MAP` mit mindestens einer `STD_AXIS`. Je eingebetteter Achse genau ein direktes `AXIS_PTS_X` bzw. `AXIS_PTS_Y` und genau eine feste Anzahl über `FIX_NO_AXIS_PTS_X` bzw. `FIX_NO_AXIS_PTS_Y`. Die Anzahl muss mit `AXIS_DESCR` und einer vorhandenen `MATRIX_DIM` übereinstimmen. Eine zweite Achse darf auch `COM_AXIS` oder `FIX_AXIS` sein. |
| Speicher | Genau ein `FNC_VALUES`. Eindeutige, lückenlose Positionen ab 1 mit `DIRECT`. Die Byteordnung des Objekts gilt auch für seine eingebetteten Achsen. Das Profil akzeptiert passend ausgerichtete Felder ohne implizite Füllbytes. Die Standardgrenze ist die Typbreite. Eine explizite Ausrichtung im Layout hat Vorrang vor `MOD_COMMON`. Falls Speichersegmente deklariert sind, muss genau eines den gesamten Datensatz enthalten und kein zweites ihn schneiden. |
| Stützstellen | Numerische Umrechnung, endliche Werte, innerhalb der Grenzen und in logischer Reihenfolge streng steigend. `INDEX_DECR` kehrt die physische Speicherreihenfolge gegenüber der logischen Indexfolge um. `ROW_DIR` und `COLUMN_DIR` ordnen die Kennfeldzellen unabhängig davon. Die Schlüssel folgen dem Speicher. Bei einem Element entfällt die Indexklammer. |
| Zuordnung | `Name.X` und `Name.Y` sind lokale Schlüsselpräfixe. Kollisionen stoppen den Import. Achsenpunkte übernehmen Funktionsgruppe und Schutzmerkmal des Besitzers. Beim [Mehrdateien-Import](A2L_INCLUDES.md) zeigt der Quellort auf den jeweiligen `AXIS_DESCR`-Block. Alle Punkte zählen zur Obergrenze von 100.000 Werten. |
| Werte und Export | Ein berührter Datensatz benötigt beim Bildimport alle eingebetteten Achsenpunkte. Unberührte Datensätze dürfen fehlen. Änderungen im Editor mit ungültiger Reihenfolge bleiben als Befund sichtbar und sperren Freigabe und Werteexport. SEC-CDFX/1 enthält die Achsenwerte direkt am Objekt, die Rohwerte und Adressen stehen in `sec-data`. |
| Stopp | `STD_LAYOUT` bei unbekannter Länge, unklarer Position oder nicht unterstützter Ablage. `ADDRESS` bei Überlappung, unvollständigem Einzelwert oder Adressüberlauf. `STD_AXIS` bei fehlenden oder ungültigen Stützstellen im Bild. `PATCH_AXIS` bei fehlender Übereinstimmung der eingebetteten Achsen nach dem Patch. |
| Erweiterung | [A2L.04](A2L_DYNAMIC_LAYOUT.md) ergänzt Zähler im Speicher (`NO_AXIS_PTS_*`), begrenzte Zeiger, Reserven und Füllbytes durch gemeinsamen Import von A2L und Bild. |
| Offen | Differenzablage, zusätzliche Attribute an eingebetteten Achsen und herstellerspezifische Erweiterungen. Für höhere Dimensionen bleibt das bisherige Profil bestehen. |

## Nachweis und Grenzen

`npm run check:exchange` prüft mit Python und GNU Binutils den gespeicherten Testvektor und das neu erzeugte Abbild gegen die vorab festgelegten Bytes. Der XML-Leser prüft die beiden Achsen und die Matrix separat von den Implementierungswerten. Die synthetische Probe enthält keinen Gegenimport in INCA oder CANape und keinen zweiten A2L-Parser. [E7.1](PRODUCT_ROADMAP.md) bleibt offen.

[Layout](../src/direct-layout.ts) · [Modultests](../tests/a2l-std-axis.test.ts) · [Browserfälle](../e2e/a2l-std-axis.spec.ts) · [Gegenprüfung](../scripts/check-exchange.mjs)

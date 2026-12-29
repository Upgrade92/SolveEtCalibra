# A2L.01 · A2L aus mehreren lokalen Dateien

[Werkstatt](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [English quick start](../README.en.md#load-a-multi-file-a2l) · [Austauschprofil 1](EXCHANGE_PROFILE.md) · [Prüfergebnisse](VALIDATION.md)

Ein Prüfstand kann seine Parameter, Umrechnungen und Achsen in getrennten Dateien liefern. Die Werkstatt löst `/include` innerhalb der gewählten Dateien auf. Du kannst einen Wert bis zur Deklaration in der Originaldatei zurückverfolgen. Der Import wird erst nach Prüfung, Zielwahl und Bestätigung gespeichert.

## In der Werkstatt ausprobieren

1. In einer Projektkopie als **Kalibrierpilot** die **Kalibrierdaten** öffnen. Unter **Import → Mehrere A2L-Dateien · /include** auf **Beispiel mit vier Dateien prüfen** klicken. Die vier synthetischen Dateien sind bereits in der App enthalten.
2. **workshop.a2l**, Modul **ECU**, elf Parameter und **Quellen und Prüfsummen (4)** kontrollieren. Die Liste zeigt die Dateigrößen, die Originalprüfsummen, den Hash der aufgelösten A2L und die Reihenfolge der Verweise. Bei einer Abweichung den Dialog schließen.
3. **Neue xCU-Variante hinzufügen** wählen. Eine freie Variante wie `Pruefstand` und einen Kommentar eintragen. Mit **Import übernehmen** bestätigen. Die A2L legt die Struktur fest. Die Rohwerte fehlen noch.
4. Über **Import → E4 · Beispieldateien** [values.hex](../examples/e4/values.hex) speichern und als Einzeldatei in diese Variante importieren. Nach `Torque[4]` suchen. Erwartet sind **300 Nm** bei **1.500 rpm** und **30 °C**. Die Deklaration beginnt in `parameters.inc` in Zeile 1. Die gemeinsame Drehzahlachse `Speed` beginnt in Zeile 5.
5. Über **Export → ASAM A2L** die aufgelöste Einzeldatei speichern. Unter **Quellen und Prüfsummen** ein Original einzeln herunterladen. Beim Speichern verwendet der Browser den Dateinamen ohne Verzeichnisse. Gleichnamige Originale anhand von Pfad und Prüfsumme getrennt ablegen.
6. Über **Prüfen & Freigeben → Audit-Log** den Eintrag **Schema angelegt** oder **Schema gewechselt** aufklappen. Die Herkunft der damaligen Revision bleibt nach weiteren Änderungen nachvollziehbar.

## Eigener Dateisatz

Dateien aus einem gemeinsamen Verzeichnis zusammen markieren. Bei Unterordnern **Zur Ordnerauswahl wechseln** und den gemeinsamen Ordner im Dateifeld auswählen. Die Ordnerauswahl erscheint nur in Browsern, die relative Verzeichnispfade bereitstellen. Einen eigenen Ordner nur für die benötigten Dateien verwenden. Bei mehreren `.a2l`-Dateien die Hauptdatei angeben. Bei mehreren Modulen folgt eine getrennte Wahl des Adressraums.

**Vertraulichkeit.** Ausschließlich freigegebene Quellen verwenden. Nur das gewählte Modul liefert aktive Parameter. Projekt- und Audit-JSON sowie SQLite enthalten alle verwendeten Originaldateien, auch Kommentare und andere Module. Eine Projektkopie übernimmt diesen Verlauf. Der Import überträgt keine Quelldatei an einen Server. Der lokale SHA-256-Vergleich setzt für einen Herkunftsnachweis eine unabhängige Referenz voraus.

### Referenzfall und Gegenproben

| Aufruf in der Hauptdatei oder im Fragment | Aufgelöste Quelle | Funktion |
| --- | --- | --- |
| [workshop.a2l](../examples/a2l/workshop.a2l), Zeile 3 | [module.inc](../examples/a2l/module.inc) | Modul `ECU` und Byteordnung |
| `module.inc`, Zeile 3 | [scales.inc](../examples/a2l/scales.inc) | Speicherlayouts, Umrechnungen und verbale Tabellen |
| `module.inc`, Zeile 4 | [parameters.inc](../examples/a2l/parameters.inc) | Sechs Kennfeldzellen, drei Achsenwerte und zwei Skalare |

- `scales.inc` weglassen. `A2L_MISSING` nennt die aufrufende Datei, Zeile 3, Spalte 1 und den fehlenden Pfad. Eine frühere Vorschau ist danach ungültig.
- In einer Testkopie den Inhalt von `module.inc` durch `/include "workshop.a2l"` ersetzen. `A2L_CYCLE` sperrt den Import.
- `scales.inc` zweimal oder zusätzlich als `Scales.inc` anbieten. `A2L_DUPLICATE` verhindert eine zufällige Zuordnung. Eine unreferenzierte weitere Quelle stoppt mit `A2L_UNUSED`.
- Die elf Werte mit der [E4-Einzeldatei](../examples/e4/bench.a2l) vergleichen. Alle 20 Kalibrierbytes müssen an denselben Adressen liegen. Beim Patch von `Torque[0]` und `Torque[1]` ändern sich vier Datenbytes. Die beiden Nachbarbytes und die Formatmetadaten bleiben erhalten.

## Grenzen von A2L.01

Die [Syntaxübersicht von ASAM](https://www.asam.net/standards/detail/mcd-2-mc/wiki/) beschreibt `/include` für A2L-Fragmente. Die nachfolgenden Einschränkungen gehören zum lokalen Profil.

| Bereich | Verarbeitung und Stoppbedingung |
| --- | --- |
| Sprache | `/include "teile/Kennfeld A.inc"` oder `/include teile/map.inc` als eigener Ausdruck mit Leerraum. Zitate und Kommentare bleiben unangetastet. `#include` ist ohne belegten Lieferantendialekt gesperrt. |
| Struktur | Die Hauptdatei enthält ein `PROJECT`. Im Projekt sind ganze `MODULE`- und `HEADER`-Blöcke zulässig. Im Modul akzeptiert der [Parser](../src/formats.ts) vollständige Primärblöcke aus seiner Liste. Dateien dürfen weitere Fragmente desselben Kontexts einbinden. Aufgeteilte Blöcke und Einschlüsse innerhalb einer Parameterdefinition sind gesperrt. Die bisherigen fachlichen Grenzen für Layouts, Achsen und Umrechnungen gelten weiter. |
| Pfade | Exakter relativer Pfad ab der einbindenden Datei mit `/`. `.` und `..` nur innerhalb des gewählten Pakets. Keine absoluten Pfade, Laufwerke, URLs, Rückwärtsschrägstriche oder Suche allein nach Dateiname. Je Pfad höchstens 160 Zeichen. Pfadteile beginnen mit einem ASCII-Buchstaben, einer Ziffer, `_`, `+` oder `-`. Danach sind auch innere Punkte und Leerzeichen erlaubt. Zulässige Endungen sind `.a2l`, `.a2li`, `.inc` und `.aml`. Die Endung allein bedeutet keine Auswertung einer herstellerspezifischen Sprache. |
| Budget | 2 bis 32 Dateien, zusammen höchstens 8.000.000 Bytes. Jede Verwendung zählt zusätzlich gegen ein eigenes Lesebudget von 8.000.000 Bytes. Maximal 16 aktive Ebenen inklusive Hauptdatei, 64 Verweise und 8.000.000 Zeichen nach Auflösung. Der bestehende Grenzwert von 100.000 aufgelösten Werten gilt weiter. |
| Original und Ausgabe | Striktes UTF-8. Die Prüfsumme und der Originaldownload erhalten BOM und Zeilenenden. Für die Auflösung entfällt ein führendes BOM pro Datei. Vor und nach einem eingesetzten Fragment trennt je ein LF die Texte. Die einbasierte Zeile und Spalte verweisen auf `/begin`, Spalten zählen UTF-16-Codeeinheiten ohne BOM. |
| Bindung | Ein Dateisatz speichert die Originale in der Reihenfolge des ersten Besuchs. Jede Einbindung wird separat rekonstruiert. Die CDFX-Bindung verwendet die SHA-256 der aufgelösten A2L des ausgewählten Moduls. Gleiche Adressen allein reichen für den Rückimport nicht aus. Ältere Builds können Projekte mit dem neuen Quelltyp nicht öffnen. |

## Nachweis

`npm run check:exchange` kontrolliert beide synthetischen Fassungen mit festgelegten Sollwerten, Python und GNU Binutils. Der zusätzliche Leser prüft CDFX und die Bildformate. Die A2L-Auswertung selbst erfolgt in der Werkstatt. Die Abnahme mit freigegebenen Kundendaten und Rücklesen in einer benannten Version von INCA oder CANape bleibt offen.

[Auflösung und Gegenbeispiele](../tests/a2l-includes.test.ts) · [Projekt, Replay und Wiederherstellung](../tests/a2l-project.test.ts) · [Browserabläufe](../e2e/a2l-includes.spec.ts)

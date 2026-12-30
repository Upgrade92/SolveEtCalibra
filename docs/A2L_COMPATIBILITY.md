# A2L.06 · Kompatibilitätsbericht

**Was kann die Werkstatt mit diesem Modul anfangen?** Der Bericht unterscheidet schreibbare, nur lesbare und abgewiesene Kalibrierobjekte. Er zeigt für jedes Objekt die betroffenen Speicherzellen. Ein vollständig abgeglichener Sollbestand kann ausdrücklich auch gesperrte Werte enthalten.

## In der Werkstatt ausprobieren

1. [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) öffnen. Unter **Import → A2L-Kompatibilität prüfen** das Beispiel **Drei Einstufungen** wählen.
2. In `mixed.a2l` sind drei Objekte deklariert. `Trim` enthält drei schreibbare Zellen, `Flow` zwei nur lesbare Zellen und `Offset` einen abgewiesenen Wert. Damit sind ein Drittel der Objekte und die Hälfte der Zellen technisch schreibbar. Das Modul insgesamt bleibt für die Übernahme gesperrt.
3. Nach `Flow[1]` suchen und **Zellen anzeigen** öffnen. Der Eintrag steht in Zeile 9 und belegt `0x00000104`. Die Rückformel fehlt. Bei `Offset` in Zeile 10 führt die Inverse jeden Rohcode auf den nächsthöheren Code zurück.
4. Über **Bericht als JSON speichern** den vollständigen Bericht sichern. Sprache, Suchtext und aktuelle Seite beeinflussen den Inhalt nicht. **Zurück zum Import** verwirft die Diagnose. Für einen Import müssen die Eingaben erneut vorgelegt werden.

## Drei getrennte Prüffälle

| Auswahl | Eingabe | Sollbestand | Objekte | Zellen | Entscheidend |
| --- | --- | --- | ---: | ---: | --- |
| Drei Einstufungen | [mixed.a2l](../examples/a2l-compatibility/mixed.a2l) | [mixed.reference.json](../examples/a2l-compatibility/mixed.reference.json) | 3 | 6 | Fehlende und falsche Rückformel unterscheiden |
| Kennfeld | [torque.a2l](../examples/a2l-std/torque.a2l) | [torque.reference.json](../examples/a2l-compatibility/torque.reference.json) | 1 | 11 | Sechs Funktionswerte ab `0x10000` und fünf davor gespeicherte Stützstellen |
| Indirekte Kennlinie | [indirect.a2l](../examples/a2l-dynamic/indirect.a2l) und [indirect.s19](../examples/a2l-dynamic/indirect.s19) | [indirect.reference.json](../examples/a2l-compatibility/indirect.reference.json) | 1 | 6 | Drei aktive Punkte ab `0x2040` und drei Funktionswerte ab `0x2080` bei einer Kapazität von vier |

Die drei Fälle sind synthetisch. Der [zweite Leser in Python](../scripts/check-compatibility.py) prüft die Sollbestände unabhängig vom TypeScript-Parser. Er liest Anzahl und Zeiger aus der S-Record-Datei und berechnet die Kennfeldadressen aus dem vereinbarten Speicherplan. `python3 scripts/check-compatibility.py` prüft die mitgelieferten Referenzen. `npm test` vergleicht zusätzlich die tatsächlich erstellten Berichte mit diesen Erwartungen.

## Eigene Daten lokal prüfen

Unter **Eigene Dateien prüfen** eine A2L und alle erforderlichen [Includes](A2L_INCLUDES.md) gemeinsam auswählen. Für Dateien in Unterordnern den gemeinsamen Ordner verwenden. Bei mehreren Hauptdateien oder Modulen die gewünschte Auswahl treffen. [Dynamische Layouts](A2L_DYNAMIC_LAYOUT.md) benötigen das vollständige Parameterabbild. Ein zusätzliches HEX- oder S-Record-Abbild muss alle deklarierten Werte enthalten. Die Grenzen für die Auflösung und die Adressprüfung bleiben in Kraft.

Ein **unabhängig erstellter Sollbestand** kann als eine zusätzliche Datei mit Endung `.reference.json` mitgegeben werden. Für die Zählung gilt das ausgewählte Modul. Bis zu 32 Quelldateien einschließlich eines optionalen Abbilds und zusätzlich ein Sollbestand bis 16.000.000 Byte sind zulässig. Der Sollbestand enthält weder die erwarteten Prozentwerte noch eine Erlaubnis zur Übernahme.

| Feld im Profil `A2L.06/1` | Inhalt |
| --- | --- |
| `profile`, `module` | Exakte Profilversion und technische Modulkennung |
| `sources[]` | Relativer Pfad `path` und `sha256` der Originalbytes für Hauptdatei, jede eingebundene Quelle und gegebenenfalls das Abbild. Ohne die Referenzdatei selbst. |
| `objects[]` | `name`, `kind`, `path`, `line`, `status` und nicht leere Liste `cells`. Die Zeilenzählung beginnt bei 1. |
| `objects[].cells[]` | `key` in Speicherreihenfolge, numerische Startadresse `addr` in Byte, `line` der Deklaration oder Achsenbeschreibung und `status` |
| `status` | `writable`, `readOnly` oder `rejected`. Das Objekt erhält die strengste Einstufung seiner Zellen. |

Zum Erstellen der Referenz den freigegebenen Bestand vor der Prüfung separat aus den Originalen und dem vereinbarten Speicherplan erfassen. Der Bericht kann die fachliche Unabhängigkeit dieses Arbeitsschritts nicht erkennen. Der vollständige Sollbestand wird über die Quellprüfsummen, Objektbezeichnungen und Zellschlüssel abgeglichen. Die Reihenfolge der Listen ist unerheblich. Ein doppelter, fehlender, zusätzlicher oder abweichender Eintrag verhindert den Abgleich, selbst bei gleicher Gesamtzahl.

## Zählung und Grenzen

- Ein `CHARACTERISTIC` oder ein eigenständiges `AXIS_PTS` ist ein Objekt. Eine geteilte Achse zählt nur einmal. Punkte einer `STD_AXIS` gehören zum Besitzer und behalten ihre eigene Quellzeile. Virtuelle `FIX_AXIS`-Werte, Zeiger, Zähler, Reserven und Füllbytes sind keine zusätzlichen Speicherzellen. Zwei disjunkte Masken an einer Adresse bleiben zwei Zellen. Messkanäle und reine Metadaten liegen außerhalb dieses Profils.
- `SUPPORTED` bezeichnet die technische Unterstützung durch das lokale Datenprofil. Rollen, individuelle Berechtigungen, Betriebsgrenzen und die Freigabe einer konkreten Änderung werden weiterhin im regulären Ablauf geprüft.
- `FORMULA_MISSING` oder `FORMULA_WIDTH` bedeuten nur lesbar. Ein Fehler der Rückprobe (`FORMULA_INVERSE`) oder ein ungültiger Rechenschritt (`FORMULA_DOMAIN`) weist den betroffenen Wert bei weiterhin eindeutig auflösbarem Layout ab. Der reguläre Import bleibt streng.
- Bei **Abdeckung offen** fehlen Prozentangaben im Dialog und im Export. Ein fehlender, ungültiger oder abweichender Sollbestand lässt die ermittelten Stückzahlen sichtbar. Bei einem Parserabbruch (`stopped: true`) bleiben höchstens bereits erkannte Deklarationen als `MODULE_STOP` erhalten. Die leere Zellliste belegt in diesem Fall keine Gesamtzahl von null. Es gibt keine Hochrechnung aus einem Fragment.
- Nur bei vollständigem Abgleich (`coverage: "matched"`) enthält `percentages` den schreibbaren Anteil je Bezugsgröße. Auf eine Nachkommastelle abgerundet kann eine unvollständige Quote nie 100 % erreichen. Die Ermittlung erfolgt vor Suche und Seitenauswahl.

Der Bericht enthält technische Namen, relative Pfade, Positionen, Adressen, Prüfsummen und Befunde. Vor einer Weitergabe die Datenfreigabe prüfen. Die Diagnose erstellt weder eine Projektrevision noch eine bestätigbare Importvorschau. Die lokale Prüfung ersetzt keinen Gegenimport in einer festgelegten Werkzeugversion.

[Tests](../tests/a2l-compatibility.test.ts) · [Browserabläufe](../e2e/a2l-compatibility.spec.ts) · [Prüfbericht](VALIDATION.md) · [Praxisabnahme](OEM_PILOT.md)

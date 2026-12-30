# A2L.05 · Vom Sollwert zum Rohwert

Die Werkstatt zeigt bei `PumpFlow` einen Rohwert von 120 und einen Durchfluss von 144 l/h. Für das Ziel 225 l/h schlägt sie 150 vor. Erst nach der Übernahme dieses Vorschlags und einem Kommentar ändert sich die Variante. Der Sollwert 144,001 l/h liegt zwischen zwei darstellbaren Werten und bleibt gesperrt.

## In der Werkstatt ausprobieren

1. In einer Projektkopie die [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) als **Kalibrierpilot** öffnen. **Import → Formelumrechnung · FORMULA** wählen.
2. **Ohne Rückformel · monitor.a2l** zeigt beide umgerechneten Werte. Bei `PumpFlow` fehlt `FORMULA_INV`. Die Vorschau nennt den Grund. Die gesamte Übernahme ist gesperrt, auch für `Coolant`. Die Vorschau schließen.
3. **Mit Rückformel · pump.a2l** wählen. Die Vorschau zeigt beide Ausdrücke, Rohwert, physikalischen Wert, Einheit und Prüfstatus. `PumpBench` als neue Variante mit Kommentar übernehmen.
4. Bei `PumpFlow` im Feld **Physikalischer Sollwert · l/h** zuerst `144,001`, anschließend `225` eingeben. **Rohwert übernehmen · 150** wählen. Den Rohwert und die Vorschau vergleichen, einen Kommentar eintragen und **Änderung speichern** wählen.
5. Als Intel HEX oder S-Record exportieren. Bei `0x3000` steht nun `96` statt `78`, jeweils hexadezimal. Das Temperaturwort `01 40` bleibt erhalten. In CDFX stehen 225 l/h und 40 °C.

Die [Beispieldateien](../examples/a2l-formula) enthalten synthetische Daten. Für eigene Proben die A2L, erforderliche Includes und genau ein vollständiges HEX- oder S19-Parameterabbild gemeinsam auswählen. Bei statischer Belegung ist die A2L auch einzeln lesbar. Die Vorschau zeigt höchstens acht Formelwerte, gesperrte zuerst. Alle Werte gehen in die Entscheidung ein.

## Prüfvektoren

| Parameter und Adresse | Speicherung | Vorwärts | Rückrechnung | Physikalische Grenzen |
| --- | --- | --- | --- | --- |
| `PumpFlow` bei `0x3000` | `UBYTE` | `X1 * X1 / 100` | `sqrt(X1 * 100)` | 0 bis 650,25 l/h |
| `Coolant` bei `0x3001` | `UWORD`, `MSB_FIRST` | `X1 * 0.25 - 40` | `(X1 + 40) * 4` | −40 bis 150 °C |

Bei der Temperatur liefert Code 0 den Wert −40 °C, Code 160 den Nullpunkt und Code 760 die obere Grenze. Der nächste Code 761 ergibt rechnerisch 150,25 °C. Trotz eindeutiger Rückrechnung verweigert die Werkstatt diesen Wert. Die Vollprüfung der Abbildung und die zulässigen Betriebsgrenzen sind getrennte Prüfungen.

## Unterstützter Ausschnitt

```a2l
/begin COMPU_METHOD Flow "" FORM "%7.2" "l/h"
  /begin FORMULA "X1 * X1 / 100"
    FORMULA_INV "sqrt(X1 * 100)"
  /end FORMULA
/end COMPU_METHOD
```

- Ein `FORM`-Block enthält genau eine `FORMULA` mit einem zitierten Ausdruck und optional genau einem zitierten `FORMULA_INV` im selben Block. Das jeweilige Argument heißt `X` oder `X1`. Die Schreibweise unterscheidet Groß- und Kleinbuchstaben.
- Erlaubt sind endliche Dezimalzahlen mit Punkt und optionalem Exponenten, Klammern, Vorzeichen sowie `+`, `-`, `*` und `/`. Punktrechnung hat Vorrang. Gleichrangige Operatoren werden von links nach rechts ausgewertet. Das Eingabefeld akzeptiert zusätzlich ein Dezimalkomma.
- Verfügbar sind `abs`, `sqrt`, `exp`, `log` (natürlich), `log10`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan` im Bogenmaß und `pow(a,b)` mit mindestens einem variablenfreien Argument. Potenzen mit Basis null brauchen einen positiven Exponenten. `^`, weitere Variablen, Systemkonstanten, Vergleiche, Verzweigungen und Aufrufe außerhalb der Liste sind ausgeschlossen.
- Die Formeln gelten für gespeicherte Werte, gemeinsame und eingebettete Achsenpunkte. Bei `BIT_MASK` ist das extrahierte Feld der Rohwert. Formeln für virtuelle `FIX_AXIS` sind ausgeschlossen. Die Prüfungen von Achsenfolge, Masken, Speicherlayout, Rollen und Freigabe bleiben wirksam.

## Entscheidung vor dem Schreiben

| Befund | Wirkung |
| --- | --- |
| `UBYTE`, `SBYTE`, `UWORD` oder `SWORD` mit expliziter Inverser | Die Werkstatt prüft pro Methode und Typ jeden Code des gesamten Speichertyps, einschließlich negativer Codes und solcher außerhalb der Betriebsgrenzen. Vorwärtswerte müssen streng monoton und numerisch unterscheidbar sein. Jeder Wert muss auf seinen ursprünglichen Code zurückführen. |
| Rückformel fehlt oder Typ hat mehr als 16 Bit | Reine Lesevorschau, sofern die gelesenen Werte berechenbar sind. Der Worker stellt keine bestätigbare Änderung bereit. `FORMULA_READ_ONLY` sperrt auch direkte Projektbefehle und die Ausgabe von Werten. |
| Ungültige Struktur, unbekannter Name oder überschrittener Aufwand | Abbruch vor der Übernahme. `FORMULA_SYNTAX`, `SCHEMA` oder `FORMULA_LIMIT`. |
| Division durch null, ungültiges Argument, nicht endliches Zwischenergebnis oder Grenzverletzung | `FORMULA_DOMAIN` stoppt die betreffende Berechnung. |
| Kollision, Richtungswechsel, falsche Inverse oder nicht darstellbarer Sollwert | `FORMULA_INVERSE` stoppt die Rückrechnung. Die Werkstatt sucht keinen benachbarten Code. |

Der [Interpreter](../src/formula.ts) verwendet eine feste Operationsliste. Grenzen pro Ausdruck sind 256 Zeichen, 96 Tokens, 16 Verschachtelungsebenen und 64 Operationen einschließlich Konstanten und Argumenten. Das ausgewählte Modul erlaubt höchstens 256 Formelmethoden und 16 Millionen Operationsschritte für die Vollprüfungen. Mehrere Zellen derselben Methode und desselben Typs teilen eine Prüfung.

Zahlen werden mit binärer Gleitkommaarithmetik ausgewertet. Bei Dezimaleingaben müssen die signifikanten Stellen mit der kürzesten wieder einlesbaren Darstellung übereinstimmen. Die [numerischen Grenzen](FORMAL_SPECIFICATION.md) erlauben kleine Rechenfehler bei der Umkehrung. Jeder neue Sollwert muss zusätzlich die Vorwärtsprobe, Typ-, Masken- und Bereichsprüfung bestehen. Gespeichert wird der Rohwert. Die ursprüngliche A2L bleibt erhalten. Geänderte Formeltexte erscheinen beim Vergleich als Schemaänderung.

## Nachweis und offene Abnahme

`npm run check:exchange` berechnet 256 Durchflusswerte und 761 Temperaturwerte unabhängig mit Python `Decimal` und prüft beide Richtungen. Der zweite Leser prüft die CDFX-Werte und Einheiten. GNU `objcopy` konvertiert beide Bildformate für den Vergleich der Adressen. Beim Patch wird nur das ausgewählte Byte geändert, auch wenn das Ziel eine andere Temperatur enthält.

[Modultests](../tests/a2l-formula.test.ts) · [Browserabläufe](../e2e/a2l-formula.spec.ts) · [Prüfbericht](VALIDATION.md) · [Austauschprofil](EXCHANGE_PROFILE.md)

Die lokale Vollprüfung gilt für die diskreten Codes des beschriebenen Profils. Sie belegt weder die fachliche Richtigkeit der gewählten Formel noch die Übereinstimmung mit einem fremden Werkzeug. Für [E7.1](OEM_PILOT.md) fehlen freigegebene Originale und tatsächlich zurückgelesene Werte einer benannten Zielversion. Vollständige Firmware-Abbilder bleiben ein eigener Arbeitsschritt.

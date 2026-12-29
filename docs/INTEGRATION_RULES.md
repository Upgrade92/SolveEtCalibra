# P4.20 · Integrationsregeln

[Versuch starten](../README.md) · [Sollmodell](../examples/e3/orion-model.json) · [Sperrfall](../examples/e3/workshop-blocked.json) · [Positivfall](../examples/e3/workshop-pass.json)

Die verlinkten Istbelege gehören zum aktuellen Orion GT. Die [ältere zulässige Kombination](../examples/e3/orion-pass.json) und der [ältere Sperrfall](../examples/e3/orion-blocked.json) bleiben für unveränderte Altprojekte und die veröffentlichten Vertragsbeispiele erhalten. Im Fahrzeugwerkzeug stehen die Dateien im Abschnitt **Synthetische Beispieldateien für Orion GT**. Die Auswahl der Beispielgeneration richtet sich nach dem Stand von **Basis**. Keine Datei wird beim Laden auf einen geänderten Hash umgeschrieben. Ein fremder Stand führt zur Sperre `@REVISION`.

## Was die Entscheidung aussagt

Die lokale Prüfung vergleicht deklarierte Istbelege mit genau einem gebundenen Sollmodell. Die Prüfstelle aktiviert es mit Kommentar im Journal. Danach darf der Kalibrierpilot nur eine passende Zusammenstellung bündeln. Die bisherigen Freigabe-, Rollen- und Referenzprüfungen gelten zusätzlich. Es gibt keinen Schalter zum Überspringen der Regeln.

Ein Projekt bildet eine Modellreihe ab. Für einen anderen Typ oder Markt ein getrenntes Projekt vor der ersten Aktivierung anlegen. Ein aktives Modell lässt sich nur durch eine höhere Version mit derselben ID, Familie, Typ- und Marktkennung ersetzen. Die Aktivierung gilt sofort. Auch eine vorzeitig aktivierte zukünftige Version sperrt bis zum Beginn ihrer Gültigkeit. Ein Modellwechsel bewertet historische Fahrzeuge nicht neu.

## Datenvertrag

Das [Schema und die Prüfregeln](../src/integrationRules.ts) gelten identisch für die deutsche und englische Oberfläche. Dateien als UTF-8-JSON mit höchstens 1 MiB pro UI-Import laden. Die Formate sind strikt. Unbekannte Felder und ungültige Datentypen führen zum Abbruch. Kennungen unterscheiden Groß- und Kleinschreibung.

| Eingabe | Verbindliche Bedeutung |
| --- | --- |
| `model` und `sha256` | Das Paket enthält das Modell und den SHA-256-Wert seiner kanonischen UTF-8-JSON-Darstellung. Der Hash schließt die Verpackung aus. Objektschlüssel sind sortiert, die Reihenfolge von Listen bleibt erhalten. |
| `id`, `version` | Stabile Kennung der Modellreihe und positive ganzzahlige Version. Eine geänderte Datei mit derselben Version kann eine Aktivierung nicht überschreiben. |
| `family`, `vehicleType`, `market` | Alle drei Zielkennungen müssen mit dem Istbeleg übereinstimmen. |
| `validFrom`, `validUntil` | ISO-Datum, beide Tage eingeschlossen. Die Vorschau verwendet den aktuellen UTC-Tag, die Buchung und ihr Replay den UTC-Tag des Ereignisses. |
| `slots` | 2 bis 64 verschiedene xCUs, je 1 bis 16 zulässige Kombinationen. `required` verlangt die xCU. Für optionale xCUs gelten bei Auswahl dieselben Einzelprüfungen. |
| `choices` | Innerhalb einer xCU identifiziert `software` eindeutig eine Kombination aus `hardware`, `sha256` des Softwareartefakts und `rxswin`. Auch der Artefakthash muss innerhalb der xCU eindeutig sein. |
| `rules` | Höchstens 128 Regeln mit eindeutiger ID. `when` und `target` bezeichnen verschiedene xCUs und dort registrierte Softwarestände. `requires` verlangt den Zielstand bei erfüllter Bedingung. `excludes` verbietet ihn dann. |
| `modelSha256` und `units` | Der Istbeleg benennt das Modell und genau eine Zeile pro ausgewählter xCU. Jede Zeile enthält `xcu`, den vollständigen Revisionshash `revision` und alle vier Merkmale der Kombination. Nicht ausgewählte xCUs müssen fehlen. |

Modellkennungen und Merkmale beginnen mit einem ASCII-Buchstaben oder einer Ziffer, gefolgt von höchstens 95 Buchstaben, Ziffern, Punkten, Unterstrichen oder Bindestrichen. Für xCU-Namen gelten die Projektregeln. Hashes sind 64 kleine Hexadezimalzeichen. Die Istvorlage enthält absichtlich leere Messfelder. Jede Zeile muss vor dem Laden vollständig ausgefüllt werden.

## Sperrentscheidungen

- Bei Aktivierung muss jede eingetragene Softwarealternative in mindestens einer zulässigen Kombination mit mindestens zwei xCUs vorkommen können. Die Suche wertet auch indirekte Abhängigkeiten aus. Nach 250.000 Suchschritten wird die Prüfung mit `INTEGRATION_COMPLEXITY` abgebrochen. Es gibt keine Freigabe auf Verdacht.
- Die Vorprüfung prüft jede Regel. Eine erfüllte Voraussetzung hebt keinen Ausschluss auf. Eine nicht ausgelöste Regel verursacht keinen Verstoß. `OK` bedeutet, dass die jeweilige Bedingung keinen Einwand ergibt. Interne Einzelprüfungen tragen das Präfix `@`.
- RXSWIN wird aus dem Istbeleg mit der kontrollierten Zuordnung verglichen. Jeder zusätzlich vorhandene, nicht leere RXSWIN-Wert der Revision muss dazu passen, auch bei abweichender Großschreibung des Attributnamens. Ohne Istbeleg reicht ein frei gesetztes Attribut nicht aus.
- Fehlende oder doppelte Zeilen, fremde xCUs, veraltete Revisionshashes und fehlende Softwarebelege sperren die Bündelung. Die Zuordnung bleibt auch ohne Referenzfahrzeug verpflichtend. Bei expliziter Referenz muss zusätzlich die gesamte xCU-Menge mit der Referenz übereinstimmen.

Im Beispiel verbietet `GT-01` die Kombination aus `ECM_01-SW1` und `TCM_01-SW2`. Beide Stände sind einzeln registriert. `GT-02` verlangt für `ECM_01-SW2` zusätzlich `THM_01-SW1`. Damit kann eine optionale xCU für eine konkrete Kombination zwingend werden.

## Nachweis und CLI

Das Journal speichert Modellpaket und Istbeleg in den jeweiligen Ereignissen. Der erneute Import aus JSON oder SQLite prüft die komplette Kette und berechnet die damaligen Entscheidungen erneut. Ein Stand ohne Modell behält sein bisheriges Manifest `solve-et-calibra/vehicle/1`. Version 2 enthält zusätzlich `integration` mit Ziel, Gültigkeit, Regelentscheidungen und Istständen. `baselineIntegration` enthält die Entscheidung der Referenz, sofern diese bereits ein Modell hatte. Ein fehlender früherer Nachweis wird nicht rückwirkend ergänzt.

Für das Beispiel die ID `GT_EU` wählen. Die Projektdatei und das gespeicherte Manifest außerhalb des Repositorys ablegen. Die folgende Sollprüfsumme gilt ausschließlich für das mitgelieferte Orion-Modell.

```sh
npm run --silent check:project -- ../Orion.json --vehicle GT_EU --manifest ../Fahrzeug-GT_EU.json --model-sha256 0c9c9660ae695654a956b145480e4bf44033000c483224906149d9511d9b39e3
```

Ein Prüfjob für ein bestimmtes Modell muss die erwartete Prüfsumme über einen getrennt kontrollierten Kanal erhalten. Bei vorgeschriebenem Referenzfahrzeug zusätzlich `--baseline` angeben. Rückgabewert 0 bedeutet Übereinstimmung, 1 einen ungültigen Auftrag oder ein ungültiges Projekt und 2 eine Abweichung bei Manifest, Referenz oder Modell. Ohne Modellvorgabe akzeptiert der Prüfer weiterhin gültige ältere Nachweise.

Das CLI-Protokoll nennt Regel-IDs, Gründe, Modellversion, Prüfsumme und geprüfte xCU-Revisionen. Die einzelnen Hardware- und Softwarebelege bleiben in den Dateien. Eine erfolgreiche Prüfung belegt die Konsistenz der gelieferten Daten. Die Rollen und die Uhr sind lokal. Eine Bestätigung von Identität, verbauter Hardware, Firmwareinhalt oder Fahrzeugtauglichkeit setzt unabhängige Nachweise voraus.

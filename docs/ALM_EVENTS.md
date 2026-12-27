# E7 · ALM-Ereignisse für Orion GT

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&lang=en) · [Schema](../contracts/e7/alm-events.schema.json) · [Ereignisse](../examples/e7/orion-events.json) · [Vertragstests](../tests/alm-events.test.ts)

## Was passiert bei Antwortverlust?

Ein Prüfvorgang kann dieselbe Meldung mehrfach zustellen. In Schritt 2 fehlt dem Absender die Bestätigung der ersten Zustellung. In Schritt 5 wiederholt er sie erneut. Inzwischen ist der Vorgang weiter. Wähle **Referenzlauf** und vergleiche bei diesen beiden Schritten die ursprüngliche Bestätigung mit dem Stand direkt nach der jeweiligen Zustellung.

| Schritt | Vorgang | Version der Meldung | Ergebnis | Stand danach |
| --- | --- | --- | --- | --- |
| 1 | Jira · GT-417 | 41 | In Prüfung übernommen | 41 · In Prüfung |
| 2 | Jira · GT-417 | 41 | Bestätigung aus Schritt 1 | 41 · In Prüfung |
| 3 | Codebeamer · CB-815 | 8 | In Prüfung übernommen | 8 · In Prüfung |
| 4 | Jira · GT-417 | 42 | Geprüft übernommen | 42 · Geprüft |
| 5 | Jira · GT-417 | 41 | Bestätigung aus Schritt 1 | 42 · Geprüft |
| 6 | Codebeamer · CB-815 | 9 | Geprüft übernommen | 9 · Geprüft |
| 7 | Codebeamer · CB-815 | 9 | Bestätigung aus Schritt 6 | 9 · Geprüft |

**Geprüft** ist der Status eines ALM-Vorgangs. Die Ansicht ändert kein Projekt, erteilt keine Fahrzeugfreigabe und verbindet sich mit keinem Zielsystem. Die Bezeichnungen Jira und Codebeamer kennzeichnen zwei synthetische Quellen. Die Feldnamen und Zähler gehören zum Testprofil von SolveEtCalibra.

## Worauf verweist eine Meldung?

Jede Zustellung nennt `tenant-orion`, `orion-gt` und die Revision aus dem [Orion-Prüfplan](../contracts/e6/orion-plan.ts). Der zugehörige [historische Export](../examples/e6/orion-responses.json) in E6-Schritt 17 nennt `imp-041`, Version 8, `release-042`, `proof-042` und den SHA-256-Wert des Prüfnachweises. Das Objekt `evidence` muss alle fünf Werte treffen.

Schritt 18 nennt bereits `imp-043`, Version 9. Revision und Nachweishash stimmen weiterhin überein. Wer nur diese beiden Werte vergleicht, kann die Entscheidung dem falschen Import zuordnen. In **Falscher Nachweis** ist allein `evidence.version` geändert. Die Prüfung stoppt bei Zustellung 6. Die Codebeamer-Quellversion 9 ist dort zulässig und vom Versionszähler des Imports unabhängig.

## Regeln des Profils

- `format` ist `solve-et-calibra/alm-events/1`, `scenario` ist `orion-alm/1`. Die Liste `events` enthält 1 bis 128 Zustellungen in Empfangsreihenfolge. Unbekannte Felder sind auf allen Ebenen unzulässig.
- Das [JSON-Schema](../contracts/e7/alm-events.schema.json) verlangt pro Ereignis `eventId`, `source`, `itemId`, `tenantId`, `projectId`, `revision`, `sourceVersion`, `from`, `to` und `evidence`. Kennungen umfassen 1 bis 64 ASCII-Zeichen, Hashes 64 kleine Hexadezimalzeichen. Versionszähler sind ganze Zahlen von 1 bis 2147483647.
- Die Zuordnungen stehen im [Prüfer](../contracts/e7/alm-events.ts). Jira startet bei `GT-417` mit Version 40, Codebeamer bei `CB-815` mit Version 7. Beide Vorgänge beginnen mit `open`. Mandant, Projekt, Zuordnung, Revision und Nachweis werden auch bei Wiederholungen geprüft.
- Eine `eventId` gilt im gesamten Lauf. Nur ein in allen Feldern identischer Inhalt erhält die ursprüngliche Bestätigung. Objektfelder dürfen anders angeordnet sein. Eine Wiederholung schreibt keinen Zustand.
- Für eine neue ID muss die Quellversion genau um eins steigen. `from` muss dem bisherigen Status entsprechen. Erlaubt ist nur `open` → `in_review` → `verified`. Die Quellen dürfen sich abwechseln. Der Prüfer sortiert keine Lieferung nachträglich um.
- Beide Vorgänge müssen den Endstatus erreichen. Vier Erstzustellungen genügen. Jede weitere Zustellung wird bis zum Dateiende geprüft. Beim ersten Fehler endet die Auswertung vor dem betroffenen Eintrag. Der Browser zeigt die übrigen Meldungen zur Einsicht an.

## Gegenproben und Fehlercodes

Jeder geänderte Fall im Browser weicht in genau einem Feld vom Referenzlauf ab. Öffne **Ereignis als JSON** für die zugestellte Meldung. Mit **Ereignisse speichern** erhältst du die vollständige ausgewählte Folge einschließlich aller nach dem Stopp verbliebenen Zeilen.

| Prüffall | Schritt | Code | Ursache |
| --- | --- | --- | --- |
| Geänderte Wiederholung | 2 | `ID_REUSE` | Bekannte ID mit geändertem Zielstatus |
| Falscher Mandant | 3 | `TENANT` | Lyra anstelle von Orion |
| Unbekannter Vorgang | 3 | `MAPPING` | Keine Zuordnung für CB-819 |
| Versionslücke | 4 | `GAP` | 43 folgt auf 41 |
| Veraltete Meldung | 5 | `STALE` | Neue ID für die frühere Version 41 |
| Version doppelt vergeben | 2 | `VERSION_REUSE` | Neue ID beansprucht die aktuelle Version 41 |
| Falscher Nachweis | 6 | `EVIDENCE` | Der Verweis nennt Importversion 9 |
| Prüfung übersprungen | 1 | `TRANSITION` | Direkter Wechsel von offen auf geprüft |

Die Dateiprüfung erkennt zudem ein fremdes Projekt (`PROJECT`), eine andere Revision (`REVISION`), ungültige Einträge (`SCHEMA`) und unvollständige Verläufe (`INCOMPLETE`). Das Schema allein kann z. B. eine Lücke zwischen zwei gültigen Zahlen nicht erkennen.

## Lokal nachprüfen

Node ab Version 24 und die installierten Projektabhängigkeiten genügen. Nur synthetische Dateien verwenden.

```sh
npm run --silent check:alm -- examples/e7/orion-events.json
npm run check:contract
```

Für **Versionslücke** den ersten Befehl mit dem Pfad zu `orion-alm-gap.json` ausführen. Die Ergebniszeile lautet wie folgt.

```json
{"version":1,"ok":false,"total":7,"checked":3,"applied":2,"replays":1,"issue":{"index":4,"code":"GAP","field":"sourceVersion"}}
```

`checked` zählt bestätigte Zustellungen, `applied` die Statuswechsel und `replays` die Wiederholungen. `issue.index` beginnt bei 1. Bei `INCOMPLETE` steht er auf der ersten fehlenden Position unmittelbar nach der letzten Lieferung. Der Dateiprüfer gibt keine Dateinamen, Vorgangskennungen oder Inhalte aus.

| Exitcode | Bedeutung |
| --- | --- |
| `0` | Beide Vorgänge sind vollständig und die ganze Folge stimmt. |
| `1` | Aufruf, Datei oder Prüfung nicht ausführbar. Auch ein fehlerhafter Eingaberahmen, unlesbares JSON oder doppelte Feldnamen führen zu diesem Ergebnis. |
| `2` | Ungültige Zustellung, fachliche Abweichung oder unvollständiger Verlauf. |

Für die Datei gelten 256 KiB, UTF-8 ohne BOM, höchstens zwölf verschachtelte Container und eindeutige Schlüssel. Der Dateileser prüft auch den Zahlentext. `4.1e1` entspricht exakt 41. `41.000000000000000000001` würde im JavaScript-Zahlenformat ebenfalls 41 ergeben und stoppt daher mit `INPUT` und Feld `precision`.

Der [zweite Leser](../scripts/check-alm.py) prüft mit Python und `jsonschema` unabhängig den mitgelieferten Referenzlauf und den Bezug zum E6-Export. Aufruf im Repository mit `python3 scripts/check-alm.py`.

## Grenze zur Betriebsabnahme

Alle Zustände gelten nur während einer Prüfung. Die Beispiele prüfen weder die Herkunft einer Zustellung noch die dauerhafte Buchung über einen Neustart hinweg. Für jede reale Zielversion müssen Betreiber und Fachverantwortliche Versionsquelle, Feldzuordnung, erlaubte Statuswechsel, Wiederanlauf und Fehlerbehandlung festlegen und am Zielsystem nachweisen. Adapter, Webhooks, Zugangsdaten, Originalprotokolle und Betriebsabnahme bleiben im privaten Bereich. [Roadmap und Stoppbedingungen](PRODUCT_ROADMAP.md)

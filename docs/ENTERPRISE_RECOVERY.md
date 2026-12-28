# E6 · Wiederanlauf und Rücksicherung

[DE](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&recovery=1&lang=de) · [EN](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&recovery=1&lang=en) · [Antwortfolge](ENTERPRISE_CONFORMANCE.md) · [Prüfer](../contracts/e6/recovery.ts) · [Tests](../tests/enterprise-recovery.test.ts)

## Was passiert bei einem verlorenen Freigabebeleg?

Der Pilot in Ingolstadt bestätigt `release-042`. Nach der Buchung fällt die Verbindung aus. Beim erneuten Abruf erhält er denselben Beleg. Die Antwort sieht korrekt aus, auch wenn der Dienst die Entscheidung intern ein zweites Mal gespeichert hätte. Deshalb vergleicht dieser Test zwei getrennte Beobachtungen. Die erste Datei enthält die 18 Antworten. Die zweite beschreibt den gespeicherten Zustand zu vier Zeitpunkten.

Öffne **API-Vertrag → Wiederanlauf prüfen → Doppelte Freigabe**. Unter **Rücksicherung** stehen in beiden Spalten je eine Freigabe. Unter **Wiederholung** lautet der beobachtete Wert 2. Der Test stoppt dort. Den **Endstand** kannst du weiterhin einsehen. Die Kennzeichnung **Nicht mehr geprüft** bleibt bestehen, auch wenn die spätere Aufnahme wieder zum Soll passt.

## Der festgelegte Ablauf

| Zeitpunkt | Nach Schritt | Sollzustand |
| --- | --- | --- |
| 1 · `before` | 9 · Freigabe bestätigt | Orion hat Version 8, einen Import, einen gespeicherten Versionskonflikt, eine Freigabe und einen Verbrauch der Challenge. Lyra hat Version 3 und einen Import. |
| 2 · `restored` | 9 · nach Wiederherstellung, vor erneutem Zugriff | Alle vorher bestätigten Ergebnisse sind genau einmal vorhanden. Beide Versionszähler bleiben unverändert. |
| 3 · `retried` | 11 · Beleg erneut abgerufen und neuer Versuch abgewiesen | Schritt 10 hat die Antwort aus Schritt 9 wiederholt. Die andere Entscheidung in Schritt 11 war unzulässig. Weder die Freigabe noch der Verbrauch der Challenge darf ein zweites Mal erscheinen. |
| 4 · `final` | 18 · abschließende Prüfung | Nur `imp-043` ist neu. Orion hat Version 9, Lyra weiterhin 3. Die Wiederholungen in Schritt 13 bis 15 liefern unverändert die Ergebnisse aus 1, 5 und 2. Der Konflikt und die frühere Freigabe beziehen sich weiter auf Version 8. |

Die beiden Mandanten verwenden absichtlich dieselbe Projekt-ID `orion-gt` und dieselbe Import-ID `imp-041`. Die Auszüge umfassen die im Testlauf beobachteten Vorgänge ab den Anfangsversionen 7 und 2. Frühere Buchungen sind außerhalb des Profils.

## Testfälle der Ansicht

Alle sieben Fälle verwenden dieselbe [Antwortdatei](../examples/e6/orion-responses.json). Jeder Fehlerfall ändert genau einen Zeitpunkt der [Referenzzustände](../examples/e6/orion-recovery.json).

| Fall | Erste Abweichung | Meldung |
| --- | --- | --- |
| Referenzlauf | Keine | Vier bestätigte Zustände |
| Verlorener Import | 2 · Orion hat die Version, aber keinen Import | `MISSING_ENTRY` |
| Doppelte Freigabe | 3 · `release-042` wurde zweimal gebucht | `DUPLICATE` |
| Challenge erneut verbraucht | 3 · Zweiter Verbrauch trotz HTTP 422 | `CHALLENGE_REUSE` |
| Version zurückgesetzt | 2 · Lyra fällt von 3 auf 2 zurück | `ROLLBACK` |
| Beleg ausgetauscht | 2 · `proof-099` anstelle von `proof-042` | `BINDING` |
| Konflikt überschrieben | 4 · Der historische Konflikt nennt 9 anstelle von 8 | `BINDING` |

## Reproduzieren

Im Repository mit Node ab Version 24 und installierten Abhängigkeiten ausführen.

```sh
npm run --silent check:recovery -- examples/e6/orion-responses.json examples/e6/orion-recovery.json
npm run check:contract
```

Für eine Gegenprobe in der Ansicht **Antworten speichern** und **Zustände speichern** wählen. Dann die beiden Pfade in derselben Reihenfolge einsetzen. Bei der doppelten Freigabe ist die Ausgabe der CLI wie folgt.

```json
{"version":1,"ok":false,"checked":2,"total":4,"responsesChecked":18,"issue":{"phase":"retried","code":"DUPLICATE","field":"decisions","tenantId":"tenant-orion"}}
```

- Exitcode `0` bestätigt die Folge und alle vier Auszüge dieses Szenarios.
- Exitcode `1` kennzeichnet einen fehlerhaften Aufruf, ein Dateiproblem, einen unzulässigen Eingaberahmen oder eine nicht ausführbare Prüfung.
- Exitcode `2` bezeichnet eine inhaltliche oder strukturelle Abweichung innerhalb der Folgen.

`responsesChecked` zählt die bestätigten Antworten, `checked` die bestätigten Zustände. Ein Fehler im Antwortablauf hat Vorrang vor dem fachlichen Zustandsvergleich. Die CLI schreibt ausschließlich feste Diagnosefelder und bekannte Projektkontexte. Dateipfade, fremde Kennungen und Antwortinhalte erscheinen nicht in der Ergebniszeile.

## Dateiprofil und Prüfreihenfolge

Für beide Dateien gelten die [Eingabegrenzen](ENTERPRISE_CONFORMANCE.md) von jeweils 256 KiB, UTF-8 ohne BOM, höchstens zwölf verschachtelten Containern und eindeutigen Feldnamen. Die zweite Datei hat `format` = `solve-et-calibra/e6-recovery/1`, `scenario` = `orion-sites/1`, `contractVersion` = `1.0.0` und `checkpoints`. Der Rahmen nimmt höchstens acht Einträge zur Diagnose an. Genau vier in der vorgegebenen Reihenfolge bestehen. Jeder Eintrag enthält `phase`, `afterStep` und `projects`.

Pro Paar aus `tenantId` und `projectId` stehen `version` und vier Listen im Auszug.

| Liste | Schlüssel | Geprüfte Bindungen |
| --- | --- | --- |
| `imports` | `importId` | Neue Version und Antwortprüfsumme |
| `conflicts` | `importId` | Ursprüngliche Ausgangsversion, damalige Istversion und Antwortprüfsumme |
| `decisions` | `decisionId` | Import, Version, Challenge, Beleg und Antwortprüfsumme |
| `consumed` | `challengeId` | Entscheidung, für die die Challenge verbraucht wurde |

`replySha256` ist der SHA-256-Wert der UTF-8-Bytes des [kanonisch serialisierten](../src/digest.ts) Objekts mit `status` und `body`. Die Schrittkennung gehört nicht zur Antwort. Objektfelder sind sortiert und es gibt keine zusätzlichen Leerzeichen. Eine identische Wiederholung behält dadurch dieselbe Prüfsumme. Die getrennte [Python-Gegenprobe](../scripts/check-openapi.py) berechnet die Prüfsummen für die mitgelieferten Beispiele erneut und berücksichtigt ihre Häufigkeit.

Der Prüfer leitet die Sollzustände aus dem [festen Plan](../contracts/e6/orion-plan.ts) und den validierten Erstantworten ab. Selbst übereinstimmende Lücken in allen vier Auszügen fallen damit auf. Die Reihenfolge der Projekte und Listeneinträge spielt keine Rolle. Vor dem Vergleich werden doppelte Schlüssel geprüft. Ein Import kann nicht zugleich erfolgreich und als Konflikt gespeichert sein. Ein fehlender oder fremder Projektbereich ergibt `SCOPE`. `ORDER` kennzeichnet falsche Zeitpunkte, `SCHEMA` einen unzulässigen Eintrag, `ADVANCE` einen unbegründet erhöhten Zähler und `EXTRA_ENTRY` eine zusätzliche Buchung.

## Was offen bleibt

Die Ansicht nutzt synthetische Dateien, öffnet kein Arbeitsprojekt und ruft keinen Betreiber auf. Ein passender Auszug beweist weder dessen Herkunft noch den Zustand zwischen zwei Aufnahmen. Die Betriebsabnahme verlangt eine echte Unterbrechung und Rücksicherung, unabhängig erfasste Journal- und Datenbankauszüge sowie die Prüfung der Berechtigungen und Originalbelege im privaten Betreiberumfeld. Produktionsdaten und echte Freigabebelege bleiben dort.

## Bezug zur Pilotübergabe

Die [E8-Übung](PILOT_HANDOFF.md) bewertet die Zeit bis zur abgeschlossenen Prüfung und das Alter des wiederherstellbaren Stands getrennt. Ihre sechs festen Beobachtungen gehören zu `DEMO-EU/OrionCold` und `CR-291`. Die hier beschriebenen vier E6-Zustände prüfen die Einmaligkeit von Buchungen in einem anderen Projekt. Ein passender E6-Endzustand ist kein Zeit- oder Inhaltsnachweis für den E8-Versuch.

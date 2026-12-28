# E7 · Nachweisindex für Tool-Qualifizierung und SUMS

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&evidence=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&evidence=1&lang=en) · [Prüfplan](../contracts/e7/orion-evidence-plan.json) · [Beispielindex](../examples/e7/orion-evidence.json) · [JSON-Schema](../contracts/e7/qualification-evidence.schema.json)

## Was passiert bei einem Widerruf?

Öffne **Referenzlauf**. Bei Erfassung passen fünf Verweise. Wechsle auf **Nach Widerruf**. Die Entscheidung `SUMS-03` kann wegen des widerrufenen Belegs `proof-042` nicht erneut verwendet werden. Die beiden ALM-Aufträge stützen sich auf diesen Beleg. Deshalb ist auch `SUMS-04` betroffen. Der Werkzeugtest, der beobachtete Iststand und das Fahrzeugmanifest bleiben zugeordnet.

Wähle **Aufträge**. Unter **Abhängig von** steht der gesperrte Vorgänger. **Test laut Index** gibt das ursprünglich gemeldete Ergebnis wieder. Der Status oben berücksichtigt zusätzlich den gewählten Prüfzeitpunkt. Mit **Bei Erfassung** lässt sich der damalige Befund wieder anzeigen. Beide Zeitpunkte benutzen dieselbe Datei.

**Aussagegrenze.** P4.28 kontrolliert ausschließlich die Vollständigkeit und Zuordnung im synthetischen Profil `orion-evidence/1` für die Offline-Prüfung eines Fahrzeugstands. Der Index erteilt keine Freigabe und bestimmt keinen Tool Confidence Level. Identitäten, tatsächliche Prüfungen im Zielwerkzeug, qualifizierte Verwendung und das Softwareaktualisierungsmanagement des Herstellers bedürfen einer eigenen Bewertung. [Grenzen und Praxisversuch](OEM_PILOT.md)

## Fünf Pflichtverweise

Der separat ausgelieferte Plan nennt je Anforderung die Einsatzgrenze, Fehlwirkung, Erkennungsmaßnahme, Testkennung, Quelldatei, SHA-256 und Abhängigkeiten. Der Index muss jede Anforderung genau einmal mit den vereinbarten Merkmalen und Ergebnis `pass` belegen. Abhängigkeiten und Umfang legt allein der Plan fest.

| Anforderung und Geltung | Fehlwirkung und Erkennung | Original und Voraussetzung |
| --- | --- | --- |
| TQ-01 · Werkzeug, `ECU_02` | Derselbe Text verdeckt einen geänderten Rohwert. `bench-ecu/1` vergleicht den vollständigen Rückimport. | [Rückmeldung](../examples/e7/bench-return.json) · eigenständig |
| SUMS-01 · Iststand, `GT_EU` | Eine andere Software wird unter derselben RXSWIN eingesetzt. Beide xCUs samt Hardware, Software, Artefakthash, Revision und RXSWIN prüfen. | [Istbeleg](../examples/e3/orion-pass.json) · eigenständig |
| SUMS-02 · Fahrzeug, `GT_EU` | Eine zusätzlich erforderliche xCU fehlt. Modell und historisches Manifest einschließlich `GT-02` abgleichen. | [Manifest](../examples/e7/orion-vehicle.json) · braucht SUMS-01 |
| SUMS-03 · Entscheidung, `GT_EU` | Ein späterer Import hat denselben Revisionshash. Die Entscheidung `release-042` gehört zu `imp-041`, Version 8, im historischen Export. | [E6-Antworten, Schritt 17](../examples/e6/orion-responses.json) · braucht SUMS-02 |
| SUMS-04 · Aufträge, `GT_EU` | Ein Vorgang wird dem falschen Beleg zugeordnet. Die Meldungen zu `GT-417` und `CB-815` müssen denselben historischen Nachweis nennen. | [ALM-Zustellungen](../examples/e7/orion-events.json) · braucht SUMS-03 |

Die [Vertragstests](../tests/qualification-evidence.test.ts) prüfen die Verknüpfungen gegen die bisherigen Referenzläufe. Der [E6-Test](../tests/enterprise-contract.test.ts) erzeugt das Fahrzeugmanifest aus dem Beispielprojekt und bestätigt dessen Prüfsumme. Der Index prüft die mitgelieferten Originale erneut auf Bytegleichheit anhand der hinterlegten Hashes. Ein gültiger Werkzeugnachweis für `ECU_02` darf kein Manifest für `GT_EU` ersetzen.

## Gegenproben in der Ansicht

Mit der Wahl eines Prüffalls beginnt der Vergleich wieder bei der Erfassung. Unter **Eintrag als JSON** stehen alle Vorkommen der gewählten Anforderung. Die folgenden Zähler gelten vor dem simulierten Widerruf.

| Prüffall | Erster Befund | Gültig | Ursache |
| --- | --- | --- | --- |
| Richtiger Beleg, falsches Ziel | SCOPE | 2/5 | Der Werkzeugbeleg ersetzt das Fahrzeugmanifest. |
| Neue Software, gleiche RXSWIN | SOFTWARE | 1/5 | `ECM_01-SW2` ändert auch den Artefakthash. `GT-02` verlangt zusätzlich `THM_01-SW1`. |
| RXSWIN geändert | RXSWIN | 1/5 | Abweichung vom hinterlegten Istbeleg. |
| Falsche Importversion | IMPORT | 3/5 | `imp-043` in Version 9 ist ein anderer Import. |
| Prüfsumme geändert | HASH | 2/5 | Die referenzierte Manifestprüfsumme ist falsch. |
| Pflichtbeleg fehlt | MISSING | 2/5 | SUMS-02 wurde aus der Liste entfernt. |
| Doppelter Verweis | DUPLICATE | 3/5 | SUMS-03 ist zweimal enthalten. |
| Veraltete Revision | STALE | 1/5 | Der Revisionshash der Getriebesteuerung passt nicht. |
| Werkzeugtest fehlgeschlagen | FAILED | 4/5 | Die vier Fahrzeugverweise bleiben zugeordnet. Die gemeinsame Bestätigung ist gesperrt. |

## Lokal nachprüfen

Node ab Version 24 und installierte Abhängigkeiten vorausgesetzt. Den zweiten Aufruf für die erwartete Sperre mit Exitcode 2 einzeln ausführen.

```sh
npm run --silent check:qualification -- examples/e7/orion-evidence.json
npm run --silent check:qualification -- --after-revocation examples/e7/orion-evidence.json
```

**Index speichern** liefert den gewählten Fall. Die CLI akzeptiert anstelle der Beispieldatei den Pfad zum Download. Unter **Dateien und Prüfsummen** stehen die Sollprüfsumme des gewählten Artefakts, der SHA-256 des Index und der passende Aufruf. **Prüfbericht speichern** liefert denselben JSON-Inhalt wie die CLI. Der Widerruf stammt aus dem getrennten Prüfplan. Er ändert den Bericht und lässt die Indexbytes unverändert.

- `0` bestätigt alle fünf Verweise am gewählten synthetischen Prüfzeitpunkt.
- `1` meldet einen Aufruf-, Datei-, Schema- oder Ausführungsfehler. Die UTF-8-Datei ist auf 256 KiB begrenzt. Doppelte JSON-Schlüssel, gerundete Bruchteile bei Versionsnummern und zusätzliche Felder sind unzulässig.
- `2` meldet eine fachliche Sperre. `findings` enthält direkte Befunde, `issue` den ersten. `affected` enthält die direkt und mittelbar betroffenen Anforderungen in Planreihenfolge. `matched` zählt die übrigen Anforderungen.

Die optionale Gegenprüfung mit `python3 scripts/check-qualification.py` benötigt das Python-Paket `jsonschema`. Sie liest die fünf festen Originale, prüft das Schema und rekonstruiert den Bezug zwischen Manifest, Import und Aufträgen ohne Anwendungscode. Sie bestätigt ausschließlich den mitgelieferten Referenzfall.

## Offene Praxisnachweise

Der Prüfer führt keinen Online-Abruf von Widerrufen, keine Signaturprüfung und keinen Gerätezugriff aus. Im [Referenzfall P4.29](CHANGE_TRACE.md) gehören Auftrag, zwei Fahrzeugstände, Kalibrierdaten und Prüfbericht zum selben synthetischen Projekt. Der dortige Widerruf betrifft den Prüfstandsbericht BENCH-02. Die produktive Prüfung braucht separat verwahrte Originale, unabhängige Sollbefunde und eine fachliche Abnahme im Betreiberumfeld.

## Vom Index zur Prüfung einer Fehlwirkung

Die [Qualifizierungsvorlagen P4.31](QUALIFICATION_KIT.md) vertiefen die Werkzeugseite am eigenständigen Auftrag `CR-291`. So prüft `REQ-06`, ob sich eine Rohwertänderung trotz gleicher Anzeige erkennen lässt. Das dortige Paar für OrionCold ersetzt keinen der fünf Verweise für `ECU_02` und `GT_EU`. Ein vollständiges Paket bleibt eine Vorlage für die unabhängige Prüfung.

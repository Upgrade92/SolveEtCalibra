# E6 · Antwortfolgen prüfen

[DE](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&trace=1&lang=de) · [EN](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&trace=1&lang=en) · [API-Vertrag](ENTERPRISE_CONTRACT.md) · [Prüfplan](../contracts/e6/orion-plan.ts) · [Protokoll](../examples/e6/orion-responses.json)

## Welcher Fehler bleibt in einer Einzelprüfung unsichtbar?

Graz erhält beim ersten Import die Projektversion 8. Später liefert Ingolstadt den abgeglichenen Stand als Version 9. Fordert Graz die ursprüngliche Antwort erneut an, muss sie weiterhin Version 8 nennen. Eine Antwort mit Version 9 ist ein gültiges JSON-Dokument für diesen Pfad und HTTP-Status. Erst der Vergleich mit Schritt 1 zeigt den Fehler.

In **API-Vertrag → Antwortfolgen prüfen** den Fall **Veränderte Wiederholung** öffnen. Schritt 13 zeigt die beiden Werte. Schritt 1 zum Vergleich auswählen. Die folgenden Schritte lassen sich ansehen und tragen den Hinweis **Nicht mehr geprüft**. **Antwort als JSON** zeigt die jeweilige Beobachtung. **Protokoll herunterladen** speichert alle 18 Antworten des ausgewählten Laufs, auch nach einem Stopp.

| Prüffall | Erster Befund | Referenz | Beobachtet |
| --- | --- | --- | --- |
| Referenzlauf | 18 von 18 bestätigt | Einschließlich erwarteter Ablehnungen | Alle Bindungen stimmen |
| Falscher Mandant | 2 · `TENANT` | `tenant-lyra` | `tenant-orion` |
| Veränderte Wiederholung | 13 · `REPLAY` | Version 8 | Version 9 |
| Offline-Stand überschrieben | 5 · `OFFLINE_WRITE` | HTTP 409 | HTTP 201 |
| Vertauschter Beleg | 9 · `DECISION` | `proof-042` | `proof-099` |
| Entzogenes Zugriffsrecht | 16 · `ACCESS` | HTTP 403 | HTTP 201 |
| Veränderter Export | 17 · `EXPORT` | Version 8 | Version 9 |

## Lokal reproduzieren

Im Repository mit Node ab Version 24 und installierten Abhängigkeiten ausführen. Für einen Download den Pfad zur gespeicherten Datei angeben.

```sh
npm run --silent check:conformance -- examples/e6/orion-responses.json
npm run check:contract
```

Der [CLI-Prüfer](../scripts/check-conformance.mjs) erwartet genau eine reguläre Datei. Er schreibt eine JSON-Zeile. Die Diagnose enthält weder Dateipfad noch übernommene Antwortwerte. Die Namen für Schritt, Feld und Fehler kommen aus dem Prüfer. `checked` zählt die davor bestätigten Schritte. `index` zählt ab 1 und bezeichnet die erste fehlerhafte Position.

```json
{"version":1,"ok":false,"total":18,"checked":12,"issue":{"code":"REPLAY","field":"version","index":13,"step":"late-retry"}}
```

| Exitcode | Bedeutung |
| --- | --- |
| `0` | Genau 18 Antworten sind mit diesem Ablauf vereinbar. |
| `1` | Aufruf, Dateizugriff, Größenlimit, Kodierung, JSON, äußerer Rahmen oder Start des Prüfers fehlgeschlagen. |
| `2` | Die Folge weicht vom Ablauf ab. Auch fehlende, zusätzliche oder einzeln ungültige Antworten führen zum Stopp. |

Der Rahmen enthält ausschließlich `format` = `solve-et-calibra/e6-responses/1`, `scenario` = `orion-sites/1`, `contractVersion` = `1.0.0` und die Liste `responses`. Jeder Eintrag enthält genau `step`, den ganzzahligen HTTP-`status` und ein Objekt `body`. Die Datei darf höchstens 256 KiB groß sein. UTF-8 ohne BOM, höchstens zwölf verschachtelte Container, keine doppelten Schlüssel und kein Feld `__proto__`. Der gemeinsame Dateileser weist Bruchteile ab, die beim Einlesen auf eine ganze Zahl gerundet würden (`INPUT` mit Feld `precision`). Ein exakt ganzzahliger Ausdruck wie `2.01e2` für HTTP 201 bleibt gültig. Mehr als 36 Einträge überschreiten bereits das Limit des Eingaberahmens. Bei einer 19. Antwort nach 18 passenden Schritten meldet der Prüfer `EXTRA` an Position 19.

## Woraus leitet der Prüfer das Ergebnis ab?

Der feste Plan liefert Aufträge, Mandanten, Personen, Standorte, Rechte und Anfangsversionen. Das Protokoll kann diese Vorgaben nicht ändern. Die [Vertragstests](../tests/enterprise-contract.test.ts) erzeugen die Orion-Referenzwerte aus dem E3-Projekt und dem Fahrzeugmanifest erneut. Der [Vergleich](../contracts/e6/conformance.ts) liest weder die Beispielantworten aus OpenAPI noch das Referenzprotokoll als Sollwerte. Er löst pro Schritt das Antwortschema des vorgesehenen Pfads und des beobachteten HTTP-Status aus [OpenAPI](../contracts/e6/openapi.json) auf.

| Schritte | Erwartete Beziehung |
| --- | --- |
| 1–2 | Orion geht von 7 auf 8, Lyra von 2 auf 3. Beide verwenden `orion-gt` und `imp-041`. Jeder Mandant hat seinen eigenen Versionszähler. |
| 3–5 | Die Wiederholung bestätigt Schritt 1. Ein anderer Build unter derselben ID ergibt `ID_REUSE`. Ingolstadts Stand auf Basis 7 kollidiert mit Version 8. Beide Konflikte belassen den Zähler bei 8. |
| 6–7 | Zugriff außerhalb des berechtigten Mandanten ergibt `FORBIDDEN` ohne Versionsangabe. Für Orion müssen genau `GT-01` und `GT-02` bestehen. |
| 8–11 | Die Challenge für `pilot-02` in Ingolstadt muss am synthetischen Entscheidungszeitpunkt `2026-03-01T10:01:00Z` noch gelten. Ihre Kennung darf pro Lauf variieren. Die Freigabe und ihr erneuter Abruf binden sie an denselben Stand und Beleg. Eine neue Entscheidung mit der verbrauchten Challenge ergibt `CHALLENGE_INVALID`. |
| 12–15 | Erst der abgeglichene Import `imp-043` auf Basis 8 führt zu Version 9. Die Wiederholungen beziehen sich auf die ursprünglichen Antworten 1, 5 und 2. Der frühere Konflikt nennt weiter 8. |
| 16 | Nach Entzug von `releases:sign` hat die Sperre Vorrang vor der früheren Antwort. Die getrennten Leserechte bleiben bestehen. |
| 17–18 | Der historische Export bleibt an die Entscheidung über Version 8 und deren Artefakte gebunden. Die abschließende Regelprüfung gilt Version 9. |

`ORDER`, `MISSING` und `EXTRA` betreffen die Reihenfolge und Vollständigkeit. `SCHEMA` und `STATUS` betreffen die einzelne Nachricht. `TENANT`, `PROJECT`, `ACCESS`, `REPLAY`, `COLLISION`, `CONFLICT`, `OFFLINE_WRITE` und `VERSION` betreffen den Kontext und die Buchung. `ARTIFACT`, `RULES`, `CHALLENGE`, `EXPIRED`, `DECISION`, `REUSE` und `EXPORT` betreffen Stand und Freigabe.

## Aussagegrenze

Die öffentliche Ansicht verwendet ausschließlich synthetische Antworten und hat keinen Upload. Browser und CLI verwenden denselben Vergleich. [Der zweite Leser](../scripts/check-openapi.py) prüft optional die Nachrichtenschemas in Python. Ein konsistentes Protokoll allein belegt weder seine Herkunft noch die tatsächlich gespeicherten Änderungen. Ein Dienst könnte korrekte Antworten liefern und intern trotzdem doppelt buchen. Betreiberprotokolle, echte Identitäten, Originalsignaturen, Datenbankabgleich und Ausfallversuche bleiben im privaten Betreiberumfeld. Die [Betriebsabnahme](PRODUCT_ROADMAP.md) bleibt offen.

## Anschlussprüfung nach einem Ausfall

Für den [Wiederanlauf](ENTERPRISE_RECOVERY.md) bleibt `orion-sites/1` unverändert. **Wiederanlauf prüfen** führt zu vier Zustandsauszügen. Die [CLI](../scripts/check-conformance.mjs) nimmt mit `npm run --silent check:recovery -- examples/e6/orion-responses.json examples/e6/orion-recovery.json` beide Dateien zusammen entgegen. Die erste Datei muss zunächst den vollständigen Folgetest bestehen.

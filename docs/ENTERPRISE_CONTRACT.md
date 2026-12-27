# E6 · Öffentlicher API-Vertrag 1.0.0

[DE](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&lang=de) · [EN](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&lang=en) · [OpenAPI 3.1.0](../contracts/e6/openapi.json) · [Vertragstests](../tests/enterprise-contract.test.ts)

## Was ist heute nutzbar?

Die Ansicht **API-Vertrag** zeigt acht Nachrichtenpaare für Orion GT. Zwischen Anfrage und Antwort wechseln und die JSON-Datei herunterladen. Nach der ersten vollständigen Installation funktioniert die Ansicht offline. Alle Werte stammen aus dem mitgelieferten OpenAPI-Dokument. Die Seite öffnet kein Arbeitsprojekt und sendet keine Beispielanfragen. Die Adressen unter `.invalid` sind Platzhalter.

Der Vertrag beschreibt die erwarteten Antworten eines künftigen Betreiberdienstes. Die Community Edition enthält weder Mandantendatenbank noch Anmeldung, Signaturprüfung oder laufende REST-API. Die Beispielidentitäten, Standorte und Belegkennungen sind synthetisch. Die Namen der Städte bezeichnen keine realen Partner oder Installationen.

## Ein Import, zwei Standorte

| Schritt | Gegebener Zustand | Erwartetes Ergebnis |
| --- | --- | --- |
| 1 · Import | Graz liefert `imp-041`, Build `GT.2026.041`, Ausgangsversion 7. | HTTP 201 mit Version 8. Genau eine neue Projektversion. |
| 2 · Antwortverlust | Der Versand wird mit semantisch identischem Inhalt wiederholt. | HTTP 201 mit genau der ursprünglichen Antwort, auch nach einem weiteren Versionswechsel. |
| 3 · ID-Kollision | Build `GT.2026.042` unter `imp-041`. | HTTP 409 mit `ID_REUSE` und ohne neuen Stand. |
| 4 · Offline-Konflikt | Ingolstadt sendet `imp-042` auf Basis 7 nach der Änderung in Graz. | HTTP 409 mit `VERSION_CONFLICT`, `expectedVersion = 7` und `currentVersion = 8`. |
| 5 · Prüfung | Die Prüfergebnisse zu `imp-041` werden gelesen. | HTTP 200 mit Version 8, gebundenen Hashes und den Ergebnissen zu `GT-01` und `GT-02`. |
| 6 · Vorbereitung | Eine getrennte Person beantragt die Entscheidung `release-042`. | HTTP 201 mit einer zeitlich begrenzten, vorgangsgebundenen Challenge. |
| 7 · Freigabe | Der Betreiber hat den getrennt verwahrten Beleg `proof-042` erfolgreich geprüft. | HTTP 201 mit der gebundenen Entscheidung. Nur ein Verbrauch der Challenge. |
| 8 · Export | Der autorisierte Abruf nennt `release-042`. | HTTP 200 mit dem historischen Nachweisindex für genau diesen Build. |

Nach einem Versionskonflikt beide Stände vergleichen und das Ergebnis bewusst auf den aktuellen Stand beziehen. Der abgeglichene Import erhält eine neue Import-ID. Allein `expectedVersion` hochzusetzen würde die Konfliktprüfung umgehen. Die Anwendung führt keinen automatischen Abgleich durch.

## Pfade und Rechte

Allen Pfaden ist `/v1/tenants/{tenantId}/projects/{projectId}/` vorangestellt. Der jeweilige Betreiber bestimmt die Identitätsquelle. Der Dienst muss Mandant, Projekt, Standort, Person und aktuell gültige Berechtigung vor jeder Abfrage und Wiederholung prüfen. Pfadwerte wählen die Ressource aus. Die Identität stammt ausschließlich aus der geprüften Betreiberumgebung. Die lokale Rolle und die Ereignisse aus einem Projekt begründen keine Berechtigung im Dienst.

| Methode und Pfad | Erforderlicher Scope | Funktion |
| --- | --- | --- |
| `POST imports` | `imports:write` | Vorab bereitgestellte Artefakte binden und den Projektstand einmal fortschreiben. |
| `GET imports/{importId}/check` | `checks:read` | Ergebnis mit den ausgewerteten Regel-IDs und Status pro Regel lesen. |
| `POST release-challenges` | `releases:sign` | Die konkrete Entscheidung für eine berechtigte Person vorbereiten. |
| `POST releases` | `releases:sign` | Prüfbeleg und Entscheidung zusammenführen. |
| `GET releases/{decisionId}/export` | `exports:read` | Index zu einer genehmigten Entscheidung abrufen. Eine Ablehnung hat keinen Freigabeexport. |

### Artefakte und Prüfsummen

Der Vertrag setzt voraus, dass die referenzierten Dateien bereits im autorisierten Projekt des Betreibers vorliegen. Die API enthält weder einen Uploadpfad noch frei wählbare Quell-URLs. Übermittlung, Aufbewahrung, Löschung und Archivierung der Originale sind getrennt zu vereinbaren.

| Feld | Bezugsobjekt |
| --- | --- |
| `projectSha256` | Exakte UTF-8-Bytes des lokalen JSON-Projektexports, einschließlich des Journals. |
| `vehicleId`, `revision` | Fahrzeug-ID und vollständiger Hash des zugehörigen Bündelungsereignisses. Die Revision ist unabhängig vom Zähler der Projektversion. |
| `modelSha256` | SHA-256 der kanonischen Darstellung des [E3-Sollmodells](INTEGRATION_RULES.md). |
| `evidenceSha256` | Exakte Bytes des kanonischen Fahrzeugmanifests. |
| `buildId` | Fachliche Build-Kennung der Anlieferung. Sie ist kein Dateihash. |

Vor der Übernahme sind Prüfsummen, Journal, Modell, Manifest und ihre Zuordnung zu prüfen. Die Vertragsprüfung erzeugt den synthetischen Stand mit `demo()`, bestätigt `Basis`, aktiviert das [Orion-Modell](../examples/e3/orion-model.json) und bündelt `Basis` und `Getriebe` mit dem [zulässigen Istbeleg](../examples/e3/orion-pass.json) unter `GT_EU`. Ein fester Zeitpunkt macht die Hashes reproduzierbar. Die Projektdatei wird erneut eingelesen und das Manifest mit dem vorhandenen Fahrzeugprüfer verglichen.

### Wiederholung und Version

- Der Schlüssel für einen Import besteht aus `tenantId`, `projectId` und `importId`. Für die Entscheidung steht `decisionId` anstelle der Import-ID. Die beiden Vorgangsarten haben getrennte Namensräume. Verglichen werden die Person, der bestätigte Standort und der vollständige validierte JSON-Inhalt. Die Reihenfolge von Objektschlüsseln ist unerheblich. Doppelte Felder im Rohtext und fremde Felder sind abzuweisen.
- Erst nach der Berechtigungsprüfung die frühere Entscheidung nachschlagen. Eine berechtigte identische Wiederholung liefert deren ursprünglichen Status und Inhalt. Bei verändertem Inhalt unter demselben Schlüssel folgt `ID_REUSE` vor einem erneuten Versionsvergleich. Für fremde Mandanten dürfen weder Existenz noch Version sichtbar werden.
- Ein leerer Projektstand hat Version 0. Für einen neuen Import die erwartete Version gegen den aktuellen Zähler prüfen. Abgleich, Speicherung und Aufzeichnung der Antwort bilden eine gemeinsame Transaktion. Auch ein endgültiger Versionskonflikt bleibt für eine identische Wiederholung nachvollziehbar. Die zurückgemeldete damalige Version kann inzwischen überholt sein.
- Bei Ausfall oder unklarer Übermittlung denselben Auftrag mit gleicher ID wiederholen. Keine stillen Überschreibungen. Eine erneute Freigabeanfrage darf den Beleg einer bereits gespeicherten Entscheidung zurückgeben, aber keine zweite Entscheidung erzeugen.

### Freigabebeleg

Die Prüfstelle des Betreibers muss den Urheber von der freigebenden Person trennen. `x-decision-binding` im Dokument benennt die gebundenen Felder der Challenge. Dazu gehören die Identität und der Standort der entscheidenden Person, Mandant, Projekt, Import, Version, Rolle, Entscheidung, Signaturprofil, Revision, Modell, Nachweis, Entscheidungs- und Challenge-ID sowie der Ablaufzeitpunkt. Die Gültigkeit endet bei `expiresAt` in UTC. Der Dienst muss den aktuellen Stand und die Rechte beim Abschluss erneut prüfen.

`webauthn` und `hsm` sind vorgesehene Profile. Der Betreiber verwahrt die tatsächliche Challenge, den kryptografischen Beleg und die autorisierte Zuordnung. `proofId` bezeichnet den unveränderlichen Beleg im selben Mandanten. Eine Kennung oder ein Login allein genügt nicht. Vor einem positiven Entscheid sind alle Pflichtprüfungen erfolgreich zu belegen. Widerruf, Ablauf, fremde Bindung und die erneute Verwendung einer verbrauchten Challenge für einen anderen Vorgang sperren die Freigabe. Der historische Index dokumentiert die damalige Entscheidung. Eine Aussage zur heutigen Gültigkeit erfordert eine erneute Prüfung beim Betreiber.

## Fehlerkatalog

| HTTP | `code` | Konsequenz für den Aufrufer |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Struktur, Pflichtfelder, Kennungen und Zahlen prüfen. |
| 401 | `UNAUTHENTICATED` | Identität beim Betreiber klären. |
| 403 | `FORBIDDEN` | Bereich, Rechte oder Funktionstrennung prüfen lassen. Die Antwort nennt keine Versionsdaten. |
| 404 | `NOT_FOUND` | Kennung innerhalb des autorisierten Projekts prüfen. |
| 409 | `ID_REUSE` | Ursprünglichen Auftrag ermitteln. Eine geänderte Nutzlast benötigt eine eigene ID. |
| 409 | `VERSION_CONFLICT` | Ausgangsversion und zurückgemeldeten Stand vergleichen, Änderungen fachlich abgleichen. |
| 422 | `ARTIFACT_MISMATCH` | Artefakte, Revision und Sollmodell getrennt nachprüfen. |
| 422 | `CHECK_FAILED` | Sperrende Prüfergebnisse auswerten. |
| 422 | `CHALLENGE_INVALID` | Vorgangsbindung und Ablauf prüfen. Eine verbrauchte Challenge darf keinen neuen Vorgang bestätigen. |
| 422 | `PROOF_INVALID` | Verifikation und Zuordnung des externen Belegs klären. |
| 503 | `VERIFICATION_UNAVAILABLE` | Keine Freigabe annehmen. Nach Wiederanlauf die ursprüngliche Anfrage wiederholen. |

## Reproduktion und offene Abnahme

[Antwortfolgen prüfen](ENTERPRISE_CONFORMANCE.md) vergleicht 18 Beobachtungen aus zwei Mandanten mit einem getrennt definierten Ablauf. Die acht Nachrichtenpaare der Vertragsansicht bleiben unverändert. Die Nummerierung in der erweiterten Folge ist eigenständig.

[Wiederanlauf prüfen](ENTERPRISE_RECOVERY.md) vergleicht dieselben 18 Antworten mit separat vorgelegten Zuständen vor und nach der Unterbrechung. Die zweite Datei ist ein Testformat. Der REST-Vertrag 1.0.0 und seine fünf Pfade bleiben unverändert.

Der [E7-Ereignisvertrag](ALM_EVENTS.md) verwendet die Angaben des historischen Exports als Bezug für synthetische ALM-Meldungen. Die Entscheidung bleibt beim Import `imp-041` in Version 8. Dieser Vergleich ergänzt weder REST-Pfade noch Freigaberechte.

`npm run check:contract` führt die Einzel-, Folge- und Wiederanlauftests sowie die E7-Ereignistests aus. `npm test` enthält dieselben Fälle. Für die [Browserprüfung](../e2e/enterprise-contract.spec.ts) nach dem Build `npm run e2e -- e2e/enterprise-contract.spec.ts` ausführen. Optional liest `python3 scripts/check-openapi.py` dieselbe Datei mit FastAPI und jsonschema nochmals unabhängig von Zod. Die Python-Pakete gehören nur zu dieser Gegenprobe.

Die Tests verwenden vorgegebene Identitäts- und Prüfergebnisse. Sie prüfen das erwartete Verhalten anhand synthetischer Nachrichten. Ausstehend sind ein Abgleich mit tatsächlichen Betreiberantworten, echte Belege pro freigegebenem Signaturprofil, dauerhafte Transaktionen unter Ausfall, Mandantentrennung an zwei Standorten und eine Rücksicherung im Betreiberumfeld. Bis dahin bleibt die [E6-Betriebsabnahme](PRODUCT_ROADMAP.md) offen.

# E8 · Abnahmebogen für die Pilotübergabe

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=en) · [Leere Vorlage](../examples/e8/pilot-handoff-template.json) · [Vollständiges Beispiel](../examples/e8/pilot-handoff.json) · [Betreiberpilot](OEM_PILOT.md)

**Sechs geprüfte Pflichtpunkte und trotzdem ein Stopp?** Öffne **Offene Abweichung**. Beim Pilotende fehlte zunächst die vollständige Rückgabebestätigung. Der aktuelle Beleg ist vorhanden. Im Abweichungsregister fehlt jedoch der dokumentierte Abschluss mit `FIX-01`. Die Anzeige bleibt bei 6/6. `DEVIATION` sperrt die Übergabe, bis der Abschluss dem richtigen Vorgang zugeordnet ist.

Dieser lesende Vorversuch nutzt ausschließlich das synthetische Profil `orion-handoff/1`. Er folgt `CR-291` v3 im Projekt `OrionCold` des Mandanten `DEMO-EU` von `Serie_01` bis `Winter_02` am Build `BLD-291`. Das führende Kundensystem wird niemals angesprochen. Die Rolle im Bogen bezeichnet eine Zuständigkeit im Beispiel. Sie bestätigt keine Identität.

Die [geführte Übung](GUIDED_TRACE.md) zeigt in Schritt 7 den vollständigen Beispielfall und den weiter offenen Prüfbedarf an B und C.

## Einen Bogen ausfüllen

1. **Bogen ausfüllen** öffnet einen persönlichen Entwurf im Tab. Die sechs Prüfungen und die Abweichung sind zunächst offen. Klappe einen Pflichtpunkt auf, um Einsatzgrenze, Zuständigkeit, Version und erwarteten Beleg zu sehen.
2. **Beleg zuordnen** stellt den vorgesehenen Übungsbeleg bereit. Vergleiche ihn mit der Vorgabe und markiere den Punkt als **Geprüft**. Entfernen eines Belegs setzt den Status zurück.
3. Unter **Rücksicherung** den Lauf `DR-01` wählen. Öffne **Zeitpunkte im Übungslauf**, vergleiche Zeiten und beide Prüfsummen und bestätige den Punkt. Der Wechsel zu einem anderen Lauf verlangt eine neue Prüfung dieses Punkts.
4. Unter **Abweichung** den Ersatzbeleg `RETURN-02` mit `OBS-01` abgleichen und den Abschluss über **Abweichung mit FIX-01 schließen** eintragen. Im vollständigen Übungsfall stehen jetzt sechs erfüllte Punkte und null Befunde.
5. Mit **Bogen speichern** die Eingabe und mit **Prüfbericht speichern** die Auswertung sichern. Ein Sprachwechsel oder der Blick in ein Beispiel erhält den Entwurf. Nach dem Neuladen oder Schließen des Tabs ist er weg. **JSON öffnen** prüft eine gespeicherte Eingabe schreibgeschützt. Sie ersetzt den Entwurf nicht.

## Rückgabe an eine zweite Sitzung

Unter **Rückgabe an eine zweite Sitzung** mit **Pilotarchiv speichern** die gesamte synthetische Akte und mit **Prüfwert speichern** den Vergleichswert sichern. Die Schaltflächen beziehen sich auf den aktuell ausgewählten Bogen. Wechselt der Lauf, beide Dateien erneut sichern. **Pilotarchiv prüfen** öffnet die [Empfangsansicht](PILOT_ARCHIVE.md) in einem eigenen Tab. Dort das gespeicherte Archiv auswählen. Der Tab beginnt mit dem mitgelieferten Beispiel. Ein offener Vorgang bleibt auch nach dem Export sichtbar.

## Wer prüft was?

| Punkt | Zuständigkeit | Einsatzgrenze und Beleg |
| --- | --- | --- |
| `ORDER` | Kalibrierung | [Auftrag und Änderungsnachweis](CHANGE_TRACE.md) · `CR-291` v3, Originalbytes der archivierten Belegkette |
| `KIT` | Qualitätssicherung | [Qualifizierungsvorlagen](QUALIFICATION_KIT.md) · `KIT-291` v1, sieben reproduzierte Prüfpaare am selben Auftrag |
| `DATA` | Datenverantwortliche | `DATA-01` v2, synthetische Daten lokal lesen und exportieren, keine Rückbuchung |
| `TERMS` | Pilotleitung | `TERMS-01` v1, 14 Tage Übungsdauer mit Eskalation an den Betrieb, keine Erteilung von Nutzungsrechten |
| `RESTORE` | Betrieb | Externe Sicherung in der Übung, Zeitpunkte und Inhalt des ausgewählten Laufs `DR-01` bis `DR-06` |
| `EXIT` | Datenverwaltung | `EXIT-01` v2, Export beider Quellen, Rückgabebestätigung und geprobtes Ende von Zugriff und Arbeitskopien |

Das Register führt `OBS-01` zum Pflichtpunkt `EXIT`. Das Entfernen, Verdoppeln oder Umbuchen des Eintrags sperrt die Auswertung. Der Status `resolved` genügt nur zusammen mit `FIX-01` in der richtigen Version und mit der richtigen Prüfsumme. Ein zusätzlicher oder offener Vorgang sperrt auch bei sechs passenden Pflichtpunkten.

## Wann ist der Wiederanlauf rechtzeitig?

Die Zielwerte sind frei gewählte Übungswerte. Im Betreiberpilot sind sie vor dem Versuch zu vereinbaren. Beide Grenzen gelten einschließlich der letzten Sekunde. Die [synthetischen Beobachtungen](../examples/e8/handoff-records.json) verwenden Sekunden relativ zum Beginn des Laufs.

- **RTO** ist hier die Grenze für die Zeit vom Ausfall bis zum Abschluss der Prüfung. `verified − outage` muss höchstens 1.800 Sekunden betragen. Das Ende der Rücksicherung allein genügt nicht.
- **RPO** ist hier die Grenze für das Alter des wiederherstellbaren Stands beim Ausfall. `outage − point` muss höchstens 300 Sekunden betragen. Der Abstand beschreibt keine gezählte Menge verlorener Änderungen.
- **Inhalt** wird getrennt geprüft. Die Prüfsummen des wiederhergestellten Änderungsnachweises und der Qualifizierungsvorlagen müssen beide mit den archivierten Quellen übereinstimmen.

| Lauf | Wiederanlauf | Alter des Stands | Ergebnis bei sonst vollständigem Bogen |
| --- | ---: | ---: | --- |
| DR-01 | 1.080 s | 120 s | Vollständig |
| DR-02 | 1.800 s | 300 s | Beide Grenzen eingehalten |
| DR-03 | 1.801 s | 300 s | Stopp `RTO` |
| DR-04 | 1.800 s | 301 s | Stopp `RPO` |
| DR-05 | 1.080 s | 120 s | Stopp `IMAGE` beim Änderungsnachweis, Vorlagen unverändert |
| DR-06 | 1.801 s | 301 s | Beide Stopps im Entwurf unter **Befunde** |

`DR-03` schließt die Wiederherstellung bei 1.711 Sekunden ab. Die Prüfung benötigt weitere 90 Sekunden. Der Stand ist damit eine Sekunde zu spät. Eine geänderte Zielzeit im Bogen erzeugt zusätzlich `TARGET`. Bei einem fehlenden oder vertauschten Laufbeleg gibt der Prüfer keine gemessenen Zeiten aus.

## Reproduzierbar prüfen

[Prüfplan](../contracts/e8/handoff-plan.json) · [JSON-Schema](../contracts/e8/pilot-handoff.schema.json) · [TypeScript](../contracts/e8/pilot-handoff.ts) · [Python](../scripts/check-handoff.py) · [Vertragstests](../tests/pilot-handoff.test.ts) · [Browserfälle](../e2e/pilot-handoff.spec.ts)

Node ab Version 24 und die installierten Projektabhängigkeiten genügen für die CLI. Der getrennte Python-Leser benötigt `jsonschema`. Die letzte Zeile ist eine Gegenprobe.

```sh
npm run --silent check:handoff -- examples/e8/pilot-handoff.json
npm run check:contract
python3 scripts/check-handoff.py
npm run --silent check:handoff -- examples/e8/pilot-handoff-template.json
```

| Exitcode | Aussage |
| --- | --- |
| `0` | `ok=true`, vollständige Übungsakte |
| `1` | Ungültiger Aufruf, Dateifehler, Größenlimit, unzulässige Eingabe oder technischer CLI-Fehler |
| `2` | Fachlicher Stopp oder fehlgeschlagene interne Referenzprüfung |

`complete` zählt passende Pflichtpunkte. Für den Gesamtbefund gilt `ok`. `findings` nennt die erkannten Ursachen einschließlich etwaiger gleichzeitiger Überschreitungen. `issue` enthält den ersten Stopp. Der Bericht ist über `inputSha256` an die genauen Eingabebytes gebunden. Die Eingabe ist auf 256 KiB begrenzt. Doppelte JSON-Schlüssel, nicht vorgesehene Felder und eingetragene Freigaben scheitern vor der fachlichen Prüfung.

Für Auftrag und Vorlagen gilt SHA-256 über die Originalbytes der [Auftragsdatei](../examples/e7/cold/trace.json) und der [Vorlagendatei](../examples/e7/qualification-kit.json). Für jeden weiteren Beleg gilt SHA-256 über die kanonische Darstellung von `{context, record}`. Dabei werden Objektschlüssel sortiert, die Reihenfolge von Listen bleibt erhalten. Der Plan ist separat im Prüfer fixiert. Der Python-Leser rekonstruiert die Zuordnungen und Zeitgrenzen für die mitgelieferten Beispiele. Browser und CLI teilen sich den TypeScript-Prüfer.

## Grenze des Nachweises

`purpose` lautet `rehearsal-only`. `operatingApproval`, `license` und `independentSignature` bleiben immer `null`. Die voreingestellten Laufzeiten und Belege sind keine Messungen an einem Serversystem. Das lokale Auswählen eines anderen Übungslaufs erzeugt keinen Nachweis über den tatsächlichen Betriebsverlauf. Der Bogen stößt weder Installation noch Wiederherstellung, Datenrückgabe oder Löschung an. Echte Belege, Vertragsprüfung, unabhängige Unterschriften und [Betriebsabnahme](PRODUCT_ROADMAP.md#e8--pilot--und-lizenzpaket) verbleiben beim Betreiber.

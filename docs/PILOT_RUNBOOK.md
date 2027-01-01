# P4.34 · Störung und Rücknahme am Auftrag CR-291

[Übung öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&runbook=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&runbook=1&lang=en) · [Referenzprotokoll](../examples/e8/pilot-runbook.json) · [Prüfplan](../contracts/e8/runbook-plan.json) · [Format](../contracts/e8/pilot-runbook.schema.json)

**Was passiert, wenn der Betrieb eine Sekunde zu spät informiert wird?** Unter **Pilot & Nachweise → Störung und Rücknahme** den Fall **Eskalation verspätet** wählen. Der Starttest des simulierten Updates ist fehlgeschlagen. Die Rückkehr zur vorherigen Version dauert 1.080 Sekunden und liegt innerhalb des Ziels. Trotzdem sperrt `ESCALATION_LATE` den Abschluss. Den Regler fokussieren und die linke Pfeiltaste drücken. Bei 180 Sekunden ist die Eskalation noch fristgerecht. Die rechte Pfeiltaste stellt den Fehler wieder her.

## Wer handelt wann?

Die Übung `INC-291` gehört zu `DEMO-EU / OrionCold`, Auftrag `CR-291` Version 3, `Serie_01 → Winter_02` und Build `BLD-291`. Das Update betrifft die simulierte Werkzeugversion. Die Kalibrierung und die Fahrzeugstände bleiben unverändert. Alle Zeiten sind vorgegebene Sekunden auf derselben Übungsuhr.

| Ereignis | Zuständigkeit | Uhr | Ab Startfehler | Nachweis |
| --- | --- | ---: | ---: | --- |
| Sicherung | Betrieb · OPS | 3.480 | −120 s | Externer Sicherungspunkt aus `DR-01`, Werkzeug `0.1.0`, Auftrag und Qualifizierungspaket |
| Starttest fehlgeschlagen | Betrieb · OPS | 3.600 | 0 s | Der Kandidat `0.1.1-rc.1` erreicht den Startzustand nicht |
| Versuch stoppen | Kalibrierung · CAL | 3.645 | +45 s | Stopp innerhalb von 60 s |
| An Betrieb eskalieren | Pilotleitung · PILOT-LEAD → OPS | 3.720 | +120 s | Meldung innerhalb von 180 s ab Startfehler |
| Vorversion wiederherstellen | Betrieb · OPS | 4.590 | +990 s | Wiederhergestellte Version `0.1.0` |
| Rückkehr nachprüfen | Qualitätssicherung · QA | 4.680 | +1.080 s | Version und beide Belege erneut abgeglichen |

Die Grenzen von 60 und 180 Sekunden sind für diese Übung angesetzte Werte. Der [Übergabeplan](../contracts/e8/handoff-plan.json) gibt maximal 1.800 Sekunden bis zur **geprüften** Wiederherstellung (RTO) und 300 Sekunden Datenalter am Ausfallzeitpunkt (RPO) vor. Der Stopp setzt keine Uhr zurück. Die 90 Sekunden zwischen Wiederherstellung und Nachprüfung zählen zum Wiederanlauf. Das Datenalter beträgt 120 Sekunden. Gleichheit ist an den Fristgrenzen erlaubt. Vier Zeitpunkte sind zusätzlich an [DR-01](../examples/e8/handoff-records.json) gebunden. Auch eine erfundene schnellere Rückkehr scheitert.

## Zwei Sitzungen, derselbe Befund

1. Im ersten Browser die Eskalationszeit einstellen oder einen der acht Fälle wählen. **Belege vor und nach der Rücknahme** öffnen. Auftrag, Werkzeugversion, Zeitpunkt und Prüfsummen vergleichen. Ein kopierter Beleg aus der Sicherung genügt für die Nachprüfung nicht.
2. **Protokoll speichern** und **Bericht speichern** wählen. Das Protokoll enthält das vollständige [Pilotarchiv](PILOT_ARCHIVE.md) als UTF-8-Text. Den erwarteten Bericht zum Vergleich getrennt aufbewahren.
3. Im zweiten Browserprofil die Anwendung einmal laden und die Offline-Installation abwarten. Die Übung öffnen und mit **Protokoll öffnen** die Datei `pilot-runbook.json` wählen. Dafür ist kein lokales Projekt erforderlich. DE und EN verwenden dieselben Belege und Zeitwerte.
4. Den neu gespeicherten Bericht mit dem ersten vergleichen. Beide Sitzungen müssen bei identischen Protokollbytes denselben Bericht liefern. Bei einem gesperrten Fall müssen auch Fehlercode und gegebenenfalls Schrittnummer übereinstimmen. Änderungen am Regler erzeugen ein neues Beispiel.

Die öffentliche Ansicht akzeptiert nur bytegleiche Ausgaben des aktuellen Übungskatalogs einschließlich der ganzen Reglerwerte von 60 bis 240 Sekunden. Eigene Archive, Kundendaten und bearbeitete Dateien sind ausgeschlossen. Die Anwendung lädt die Eingabe nicht hoch. Ein fehlgeschlagener Import entfernt den vorherigen Befund und die Downloadaktionen. Das Referenzarchiv im Kopfbereich öffnet immer die unveränderte Lieferung.

## Gegenproben

| Fall | Erste Sperre | Bedeutung |
| --- | --- | --- |
| Eskalation verspätet | `ESCALATION_LATE` · 4 | 181 s ab Fehler |
| Stopp verspätet | `STOP_LATE` · 3 | 61 s ab Fehler |
| Zuständigkeit fehlt | `OWNER` · 3 | Der Stopp hat keinen Verantwortlichen |
| Zeitpunkte vertauscht | `TIME` · 4 | Eskalation vor dem Stopp |
| Falsche Version | `VERSION` · 5 | Der Kandidat ist weiterhin gemeldet |
| Alter Beleg kopiert | `EVIDENCE` · 6 | Der Beleg gehört zur Sicherung |
| Archiv gesperrt | `BLOCKED` | `OBS-01` ist offen, obwohl das Verzeichnis stimmt |

## Lokal nachprüfen

```sh
npm run --silent check:runbook -- examples/e8/pilot-runbook.json
npx vitest run tests/pilot-runbook.test.ts
npm run build
npm run e2e -- e2e/pilot-runbook.spec.ts
```

Die [CLI](../scripts/check-runbook.mjs) liest genau eine Datei bis 256 KiB. Sie verwendet denselben [fachlichen Prüfer](../contracts/e8/pilot-runbook.ts) wie der Browser. Sie erlaubt zusätzliche synthetische Gegenproben innerhalb des Prüfprofils. Unbekannte Felder, doppelte JSON-Schlüssel, ungültiges UTF-8 und gerundete Zeitwerte scheitern. Die CLI schreibt einen kompakten JSON-Bericht. Der Browser formatiert denselben Inhalt mit Einrückungen.

| Exitcode | Bedeutung |
| ---: | --- |
| 0 | Alle sechs Schritte und Belege stimmen |
| 1 | Aufruf, Datei, Größenlimit, Eingabeformat oder Start der Prüfung fehlerhaft |
| 2 | Fachliche Sperre oder nicht wiederholbare Prüfung |

Ein [zweiter Leser](../scripts/check-runbook.py) benötigt Python ab 3.10 und `jsonschema`. Er prüft ausschließlich die veröffentlichte Referenz. Dafür rekonstruiert er zunächst das Archiv mit [check-archive.py](../scripts/check-archive.py) und berechnet anschließend die Zeitabstände und den Bericht unabhängig von TypeScript.

```sh
python3 scripts/check-runbook.py > /tmp/incident-python.json
npm run --silent check:runbook -- examples/e8/pilot-runbook.json > /tmp/incident-node.json
cmp /tmp/incident-python.json /tmp/incident-node.json
```

**Grenze der Aussage.** Die Probe spielt eine vorgegebene Ereignisfolge nach. Es wird kein Dienst aktualisiert, keine Sicherung eingespielt und keine Person authentisiert. Eine andere, ebenfalls fristgerechte Eingabe kann einen anderen gültigen Übungsverlauf beschreiben. Der getrennte Vergleich von `inputSha256` erkennt einen Austausch gegenüber dem erwarteten Bericht. Die Prüfsummen bestätigen keine Urheberschaft. `operatingApproval`, `license` und `independentSignature` bleiben immer `null`. Die [Betriebsabnahme beim Betreiber](OEM_PILOT.md) bleibt offen.

# E8 · Rückgabe und Prüfung des Pilotarchivs

[Empfang auf Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=de) · [Review in English](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=en) · [Abnahmebogen](PILOT_HANDOFF.md) · [Beispielarchiv](../examples/e8/pilot-archive.json) · [Vergleichswert](../examples/e8/pilot-archive.sha256)

Die [geführte Übung](GUIDED_TRACE.md) zeigt in Schritt 8 das mitgelieferte Archiv. In der Empfangsansicht kannst du zusätzlich eine zurückgegebene Datei und den separat erhaltenen Prüfwert einlesen.

**Kann ein zweites Team den Befund ohne das Projekt des ersten Teams wiederholen?** Das Beispiel folgt `CR-291` v3 im Projekt `DEMO-EU/OrionCold` von `Serie_01` bis `Winter_02` am Build `BLD-291`. Die zweite Sitzung prüft die gelieferten Dateien, wiederholt die Auswertung und vergleicht den neuen Bericht bytegenau mit dem gespeicherten Bericht.

## Den Unterschied in einer Minute sehen

Wähle in der Empfangsansicht nacheinander die folgenden Datensätze. Entferne einen zuvor geladenen Prüfwert, wenn du die unterschiedlichen Beispiele untersuchen willst.

| Datensatz | Beobachtung | Schluss für die Übergabe |
| --- | --- | --- |
| Vollständige Rückgabe | 12/12 Dateien, 7/7 Prüfpaare, 6/6 Pflichtpunkte. `DR-01` benötigte 1.080 Sekunden, sein Sicherungspunkt lag 120 Sekunden vor dem Ausfall. | Der synthetische Befund lässt sich reproduzieren. |
| Offene Abweichung | Die drei Zähler bleiben vollständig. Für `OBS-01` fehlt der Abschluss mit `FIX-01`. | `BLOCKED` mit `DEVIATION`. Der Bogen bleibt gesperrt. |
| Fehlende Datei | `engine.a2l` fehlt. | `MISSING` |
| Doppelte Datei | `winter.cdfx` kommt zweimal vor. | `DUPLICATE` |
| Zusätzliche Datei | Ein dreizehnter Eintrag steht außerhalb des Plans. | `EXTRA` |
| Fremder Beleg | In `handoff-records.json` wurde das Projekt ausgetauscht, anschließend das Verzeichnis neu berechnet. | `SOURCE`. Der Beleg weicht von der festen Referenz ab. |
| Veränderter Prüfbericht | Im Bericht steht eine Sekunde mehr. Verzeichnis und Dateiprüfsumme passen zum veränderten Bericht. | `REPORT`. Die erneute Berechnung ergibt einen anderen Bericht. |

## Eigene Rückgabe in zwei Sitzungen

1. **Senden.** Öffne den [Abnahmebogen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=de) und wähle **Beide Grenzwerte erreicht** (`DR-02`). Sichere mit **Prüfbericht speichern**, **Pilotarchiv speichern** und **Prüfwert speichern** die drei Dateien desselben Stands. Bei einem gesperrten Stand tragen Archiv und Prüfwert den Zusatz `-blocked`.
2. **Übergeben.** Das zweite Team erhält die JSON-Datei des Archivs. Den erwarteten SHA-256-Wert über einen getrennten, vertrauenswürdigen Weg übermitteln. Den ersten Bericht für den späteren Vergleich aufbewahren.
3. **Empfangen.** In einem frischen Browserprofil die [Empfangsansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=de) laden. Zum Offline-Test die Anwendung zuerst vollständig laden und anschließend die Netzwerkverbindung trennen. Die Ansicht zeigt zunächst den mitgelieferten Lauf `DR-01`. Über **Archiv öffnen** die übergebene JSON-Datei auswählen. Jetzt muss `DR-02` mit 1.800 Sekunden RTO und 300 Sekunden RPO erscheinen.
4. **Zuordnen.** Über **Prüfwert laden** die separat erhaltene `.sha256`-Datei auswählen. **Stimmt überein** bezieht sich auf das gesamte Archiv einschließlich Formatierung. Ohne Datei bleibt der Vergleich als **Nicht verglichen** ausgewiesen. Beim Wechsel des Archivs bleibt ein geladener Prüfwert aktiv, bis du ihn ersetzt oder über **Prüfwert entfernen** zurücksetzt.
5. **Vergleichen.** Über **Wiederholten Befund speichern** den rekonstruierten Übergabebericht sichern und mit dem ersten Bericht vergleichen. **Prüfprotokoll speichern** erzeugt zusätzlich das Ergebnis der Archivprüfung mit den ermittelten Dateigrößen und Prüfsummen sowie einer gegebenenfalls reproduzierten Sperre. Stoppt bereits die Dateiprüfung, erscheint der Grund direkt in der Ansicht.

**Gegenprobe.** Wechsle bei geladenem Prüfwert für `DR-02` auf **Vollständige Rückgabe**. Beide Läufe liegen innerhalb der Ziele und betreffen denselben Auftrag. Der Stopp `RECEIPT` zeigt, dass die zweite Datei zu einer anderen Lieferung gehört. Wer Archiv und Prüfwert gemeinsam ersetzen kann, kann diesen Vergleich neu herstellen. Die Herkunft des Vergleichswerts ist deshalb separat zu klären.

## Was enthält das Archiv?

Das Profil `orion-archive/1` legt zwölf UTF-8-Texte in einer einzigen JSON-Datei ab. Die Reihenfolge ist vorgegeben. Die Anwendung entpackt keine Pfade und liest keine Nachbarverzeichnisse.

| Position | Dateinamen | Bindung |
| --- | --- | --- |
| 1–6 | `trace.json`, `controller.txt`, `engine.a2l`, `winter.cdfx`, `return.cdfx`, `change-plan.json` | [Auftrag, synthetischer Build, A2L und beide Austauschdateien](CHANGE_TRACE.md) |
| 7–8 | `qualification-kit.json`, `qualification-plan.json` | [Sieben Prüfpaare und zugehörige Vorgaben](QUALIFICATION_KIT.md) |
| 9–10 | `handoff-plan.json`, `handoff-records.json` | [Pflichtpunkte, Belege und sechs simulierte Sicherungsläufe](PILOT_HANDOFF.md) |
| 11 | `pilot-handoff.json` | Originalbytes des ausgewählten synthetischen Bogens |
| 12 | `pilot-handoff-report.json` | Aus genau diesen Bogenbytes berechneter Übergabebericht |

Der [Prüfplan](../contracts/e8/archive-plan.json) liegt außerhalb des Archivs. Sein im Prüfer festgelegter SHA-256-Wert bindet Kontext, Namen, Reihenfolge und die zehn festen Quellen. Das [JSON-Schema](../contracts/e8/pilot-archive.schema.json) beschreibt die äußere Struktur. Die fachlichen Bedingungen prüft der [Leser](../contracts/e8/pilot-archive.ts).

- Die gesamte JSON-Datei ist auf 256 KiB begrenzt. Jeder Eintrag enthält `name` und `text`. Für `size` und `sha256` zählen die ursprünglichen UTF-8-Bytes des Textes einschließlich Zeilenenden. Beide Listen müssen vollständig und gleich geordnet sein.
- `manifestSha256` bindet die Liste aus `name`, `size` und `sha256`. Für die kanonische Darstellung von Plan und Verzeichnis werden Objektschlüssel sortiert. Die Listenreihenfolge bleibt erhalten.
- Der Bogen darf nur die vorgesehenen Rollen, Belege und Varianten des Übungsprofils verwenden. Der Prüfer wiederholt Auftrag, Qualifizierungspaket und Übergabebogen aus den gelieferten Dateien. Für den Bericht gelten Version 1, zwei Leerzeichen Einrückung und ein abschließendes LF.
- Der optionale Prüfwert besteht aus genau 64 kleinen Hexadezimalzeichen mit optionalem LF oder CRLF. Beim erfolgreichen Vergleich ist `receiptMatched` gleich `true`, ohne Vorgabe gleich `null`. Ein abweichender Wert stoppt vor der inhaltlichen Auswertung.

## Kommandozeile

Im Projektverzeichnis mit installierten Abhängigkeiten ausführen. `--silent` hält die JSON-Ausgabe frei von npm-Überschriften. Für die Umleitung einen neuen Dateinamen verwenden.

```sh
npm run --silent export:archive -- examples/e8/pilot-handoff.json > rueckgabe.json
cmp rueckgabe.json examples/e8/pilot-archive.json
npm run --silent check:archive -- rueckgabe.json examples/e8/pilot-archive.sha256
npm run --silent check:archive -- rueckgabe.json
```

`export:archive` schreibt das Archiv auf die Standardausgabe. Exitcode 0 belegt einen erfolgreichen Export, auch bei einer dokumentierten Sperre. Bei einem Fehler endet der Export mit 1 und einer Meldung auf der Fehlerausgabe. `check:archive` schreibt das Prüfprotokoll als JSON.

| Exitcode der Prüfung | Bedeutung |
| --- | --- |
| 0 | Inhalt und wiederholter Befund passen. Ein mitgelieferter Prüfwert stimmt überein. |
| 1 | Aufruf, Dateizugriff, Größenlimit, Eingabeformat oder Ausführung fehlerhaft |
| 2 | Inhaltlicher Stopp, abweichender Prüfwert oder reproduzierte Sperre. `issue.code` und bei `BLOCKED` zusätzlich `handoff.findings` lesen. |

Browser und CLI verwenden denselben Prüfcode. Der [zweite Leser](../scripts/check-archive.py) prüft mit Python ab 3.10 und `jsonschema` das veröffentlichte vollständige Beispiel gegen die Quelldateien und rekonstruiert dessen Bericht ohne TypeScript.

```sh
python3 scripts/check-archive.py
npm run check:contract
```

## Grenzen

Nur die synthetischen Beispieldaten verwenden. Die Prüfung benötigt weder eine Projektdatenbank noch eine Anmeldung und überträgt die geöffneten Inhalte nicht an einen Dienst. Heruntergeladene Dateien bleiben außerhalb des Tabs. Ein erfolgreicher Vergleich erteilt keine Betriebsfreigabe, Lizenz oder unabhängige Unterschrift. Die Prüfung echter Originale, Empfangsbestätigung, Aufbewahrung und Löschung bleiben Aufgaben des [Betreibers](OEM_PILOT.md).

[Prüfergebnisse](VALIDATION.md) · [Vertragstests](../tests/pilot-archive.test.ts) · [Browsertests](../e2e/pilot-archive.spec.ts)

## Mit dem Archiv eine Störung nachspielen

Die [Übung P4.34](PILOT_RUNBOOK.md) verwendet die vollständige Lieferung für `DR-01`. Die Ereignisse und das Archiv reisen in einer Datei. Das Beispiel `DR-02` ist als eigenständige Lieferung zulässig, gehört aber nicht zu `INC-291`. Eine offene Abweichung im enthaltenen Bogen sperrt auch den Abschluss der Störungsübung.

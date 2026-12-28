# E7 · Sechs Prüffallpaare für den Pilotversuch

[Übung auf Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&pilot=1&lang=de) · [English exercise](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&pilot=1&lang=en) · [Referenzfall](CHANGE_TRACE.md) · [Prüfprotokoll](VALIDATION.md)

**Ziel für die Teams** ist eine nachvollziehbare Antwort auf zwei Fragen. Welche Fahrzeuge nutzen die angegebene ECM-Revision und den zugehörigen Prüfstandsbericht? Darf dieser Beleg am Stichtag verwendet werden?

## Durchführung ohne Vorwissen über die Lösungen

1. Zwei getrennte Browser-Tabs oder Geräte verwenden. Die Teams einigen sich auf einen gemeinsamen, für diese Übung eindeutigen Versuchscode. Das erste Zeichen muss ein Buchstabe oder eine Ziffer sein. Insgesamt sind 3 bis 24 Zeichen aus `A–Z`, `0–9`, `-` und `_` zulässig. Keine Namen oder Kundenkennungen eintragen.
2. **Team Nord** oder **Team Süd** wählen und **Ersten Fall öffnen**. Die Zahlen in der Übersicht geben Positionen im Ablauf an. Die Teams sehen dieselben Fälle an verschiedenen Positionen.
3. **Archiv** und **Rückmeldung** vergleichen. In der Einzelansicht zwischen beiden Quellen wechseln. Im Direktvergleich stehen sie nebeneinander. Auch bei gleichen Anzeigewerten auf Softwarestand, Importversion, Projekt, Achsenreihenfolge und Rohwert achten. Ein Widerruf gilt ab dem angegebenen Tag.
4. In der Stückliste alle Fahrzeuge mit passender ECM-Revision **und** passendem Bericht suchen. Den gemeinsamen Fahrzeugstand und die vollständige Fahrzeugmenge angeben, auch wenn der Beleg gesperrt ist. Bei einer Abweichung **Nein** und den Sperrgrund wählen. Wer den Fall nicht beurteilen kann, wählt **Abbrechen** und den Grund.
5. Aufwand eintragen und den Befund oder Abbruch festhalten. Der Eintrag ist damit abgeschlossen. Die Uhr für den nächsten Fall beginnt mit **Nächsten Fall öffnen**.
6. Nach zwölf Einträgen **Teamdatei speichern** und den Download prüfen. Beide Dateien aufbewahren. Über **Zur Startseite** wird der Lauf aus dem Tab entfernt. Unter **Abgaben auswerten** beide Dateien gemeinsam auswählen. Die Reihenfolge der Dateien ist beliebig.
7. Unter **Einzelergebnisse** die Zeilen je Team aufklappen. **Auswertung speichern** liefert alle Einträge mit Sollbefund, Abweichungen und Aufwand als JSON.

Bei einem Neuladen im selben Tab bleiben protokollierte Fälle, Abbrüche und der Startzeitpunkt des offenen Falls in `sessionStorage` erhalten. Unbestätigte Formularwerte neu eintragen. Der Sprachwechsel erhält auch laufende Eingaben. Bei gesperrtem Tabspeicher warnt die Anwendung. Ein geschlossener Tab ist keine verlässliche Ablage. Die Übung greift auf keine Werkstattprojekte zu.

## Versuchsplan und Auswertung

Jeder der sechs synthetischen Aufträge hat eine gültige Kontrolle und eine Abwandlung mit genau einem veränderten Sachverhalt. Der Plan `orion-pilot/1` legt zwölf neutrale Fallkennungen und zwei feste Reihenfolgen fest. Die Positionen eines Paares liegen mindestens vier Plätze auseinander. Pro Fall arbeitet ein Team in der Einzelansicht und das andere im Direktvergleich. Jedes Team prüft in jeder Ansicht drei Kontrollen und drei Gegenfälle.

| Eingang | Ergebnis |
| --- | --- |
| Einzelne, unvollständige oder im Ablauf veränderte Abgabe, falsche Prüfsumme, zweimal dasselbe Team oder unterschiedliche Versuchscodes | Keine Einzelbewertung, keine Lösung und kein Zeitvergleich |
| Zwei gültige Dateien, mindestens ein Fehler oder Abbruch | Alle 24 Zeilen einschließlich der Fehlentscheidungen und des Aufwands bleiben im Bericht. Die Mediane und der Zeitvergleich entfallen. |
| Zwei gültige Dateien mit 24 richtigen Befunden | Beide Mediane und die Differenz in Prozent werden berechnet. Das Erreichen des Übungsziels wird getrennt ausgewiesen. |

Ein richtiges Ergebnis umfasst Fahrzeugstand, exakte Fahrzeugmenge, Entscheidung und Grund. Eine fälschliche Bestätigung eines zu sperrenden Belegs wird zusätzlich gezählt. Pauschales Sperren scheitert an den Kontrollen. Ein Abbruch hat einen Abbruchgrund anstelle einer fachlichen Entscheidung.

**Messung.** Die lokale Uhr läuft vom Öffnen bis zur Bestätigung des Eintrags einschließlich Rückwärtssuche und Wartezeit. Zeiten bei verdecktem oder neu geladenem Tab zählen mit. Eine Wartezeit oberhalb der gemessenen Dauer ist ungültig. Einrichtungszeit vor dem Öffnen separat angeben. Rückfragen und manuelle Übertragungen sind Anzahlen. Die Gesamtsummen bleiben im Bericht nach Team und Ansicht verfügbar.

**Ziel der Übung.** Pro Ansicht gehen alle zwölf Zeiten in den Median ein. Der relative Unterschied ist `100 × (1 − Median Direktvergleich / Median Einzelansicht)`. Die ungerundete Medianzeit im Direktvergleich darf höchstens 70 % der Vergleichszeit betragen. Die Summe der manuellen Übertragungen darf dabei nicht steigen. Ein verfehltes Ziel bleibt im Bericht sichtbar.

## Reproduzieren nach der Übung

Die folgenden Dateien enthalten Lösungen. Die beiden Beispieldateien haben bewusst gesetzte Zeiten und Übertragungszahlen. Sie testen den Grenzwert von genau 30 %. Daraus ergibt sich **keine gemessene Zeitersparnis**.

```sh
npm run --silent check:pilot -- examples/e7/pilot-north.json examples/e7/pilot-south.json
npm run check:contract
python3 scripts/check-pilot.py
```

Der optionale [Python-Prüfer](../scripts/check-pilot.py) benötigt `jsonschema`. Er berechnet die erwarteten Antworten aus den Aufgaben ohne Anwendungscode und prüft zusätzlich die Verteilung und die Beispieldateien. Eigene Teamdateien lassen sich lokal anstelle der beiden Beispielpfade übergeben.

| Exitcode des Befehls `check:pilot` | Bedeutung |
| --- | --- |
| `0` | 24 korrekte Befunde. Das separate Feld `comparison.meetsTarget` kann dennoch `false` sein. |
| `1` | Aufruf, Dateizugriff, Größenlimit, Eingabeprüfung oder Ausführung fehlgeschlagen |
| `2` | Team, Versuchscode oder Versuchsplan unvereinbar oder mindestens ein Fehlbefund oder Abbruch. Nur bei `DECISIONS` liegt ein vollständiger Einzelbericht vor. |

[Aufgaben und Reihenfolgen](../contracts/e7/pilot-tasks.json) · [Getrennte Sollbefunde](../contracts/e7/pilot-key.json) · [Abgabeschema](../contracts/e7/pilot-submission.schema.json) · [Nord](../examples/e7/pilot-north.json) · [Süd](../examples/e7/pilot-south.json) · [Vertragstests](../tests/pilot-cases.test.ts) · [Browserfälle](../e2e/pilot-cases.spec.ts)

## Grenzen des Nachweises

Die Ansicht zeigt die Sollbefunde erst nach zwei passenden Abgaben. Der öffentliche Quellcode, die Sollwertdatei und die Beispiele sind einsehbar. Das Verfahren kann weder geheime Prüfungsaufgaben noch unabhängige Identitäten, authentische Zeiten oder nachträglich unveränderte Selbstauskünfte garantieren.

Die Übung vergleicht zwei Darstellungen synthetischer Kurzfälle in derselben Anwendung. Die Einzelansicht simuliert getrennte Quellen. Für den [Betreiberpilot](OEM_PILOT.md) sind ein reales Referenzverfahren, eigene bisher unbekannte Fälle, separat verwahrte Sollbefunde, freigegebene Originale und eine unabhängige Durchführung und Zeitmessung erforderlich. Reale Daten bleiben in der Betreiberumgebung.

## Von der Teamübung zur Werkzeugbewertung

Über **Qualifizierungsvorlagen** gelangst du auf der Startseite zum [lesenden Referenzfall CR-291](QUALIFICATION_KIT.md). Dort geht es um die Fehlererkennung des Werkzeugs. Die sieben Prüfpaare verwenden eine gemeinsame Positivkontrolle. Sie enthalten keine Zuordnung der zwölf Übungsfälle zu den Sollbefunden und übernehmen keine Teamzeiten.

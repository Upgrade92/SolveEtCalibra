# Arbeitsplatz und Fachansicht

[Arbeitsplatz öffnen](https://upgrade92.github.io/SolveEtCalibra/?lang=de) · [Open workspace](https://upgrade92.github.io/SolveEtCalibra/?lang=en) · [Direkt zum Editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [Prüfbericht](VALIDATION.md)

Oben stehen das aktive Projekt, die Variante, das Steuergerät und die Parameterzahl. Beim ersten Start ist das Beispiel Orion GT geladen. Prüfe diese Angaben, bevor du Werte bearbeitest. Über **Projekte** wählst du eine lokale Kopie. **Import** öffnet die Dateiauswahl und die zugehörigen Prüfungen.

## Drei Wege durch die Werkstatt

### Warum ist eine Variante gesperrt?

1. Wähle im Bereich **Gespeicherte Varianten** die Zeile **Gesperrt**. Die Zahl steht für Varianten im aktiven Projekt. Die Projektübersicht öffnet sich mit dem passenden Statusfilter.
2. Ändere den Filter auf **Alle Varianten** und kehre über **Arbeitsplatz** zurück. **Fortsetzen** behält deine Auswahl im laufenden Tab. Über **Gesperrt** setzt du den Filter erneut.
3. **Offene Aufgaben** zeigt die nicht abgeschlossenen Aufgaben des gesamten Projekts. Dazu zählen offene, laufende, zur Prüfung vorgelegte und eskalierte Aufgaben. Eine Sperre kann auch ohne offene Aufgabe bestehen.
4. Unter **Letzte Aktivitäten** stehen bis zu drei Einträge aus dem Journal. **Audit-Log** öffnet den Verlauf.

### Wie unterbreche ich eine Bearbeitung?

- Wähle **Kalibrierung öffnen** oder **Kalibrieren → Kalibrierdaten**. Die kompakte Seitenleiste der Fachansicht bietet direkten Zugriff auf die Werkzeuge.
- Kehre über **Arbeitsplatz** zurück. Du kannst die Sprache wechseln oder ein Beispiel öffnen. **Fortsetzen** bringt dich zur zuletzt besuchten Fachansicht.
- Der Editor hält die aktuelle Auswahl, den eingegebenen Wert und den Kommentar im Tab, auch bei einem Abstecher in die Projektübersicht. Das gilt für denselben Parameter, dieselbe Variante, Revision und Aufgabe. Speichere vor einem Kontextwechsel, dem Neuladen oder Schließen des Tabs. Ein Entwurf ist keine Sicherung.
- Beim nächsten Start merkt sich der Browser je Projekt den zuletzt geöffneten Bereich, sofern lokale Einstellungen verfügbar sind. Der Direkteinstieg `?view=editor` und bestehende Projektlinks mit `#project=…` öffnen die Fachansicht. Die Sprache wählst du über **DE | EN**.

### Wie führe ich den Pilotfall vor?

Die drei Beispiele starten in einem eigenen Tab. Der Link übernimmt die Sprache und enthält keine lokale Projektkennung.

| Einstieg | Was lässt sich daran zeigen? |
| --- | --- |
| [Winterversuch starten](https://upgrade92.github.io/SolveEtCalibra/?demo=winter&lang=de) | Fünf Steuergeräte zu einem Fahrzeugstand verbinden und das Manifest prüfen. |
| [Änderung verfolgen](CHANGE_TRACE.md) | Vom Auftrag `CR-291` über den Rückimport bis zu den betroffenen Fahrzeugständen gelangen. |
| [Pilotarchiv prüfen](PILOT_ARCHIVE.md) | Die Übergabe anhand des Archivs und eines getrennt erhaltenen Prüfwerts wiederholen. |

Die Beispiele arbeiten mit synthetischen Daten. Das Ergebnis gilt jeweils für die geprüfte Akte. Eine Entscheidung zu deinem geöffneten Projekt entsteht dadurch nicht.

## Weitere Werkzeuge finden

| Bereich | Ziele |
| --- | --- |
| Varianten | Vergleich, Verzweigen und Zusammenführen, Variantenserien, Vorlagen |
| Fahrzeug | Fahrzeugkonfiguration und Komponenten |
| Prüfen & Freigeben | Aufgaben, Prüfung und Audit-Log |
| Pilot & Nachweise | Referenzauftrag, Nachweisindex, Pilotversuch, Qualifizierungsvorlagen, Pilotübergabe und Pilotarchiv |
| Integration & API | API-Vertrag, Antwortfolgen, Wiederanlauf, ALM-Ereignisse und Kalibrierdaten im Rundlauf |
| Lernzentrum | Winterversuch und [vier Videoanleitungen](demos/README.md) mit zweisprachiger Schrittfolge |

**Zugriffsrechte** führt zur lokalen Rollenverwaltung. Die Vertragsansichten unter **Integration & API** veranschaulichen die Schnittstellen ohne Verbindung zu einem Unternehmensdienst.

## Mit der Tastatur

Mit **Tab** erreichst du zuerst **Zum Inhalt**. **Eingabe** überspringt die Navigation. Mit **Tab** und **Umschalt + Tab** bewegst du dich vor und zurück. Auf schmalen Bildschirmen bleibt der Fokus im geöffneten Menü. **Escape** schließt es und führt zur Menütaste zurück. Bei der Auswahl eines Arbeitsbereichs wechselt der Fokus zur Überschrift der neuen Ansicht.

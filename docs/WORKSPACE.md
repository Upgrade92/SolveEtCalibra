# Arbeitsplatz und Fachansicht

[Arbeitsplatz öffnen](https://upgrade92.github.io/SolveEtCalibra/?lang=de) · [Open workspace](https://upgrade92.github.io/SolveEtCalibra/?lang=en) · [Direkt zum Editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [Prüfbericht](VALIDATION.md)

Oben stehen das aktive Projekt, die Variante, das Steuergerät und die Parameterzahl. Beim ersten Start ist das Beispiel Orion GT geladen. Prüfe diese Angaben, bevor du Werte bearbeitest. Über **Projekte** wählst du eine lokale Kopie. **Import** öffnet die Dateiauswahl und die zugehörigen Prüfungen.

## Das neue Beispiel öffnen

Bei einem neuen Browserprofil öffnet sich die aktuelle Fassung von Orion GT. Ein vorhandener Arbeitsstand bleibt unverändert. Wähle **Projekte → Orion GT als Beispiel anlegen**, vergib einen eindeutigen Namen und wähle **Beispiel speichern → In neuem Tab öffnen**. **Kopie anlegen** übernimmt hingegen die tatsächlich gespeicherten Werte und den bisherigen Verlauf.

| Beispiel | Wo finde ich es? | Was lässt sich prüfen? |
| --- | --- | --- |
| 14 Einzelwerte, 6 Lüfterwerte und 12 Drehmomentzellen | **Kalibrieren → Kalibrierdaten**, Variante **Basis** | Eine Zelle in **Kennfeld · TorqueMap** auswählen. 4000 rpm und 100 % entsprechen `TorqueMap[10]` mit 335 Nm. Ein zweiter Klick auf die Kennfeldtaste hebt den Filter auf. |
| Sechs Getriebewerte | Oben **Getriebe · TCM_01** wählen | Schaltpunkte und weitere Parameter des freigegebenen Stands prüfen. |
| Drei laufende und ein abgeschlossener Auftrag | **Prüfen & Freigeben → Aufgaben → Gesamtes Projekt** | `GT-101` ist offen, `GT-102` in Arbeit, `GT-103` zur Prüfung eingereicht und `GT-104` erledigt. Der Arbeitsplatz zählt die ersten drei. |

### Ein Review ablehnen

1. Im unveränderten Beispiel **Basis · ECM_01** wählen. Über **Prüfen & Freigeben → Prüfung** den Hinweis zu `EgrLimit` lesen.
2. Als **Prüfstelle** im Feld **Kommentar** den konkreten Mangel beschreiben und **Review ablehnen** wählen. Datum, Rolle, Begründung und die Kurzkennung des Eintrags erscheinen an der gesperrten Revision. Ein weiteres Bestätigen, Ablehnen oder Freigeben dieses Hashs ist gesperrt.
3. **Korrektur bearbeiten** wählen. Mit Schreibrechten den betroffenen Wert oder die Attribute korrigieren und die Änderung begründen. Das neue Review unter **Prüfung** beurteilt den neuen Hash. Die Freigabe erfordert danach den Kalibrierpiloten und die übrigen Freigabebedingungen.
4. Über **Prüfen & Freigeben → Audit-Log** nach **Review abgelehnt** suchen. Die Entscheidung bleibt auch nach einer späteren Freigabe der Korrektur sichtbar. Eine Aufgabe zurückzugeben oder abzuschließen ändert das Review der Revision nicht.

## Werkstatt durchsuchen

Wähle die Lupe im Kopfbereich oder drücke **Strg + K** beziehungsweise **⌘ + K**. Die Suche ist am Arbeitsplatz und in den Fachansichten verfügbar. Im Dialog siehst du das aktuelle Projekt, die Variante und die xCU. Über **DE | EN** kannst du die Sprache bei laufender Suche umschalten.

1. Suche in **Orion GT → Basis** nach `StartSpeed`, `Startdrehzahl` oder `Cranking speed`. Alle drei führen zum selben Parameter. **Im Editor öffnen** springt auf die richtige Katalogseite.
2. Suche nach `CR-291`. Unter **Synthetische Beispiele** öffnet **Geführte Änderung** die acht Schritte. **Ein Auftrag, zwei Fahrzeugstände** führt direkt zur technischen Prüfung des Referenzfalls. Gibt es im Projekt einen lokalen Auftrag mit diesem Namen, erscheint er gesondert unter **Aufträge**. Ein Journaleintrag dazu steht unter **Nachweise**. Die Treffer sind unabhängig voneinander.
3. Grenze die Suche über die Bereichstasten ein. Pro lokaler Gruppe siehst du zunächst bis zu vier Treffer. Mit **Alle zeigen**, **Weiter** und **Zurück** blätterst du innerhalb der Gruppe.
4. Mit **↑** und **↓** wählst du einen Treffer, mit **Eingabe** öffnest du ihn. Bei genau einem Treffer genügt **Eingabe** im Suchfeld. Bei mehreren setzt die erste Eingabetaste nur den Fokus auf den ersten Treffer. **Escape** schließt die Suche und gibt den Fokus zurück.

| Bereich | Was wird durchsucht? | Was passiert nach der Auswahl? |
| --- | --- | --- |
| Parameter | Aktive Variante, ID, A2L-Titel, Gruppe und Hex-Adresse. Das mitgelieferte Beispiel hat zusätzlich englische Anzeigenamen. | Der Editor zeigt den ausgewählten Parameter. Wenn er bereits in Bearbeitung ist, bleibt der Entwurf sichtbar. |
| Lokale Projekte | ID und Katalogname. Im geöffneten Projekt zusätzlich der Projektname. | Das aktive Projekt führt in die Übersicht. Andere Einträge öffnen im neuen Tab. Der Eintrag allein bestätigt keine erfolgreiche Wiederherstellung. |
| Aufträge | ID, Titel, Gruppe und Variante aller Aufgaben im aktiven Projekt, einschließlich abgeschlossener Aufgaben. | Die Aufgabenliste zeigt den gewählten Auftrag projektweit. Die aktive Variante und die Rolle bleiben erhalten. |
| Nachweise | Lokales Journal, unter anderem Ereignisse, Kommentare, IDs und SHA-256. Gebundene Prüfstandsberichte sind über ihre Kennung und ihren Prüfwert auffindbar. | Der gewählte Beleg wird im Audit-Log aufgeklappt. Auch der Druck bezieht sich auf diesen Hash. Eine geänderte Suchanfrage wechselt wieder zur Volltextsuche. |
| Beispiele | Die festen Einstiege in Winterversuch, geführte Änderung und E6 bis E8 mit deutschen und englischen Titeln sowie ausgewählten Beispiel-IDs. | Das Beispiel im selben Tab übernimmt die Sprache. Es erhält weder die Suchanfrage noch den lokalen Projektverweis. |

**Entwürfe erhalten.** Kehr mit **Zurück zu …** schrittweise zum Ausgangsformular zurück. Das funktioniert auch über mehrere Suchtreffer hinweg. Eine normale Bereichswahl über die Seitenleiste beendet diese Folge. Speichere vor einem Wechsel von Variante, Projekt oder Revision und vor einem Neuladen. Eine Suche speichert keine Entwürfe auf dem Datenträger und ändert keinen Freigabestatus.

## Drei Wege durch die Werkstatt

### Warum ist eine Variante gesperrt?

1. Wähle im Bereich **Gespeicherte Varianten** die Zeile **Gesperrte Varianten**. Die Zahl steht für Varianten im aktiven Projekt. Die Projektübersicht öffnet sich mit dem passenden Statusfilter.
2. Ändere den Filter auf **Alle Varianten** und kehre über **Arbeitsplatz** zurück. **Fortsetzen** behält deine Auswahl im laufenden Tab. Über **Gesperrte Varianten** setzt du den Filter erneut.
3. **Offene Aufgaben** zeigt die nicht abgeschlossenen Aufgaben des gesamten Projekts. Dazu zählen offene, laufende, zur Prüfung vorgelegte und eskalierte Aufgaben. Eine Sperre kann auch ohne offene Aufgabe bestehen.
4. Unter **Letzte Aktivitäten** stehen bis zu drei Einträge aus dem Journal. **Audit-Log** öffnet den Verlauf.

### Wie unterbreche ich eine Bearbeitung?

- Wähle **Kalibrierung öffnen** oder **Kalibrieren → Kalibrierdaten**. Dieselben Gruppen bleiben beim Wechsel in ein Werkzeug erhalten. Die aktive Gruppe öffnet sich automatisch und das aktuelle Ziel ist markiert. Unten stehen nur Quellcode, Lizenz und Drittanbieterhinweise.
- Kehre über **Arbeitsplatz** zurück. Du kannst die Sprache wechseln oder ein Beispiel öffnen. **Fortsetzen** bringt dich zur zuletzt besuchten Fachansicht.
- Der Editor hält die aktuelle Auswahl, den eingegebenen Wert und den Kommentar im Tab, auch bei einem Abstecher in die Projektübersicht. Das gilt für denselben Parameter, dieselbe Variante, Revision und Aufgabe. Speichere vor einem Kontextwechsel, dem Neuladen oder Schließen des Tabs. Ein Entwurf ist keine Sicherung.
- Beim nächsten Start merkt sich der Browser je Projekt den zuletzt geöffneten Bereich, sofern lokale Einstellungen verfügbar sind. Der Direkteinstieg `?view=editor` und bestehende Projektlinks mit `#project=…` öffnen die Fachansicht. Die Sprache wählst du über **DE | EN**.

### Wie führe ich den Pilotfall vor?

Ein gewöhnlicher Klick auf ein Beispiel, eine Prüfung oder das Lernzentrum bleibt im selben Tab. Der Link übernimmt die Sprache, ohne die Projektkennung oder Eingaben mitzunehmen. **Zurück zur Werkstatt** führt direkt zum Entwurf. Mit der Zurück-Taste des Browsers gehst du einen Besuch zurück. Zum parallelen Lesen öffne den Link mit Strg-Klick, ⌘-Klick oder der mittleren Maustaste. Andere Projekte aus der Suche öffnen weiterhin separat. Schließen und Neuladen verwerfen ungespeicherte Eingaben.

| Einstieg | Was lässt sich daran zeigen? |
| --- | --- |
| [Winterversuch starten](https://upgrade92.github.io/SolveEtCalibra/?demo=winter&lang=de) | Fünf Steuergeräte zu einem Fahrzeugstand verbinden und das Manifest prüfen. |
| [Änderung verfolgen](GUIDED_TRACE.md) | Von `CR-291` über den CDFX-Rückimport zu den Fahrzeugen, zum Widerruf und zum Pilotarchiv gelangen. Von B oder C zum Auftrag und zurück springen. |
| [Unabhängige Gegenprüfung](INDEPENDENT_REVIEW.md) | Sollwerte, Werkstatt und Zweitbefund vergleichen. Bei 300 Nm eine falsche Adresse erkennen und zwei Widerrufe getrennt auswerten. |
| [Nachweispaket & Widerruf](EVIDENCE_PACKAGE.md) | Frühere Freigaben ohne Stammprojekt reproduzieren und die Folgen eines späteren Widerrufs für Fahrzeuge, Prüfungen, Aufträge und Freigaben anzeigen. |
| [Pilotarchiv prüfen](PILOT_ARCHIVE.md) | Die Übergabe anhand des Archivs und eines getrennt erhaltenen Prüfwerts wiederholen. |

Die Beispiele arbeiten mit synthetischen Daten. Das Ergebnis gilt jeweils für die geprüfte Akte. Eine Entscheidung zu deinem geöffneten Projekt entsteht dadurch nicht.

## Weitere Werkzeuge finden

| Bereich | Ziele |
| --- | --- |
| Kalibrieren | Kalibrierdaten und Projektübersicht |
| Varianten | Vergleich, Verzweigen & zusammenführen, Variantenserien, Vorlagen |
| Fahrzeug | Fahrzeugkonfiguration und Komponenten |
| Prüfen & Freigeben | Aufgaben, Prüfung und Audit-Log |
| Pilot & Nachweise | Geführte Änderung, [Referenzauftrag](CHANGE_TRACE.md), [Nachweiskette prüfen](EVIDENCE_PLAN.md), [Nachweispaket & Widerruf](EVIDENCE_PACKAGE.md), [Unabhängige Gegenprüfung](INDEPENDENT_REVIEW.md), Nachweisindex, Pilotversuch, Qualifizierungsvorlagen, Pilotübergabe, Pilotarchiv und [Störung und Rücknahme](PILOT_RUNBOOK.md) |
| Integration & API | API-Vertrag, Antwortfolgen, Wiederanlauf, ALM-Ereignisse, Kalibrierdaten im Rundlauf, [Gegenimport prüfen](TOOL_READBACK.md), [Vollabbild abgleichen](IMAGE_READBACK.md) und [Rücklesungen bündeln](READBACK_CORPUS.md) |
| Lernzentrum | [Sechs Folgen und vier Kurzvideos](LEARNING_CENTRE.md) in einem Player mit zweisprachiger Kapitelwahl, Untertiteln und Offline-Speicher |

Unter **Kalibrierdaten → Import** stehen zwei Leseprüfungen bereit. [A2L-Kompatibilität prüfen](A2L_COMPATIBILITY.md) vergleicht das Modul mit einem Sollbestand. [Vollabbild prüfen](PARTIAL_IMAGE.md) zeigt Werte, Fremdbereiche und Lücken in einer HEX- oder S-Record-Datei. Beide erhalten den offenen Bearbeitungsentwurf.

**Zugriffsrechte** führt zur lokalen Rollenverwaltung. Die Vertragsansichten unter **Integration & API** veranschaulichen die Schnittstellen ohne Verbindung zu einem Unternehmensdienst.

## Mit dem Lernzentrum üben

**Lernzentrum öffnen** findest du am Arbeitsplatz, im Menü und in der Suche. [Direkt zum Widerruf in Folge 05](https://upgrade92.github.io/SolveEtCalibra/?learn=05&chapter=withdrawal&lang=de). Der Kapitellink lädt nur die Anleitung. **Video abspielen** und **Offline speichern** laden das gewählte Video auf Wunsch. **DE** und **EN** wechseln auch die Untertitel. Verwende für Übungen, die lokale Projektdaten bearbeiten, ein eigenes Testprofil.

## Mit der Tastatur

Mit **Tab** erreichst du zuerst **Zum Inhalt**. **Eingabe** überspringt die Navigation. Mit **Tab** und **Umschalt + Tab** bewegst du dich vor und zurück. Auf schmalen Bildschirmen bleibt der Fokus im geöffneten Menü. **Escape** schließt es und führt zur Menütaste zurück. Bei der Auswahl eines Arbeitsbereichs wechselt der Fokus zur Überschrift der neuen Ansicht.

Nach einem Parametertreffer gelangst du mit **Tab** zu **Zum ausgewählten Parameter**. **Eingabe** führt im bearbeitbaren Reiter **Wert** zum Rohwert. Bei Leserechten oder einem anderen Reiter erreichst du dessen aktive Taste. Das Feld nennt Kennung, physikalische Grenzen und Einheit. Die Vorschau zeigt sofort, wie sich die Eingabe auswirkt. Für die Statusansage wartet die Anwendung eine kurze Eingabepause ab.

Mit **Umschalt + Tab** gelangst du über die Reiter zu **Zurück zum Seitenanfang**. Drücke **Eingabe** und bei einem Suchsprung nochmals **Umschalt + Tab** für **Zurück zu …**. Ist das Ausgangsfeld noch vorhanden und bedienbar, erhält es den Fokus zurück. Andernfalls liegt der Fokus auf der Seitenüberschrift.

**Escape** blendet einen offenen Sperrhinweis aus. Ein weiteres **Escape** schließt den aktuellen Dialog. Bei **Daten & Datenschutz** im mobilen Menü erreichst du wieder dessen Aufrufer. Ein zweites **Escape** schließt das Menü. Ein laufender gesperrter Import behält seinen Schutz vor vorzeitigem Schließen.

[Schrittfolge zum Nachspielen und geprüfter Umfang](ACCESSIBILITY.md)

# Lernzentrum · Sechs Übungen für die Kalibrierwerkstatt

[Auf Deutsch starten](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) · [English quick start](#english-quick-start) · [Aufnahmen und Tests](demos/README.md) · [Prüfbericht](VALIDATION.md)

Du willst wissen, **warum nach einem Widerruf nur zwei Fahrzeuge erneut geprüft werden müssen**? [Springe zu Folge 05, Minute 1:20](https://upgrade92.github.io/SolveEtCalibra/?learn=05&chapter=withdrawal&lang=de). Vergleiche A, B und C. Gehe von C zurück zu `CR-291` und prüfe zum Schluss, ob `DEC-291` unverändert ist. Dazu reicht die Textanleitung.

## Folge auswählen

Am [Arbeitsplatz](WORKSPACE.md) öffnet **Lernzentrum öffnen** einen eigenen Tab. Auch **Strg + K** oder **⌘ + K** findet das Lernzentrum. Der Entwurf bleibt im ursprünglichen Tab. Zum Fortsetzen dorthin zurückwechseln. Ein neuer Arbeitsplatz-Tab kann eine ungespeicherte Eingabe nicht übernehmen.

| Folge | Kapitel | Dauer | Kontrollpunkt |
| --- | ---: | ---: | --- |
| [01 · Einstieg](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) | 9 | 1:30 | `IdleSpeed` suchen, mit Tab und Eingabe zum Rohwert springen, `842` als offenen Entwurf wiederfinden. |
| [02 · Kalibrierung & Varianten](https://upgrade92.github.io/SolveEtCalibra/?learn=02&lang=de) | 12 | 2:00 | Die Differenz von 100 rpm erklären. Im separaten Übungsprojekt mit 200 Varianten die erste Zeile der Vorschau prüfen. Kein Sammelschreiben auslösen. |
| [03 · Fahrzeugintegration](https://upgrade92.github.io/SolveEtCalibra/?learn=03&lang=de) | 9 | 1:30 | Im Winterversuch `THM_01` ergänzen, Motor und Getriebe vergleichen, Manifest herunterladen und erneut prüfen. |
| [04 · Prüfung & Freigabe](https://upgrade92.github.io/SolveEtCalibra/?learn=04&lang=de) | 12 | 2:00 | Die gesperrte Aktion als Engineer prüfen. Bestätigung und Freigabe getrennt im SUMS-Journal wiederfinden. |
| [05 · Änderungen nachvollziehen](https://upgrade92.github.io/SolveEtCalibra/?learn=05&lang=de) | 15 | 2:30 | Die falsche Rückgabe `winter.cdfx` erkennen. `return.cdfx` prüfen. Nach Widerruf von `BENCH-02` sind B und C betroffen. A verwendet `BENCH-01`. |
| [06 · Pilot & Nachweise](https://upgrade92.github.io/SolveEtCalibra/?learn=06&lang=de) | 12 | 2:00 | Wiederholung beim ALM-Empfang, falsche Einheit und widerrufenen Nachweis erkennen. Bei der Archivprüfung die offene Abweichung mit der vollständigen Rückgabe vergleichen. |

**Selbst ausprobieren** öffnet einen weiteren Tab. Für 01, 02 und 04 führt der Link zur lokalen Werkstatt des Browsers. Verwende ein eigenes Testprofil mit Orion GT, besonders für den Import in Folge 02. Für 03, 05 und 06 führen die Links zum isolierten [Winterversuch](https://upgrade92.github.io/SolveEtCalibra/?demo=winter&lang=de), zur [geführten Änderung](GUIDED_TRACE.md) und zum [Pilotarchiv](PILOT_ARCHIVE.md).

Folge 06 zeigt zuerst die eigenständigen Beispiele [ALM](ALM_EVENTS.md), [Rundlauf](EXCHANGE_ROUNDTRIP.md) und [Nachweisindex](QUALIFICATION_EVIDENCE.md). Diese Dateien gehören nicht zur Akte `CR-291`. Erst der Abschnitt ab [1:00](https://upgrade92.github.io/SolveEtCalibra/?learn=06&chapter=kit&lang=de) behandelt die [Prüfvorlagen](QUALIFICATION_KIT.md), die [Übergabe](PILOT_HANDOFF.md) und die Rückgabe des OrionCold-Beispiels. Die unabhängige Prüfung und die Freigabe für den Betrieb bleiben offen.

## Mit oder ohne Film lernen

1. Wähle eine Folge und ein Kapitel. **Vorheriges Kapitel** und **Nächstes Kapitel** gehen schrittweise durch die Anleitung. Die Adresse enthält das gewählte Kapitel und lässt sich als Lesezeichen speichern.
2. **Video abspielen** beginnt am gewählten Kapitel. Die Aufnahmen zeigen die englische Oberfläche ohne Ton. Die Schaltflächen **DE** und **EN** wechseln Text und Untertitel bei gleicher Zeitposition. Die englischen Hinweise oben im Film bleiben stehen.
3. Ein Klick auf eine Kapitelzeit pausiert den Film dort. Auch das aktuelle Kapitel lässt sich so wiederholen. Die native Wiedergabesteuerung setzt den Film fort. **Video schließen** bringt den Fokus zurück zu **Video abspielen**.
4. Zum Mitnehmen im Browser wähle bei bestehender Verbindung **Offline speichern**. Warte auf **Offline verfügbar** und teste vor der Reise einen Neuladevorgang ohne Netz, nachdem die App vollständig installiert ist. Jede Folge braucht etwa 1,2 bis 2,4 MB. Der Browser kann den Speicher räumen. **Offline-Kopie löschen** entfernt nur diese Folge aus dem Videospeicher.
5. Für einen externen Player wähle nach dem Laden **Video herunterladen** und zusätzlich **Untertitel** in der gewünschten Sprache. Öffne die WebM-Datei mit der passenden WebVTT-Datei. Ein Download auf die Festplatte ist von der Offline-Kopie im Browser unabhängig.

Bei fehlendem Netz, gesperrtem Speicher oder fehlender VP9-Unterstützung bleibt die Schrittfolge nach erfolgreicher Installation lesbar. Eine abweichende Videodatei wird gesperrt. Lösche gegebenenfalls die alte Offline-Kopie und lade die Folge neu. Bei einem falschen Kapitellink wähle die Folge erneut aus der Übersicht.

Die [vier früheren Kurzvideos](https://upgrade92.github.io/SolveEtCalibra/?film=01&lang=de) mit deutscher Oberfläche und 50 zweisprachigen Kapiteln bleiben erreichbar. Alle Übungen verwenden synthetische Daten. Der lokale Rollenwechsel bestätigt keine Identität, die Archivprüfung erteilt keine Freigabe und das Manifest belegt keine Hardwarekompatibilität.

Für die Gegenprobe zu Folge 04 lege über **Projekte → Orion GT als Beispiel anlegen** ein neues Projekt an. Wähle **Prüfen & Freigeben → Prüfung**. Eine begründete Ablehnung der Prüfstelle sperrt den aktuellen Stand. Folge 04 selbst zeigt den Weg zur Freigabe. [Ablauf der Gegenprobe](WORKSPACE.md#ein-review-ablehnen)

## English quick start

[Choose an episode](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=en) or [jump to the withdrawal of BENCH-02](https://upgrade92.github.io/SolveEtCalibra/?learn=05&chapter=withdrawal&lang=en). Compare vehicles A, B and C. Follow C back to the order and check the original decision. Only B and C require another review.

- Select a chapter to read its instructions without loading a video. **Play video** starts at that chapter. Selecting a time pauses playback there. Use the player controls to resume.
- **DE** and **EN** switch the written instructions and subtitle track at the current position. The silent recording always shows the English interface.
- Choose **Save offline** while connected and wait for **Available offline**. Test a reload without a connection once the app has finished installing. **Remove offline copy** removes this episode only. Browser storage can be cleared.
- For an external player, select **Download video** after loading the episode. Select **Subtitles** to save the matching WebVTT file in the current language.
- Keep the original workspace tab open for any unsaved changes. Practice links for 01, 02 and 04 open the local workspace. Use a separate test profile. The other links open synthetic examples.
- Episode 06 opens with separate ALM, exchange and evidence examples. Only the section from [1:00](https://upgrade92.github.io/SolveEtCalibra/?learn=06&chapter=kit&lang=en) covers the OrionCold qualification kit, handoff and archive for `CR-291`. A matching return does not grant operational approval.

[All six episodes in English](../README.en.md#learning-centre--six-episodes-in-11-minutes-30-seconds) · [Four original guides](https://upgrade92.github.io/SolveEtCalibra/?film=01&lang=en)

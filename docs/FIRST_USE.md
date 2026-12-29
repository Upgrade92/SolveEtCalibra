# UX.06 · Erstnutzung beobachten

**Feldprüfung offen · 0 von 5 Erstnutzungen.** Der Ablauf ist technisch erprobt. Es liegen keine Beobachtungen von Fachanwendern vor. Die folgenden Seiten sind für unterschiedliche Personen bestimmt.

| Wer | Deutsch | English |
| --- | --- | --- |
| Teilnehmende | [Arbeitsauftrag öffnen oder drucken](https://upgrade92.github.io/SolveEtCalibra/?first-use=task&lang=de) | [Open or print assignment](https://upgrade92.github.io/SolveEtCalibra/?first-use=task&lang=en) |
| Moderation | [Beobachtung starten](https://upgrade92.github.io/SolveEtCalibra/?first-use=observe&lang=de) | [Observe first use](https://upgrade92.github.io/SolveEtCalibra/?first-use=observe&lang=en) · [Instructions](#moderator-quick-start) |

**Nur den Link zum Arbeitsauftrag weitergeben.** Dieses Dokument und die Moderationsansicht enthalten den Lösungsweg. Beide Ansichten sind öffentlich erreichbar. Die Trennung ist organisatorisch. Die Werkstatt zeichnet keine Teilnehmenden auf. Der [OEM-Pilot](OEM_PILOT.md) hat ein eigenes Prüfverfahren.

## Vor dem Termin

- Fünf Personen mit fachlichem Bezug einplanen, die SolveEtCalibra bisher nicht kennen. Jede Person arbeitet einzeln in einem frischen Testprofil mit den synthetischen Beispielen und derselben App-Version.
- Den [Arbeitsplatz auf Deutsch](https://upgrade92.github.io/SolveEtCalibra/?lang=de) oder [auf Englisch](https://upgrade92.github.io/SolveEtCalibra/?lang=en) öffnen. Den Stand aus dem Quellcode-Link, Browser, Sprache und Eingabeart im lokalen Protokoll festhalten. Gewohnte Hilfsmittel sind erlaubt.
- Nur den folgenden Auftrag aushändigen. Keine Vorführung, vorbereiteten Suchtreffer, geöffneten Lektionen oder Lösungshinweise. Die Person kann jederzeit abbrechen. Keine Namen, Kundenunterlagen oder Aufzeichnungen in das öffentliche Repository übernehmen.

## Auftrag zum Aushändigen

**DE** · Der Prüfstandsbericht `BENCH-02` zum Auftrag `CR-291` wurde widerrufen. Prüfen Sie in der Werkstatt, welche Fahrzeuge jetzt eine weitere Prüfung brauchen. Zeigen Sie bitte an einem betroffenen Fahrzeug, wie Sie den Auftrag und die Änderung wiederfinden. Erklären Sie anhand eines Belegs, was die frühere Entscheidung für den heutigen Stand bedeutet.

**EN** · The bench report `BENCH-02` for work order `CR-291` has been withdrawn. Use the workspace to identify which vehicles now need another review. Starting from an affected vehicle, show how you find the order and the change. Use evidence from the application to explain what the earlier decision means today.

## Beobachtung mit der App

1. **Vorbereiten.** Die Moderation öffnet ein getrenntes Fenster außerhalb des Sichtfelds der Testperson. Zum Üben **Probelauf** verwenden. Für die echte Reihe in einem leeren Tab **Feldbeobachtung** auswählen. Das geht nur bei einem Build mit fester Commit-ID. Vor jeder Sitzung Browser, Eingabeart und Sprache des Auftrags auswählen und die Voraussetzungen bestätigen. Der Sprachumschalter oben betrifft nur die Moderation.
2. **Starten.** Den Auftrag unverändert vorlesen. Die Testperson beginnt am normalen Arbeitsplatz. Am Ende des Vorlesens **Zeitmessung starten**. Keine weiteren Fenster vorgeben. Die Zeit läuft auch beim Sprachwechsel weiter.
3. **Markieren.** **Erster Beleg** genau einmal beim ersten fachlich passenden Nachweis setzen. Jeden **Irrweg**, jede selbst gefundene **Hilfe im Produkt** und jeden fachlichen **Moderationshinweis** getrennt markieren. Bei Rückfragen darf die Moderation den Auftrag wörtlich wiederholen. Wer mehr verrät, setzt eine Zeitmarke für einen Hinweis. Bei ausgeschöpften Zeitmarken weitere Ereignisse separat dokumentieren und keine unvollständige Reihe als bestanden übernehmen.
4. **Stoppen.** Bei der ersten abschließenden Antwort **Antwort erhalten** wählen, sonst **Abbruch erfassen**. Die Moderation bewertet die bis dahin gezeigten Belege. Fehlende Angaben auch bei Abbruch explizit festhalten. Jede falsche Freigabe angeben, selbst wenn sie später korrigiert wird.
5. **Sichern.** Weg, Beleg, Fehler und gegebenenfalls Hilfe samt Wirkung oder Abbruchgrund eintragen. Angaben vor **Sitzung abschließen** gegenlesen. Der abgeschlossene Eintrag bleibt in der Ansicht unverändert. **Protokoll sichern** wählen und den Download prüfen, bevor der Tab geschlossen oder neu geladen wird. Für die nächste Person ein frisches Teilnehmerprofil verwenden. Die Moderation führt dieselbe Reihe mit dem nächsten Kürzel fort.

## Papierbogen und Nachgespräch

Mit dem Ende der Aufgabenstellung starten. Bei der ersten abschließenden Antwort oder beim Abbruch stoppen. Die Zeit bis zum ersten passenden Beleg separat festhalten. Bei Rückfragen den Wortlaut wiederholen. Jede darüber hinausgehende Hilfe mit Zeitpunkt und Wirkung notieren. Selbst gefundene Kapitel, Filme und Hilfetexte getrennt von Eingriffen der Moderation erfassen.

| Kürzel | Zeit bis Beleg / Ende | Gewählter Weg und Irrwege | Hilfe im Produkt / durch Moderation | Befund und Beleg | Fehler oder Abbruch | Selbstständig gelöst | Falsche Freigabe |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | |
| P2 | | | | | | | |
| P3 | | | | | | | |
| P4 | | | | | | | |
| P5 | | | | | | | |

Erst nach Abschluss der Zeitmessung nachfragen, was die Person gesucht hat, an welcher Stelle sie unsicher war und wie sie die Entscheidung überprüft hat. Hat sie das Lernzentrum selbst gefunden, den verwendeten Schritt und seine Wirkung notieren. Eine anschließend gezeigte Hilfestellung verändert das erste Ergebnis nicht.

## Auswertung für die Moderation

Der [Referenzfall](GUIDED_TRACE.md) liefert die Kontrollpunkte.

- **Umfang** · B und C teilen die neue Revision von `ECM_01` und den widerrufenen Bericht. A verwendet die frühere Revision mit `BENCH-01`.
- **Rückweg** · Von B oder C führt der Weg über `Winter_02` und den Rückimport `IMP-291` zum Kaltstartauftrag `CR-291`. Die Änderung betrifft `IdleSpeed` und `StartSpeed[0]`. Den gezeigten Beleg oder Schritt notieren.
- **Entscheidung** · Die frühere Entscheidung `DEC-291` bleibt historisch nachvollziehbar. Die Nachprüfung für B und C ist offen. Ein korrekt zurückgegebenes Archiv hebt sie nicht auf.

Eine selbstständige Lösung benennt den Umfang korrekt, zeigt den Rückweg und erklärt die Wirkung des Widerrufs ohne fachlichen Hinweis der Moderation. Selbst gefundene Hilfen im Produkt gesondert ausweisen. Ein Abbruch bleibt im Protokoll und zählt nicht als Erfolg. Bei fehlenden Sitzungen bleibt der Befund offen.

**Internes Ziel laut [Roadmap](PRODUCT_ROADMAP.md)** · Mindestens vier von fünf Personen lösen den Auftrag selbstständig. Jede fälschliche Freigabe von B oder C trotz offener Nachprüfung stoppt die Abnahme unabhängig von der Quote. Fehlerstelle, beobachtete Handlung, Korrektur und erneuten Test getrennt dokumentieren. Zeiten und Irrwege dienen der Verbesserung der Bedienung. Sie haben hier keinen eigenen Grenzwert.

## Protokoll und Kurzbericht

Das vollständige JSON enthält die lokalen Notizen und Zeitmarken. Die App hält laufende Eingaben nur im Tab. Abgeschlossene Sitzungen lassen sich als Datei in einem geschützten Ordner außerhalb des Projekts sichern. Im neuen, leeren Moderationstab **Protokoll laden** wählen. Nur ein vollständiges Protokoll derselben App-Version lässt sich fortsetzen. Positionen P1 bis P5, Modus und Versionsstand müssen zusammenpassen. Für einen späteren Vergleich einen neuen Durchgang getrennt führen und die erste Reihe aufbewahren.

**Kurzbericht speichern** exportiert Zählwerte, Auftrag, Bericht, Version, Modus und Ergebnis. Die Datei enthält weder Notizen noch Einzelzeiten, Browser, Eingabearten oder Kürzel. Sie lässt sich nicht als Protokoll laden. Die App überträgt keine der beiden Dateien. Weder Protokolle noch echte Ergebnisse im öffentlichen Repository ablegen.

### Auswertung erneut berechnen

Im Repository mit installierten Abhängigkeiten das gespeicherte **Protokoll** angeben. Der Prüfer kann eine ältere Reihe auch nach einer neuen Veröffentlichung auswerten.

```sh
npm run --silent check:first-use -- /privat/protokoll.json
```

| Ergebnis | Bedeutung | Exitcode |
| --- | --- | --- |
| `practice` | Probelauf, auch bei fünf richtigen Antworten | 2 |
| `open` | Weniger als fünf Feldsitzungen und keine falsche Freigabe | 2 |
| `stopped` | Mindestens eine falsche Freigabe von B oder C in der Feldreihe, auch vor der fünften Sitzung oder bei Abbruch | 2 |
| `missed` | Fünf Sitzungen, weniger als vier selbstständige Lösungen, keine falsche Freigabe | 2 |
| `reached` | Fünf Sitzungen, mindestens vier selbstständige Lösungen, keine falsche Freigabe | 0 |
| Eingabefehler | Zum Beispiel unlesbare Datei, Kurzbericht, doppelte Kürzel, widersprüchliche Zeitmarken oder mehr als 256 KiB | 1 |

Die Wertung benötigt bei jeder selbstständigen Lösung die Zeitmarke des ersten Belegs. Bei einem fehlenden Beleg den Grund im Befund festhalten. Die Moderation prüft den fachlichen Inhalt, die Herkunft der Eingaben und die Einmaligkeit der fünf Personen. Das Dateiformat validiert die Struktur. Es kann weder echte Teilnahme noch unveränderte Freitexte nachweisen. Der Kurzbericht erteilt keine Fahrzeugfreigabe.

### Nach einem Befund

Für jede relevante Beobachtung im geschützten Arbeitsbereich festhalten, was die Person versucht hat, wo sie hängen blieb und welche Folge das hatte. Eine falsche Freigabe zuerst untersuchen. Für eine Korrektur den geänderten Stand und die passende Gegenprobe vermerken. Die Wiederholungsprüfung mit neuen Personen separat auswerten. Kein Ergebnis aus der ersten Reihe ersetzen.

## Moderator quick start

Share only the [assignment](https://upgrade92.github.io/SolveEtCalibra/?first-use=task&lang=en). Keep the [moderator view](https://upgrade92.github.io/SolveEtCalibra/?first-use=observe&lang=en) on a separate screen. Rehearse first. For a field round, use five different domain specialists who have never used the app. Each starts in a fresh browser profile on the same revision, with their usual aids. Confirm these conditions for each session. Use the synthetic workspace and offer no demonstration.

Start timing after reading the assignment. Mark the first relevant evidence, wrong turns, self-discovered help and moderator hints separately. Stop at the first final answer or withdrawal. Ask follow-up questions afterwards. Record the route, evidence and any assistance or errors without personal or customer data. Check each entry before completing it. Save the private record after each session and verify the download before leaving. Resume in an empty tab at the same revision. The summary contains totals and version information and cannot restore a session.

An independent solution requires evidence, exactly B and C, the route from either vehicle through `Winter_02` and `IMP-291` to `CR-291` with `IdleSpeed` and `StartSpeed[0]`, and a clear distinction between the historical `DEC-291` and today's pending review. Self-discovered help is allowed. A moderator hint or withdrawal rules out an independent solution. The target is at least four of five. Any incorrect clearance of B or C stops acceptance immediately, even if later corrected. Verify the observations privately. Automated rehearsals do not count.

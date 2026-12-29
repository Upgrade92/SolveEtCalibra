# UX.06 · Erstnutzung beobachten

**Vorlage für die Moderation.** Noch keine Beobachtungen eingetragen. Das [Lernzentrum](LEARNING_CENTRE.md) ist eine mögliche Hilfe im Produkt. Wie gut neue Fachanwender damit zurechtkommen, ist offen. Der [OEM-Pilot](OEM_PILOT.md) hat ein eigenes Prüfverfahren.

## Vor dem Termin

- Fünf Personen mit fachlichem Bezug einplanen, die SolveEtCalibra bisher nicht kennen. Jede Person arbeitet einzeln in einem frischen Testprofil mit den synthetischen Beispielen und derselben App-Version.
- Den [Arbeitsplatz auf Deutsch](https://upgrade92.github.io/SolveEtCalibra/?lang=de) oder [auf Englisch](https://upgrade92.github.io/SolveEtCalibra/?lang=en) öffnen. Den Stand aus dem Quellcode-Link, Browser, Sprache und Eingabeart im lokalen Protokoll festhalten. Gewohnte Hilfsmittel sind erlaubt.
- Nur den folgenden Auftrag aushändigen. Keine Vorführung, vorbereiteten Suchtreffer, geöffneten Lektionen oder Lösungshinweise. Die Person kann jederzeit abbrechen. Keine Namen, Kundenunterlagen oder Aufzeichnungen in das öffentliche Repository übernehmen.

## Auftrag zum Aushändigen

**DE** · Der Prüfstandsbericht `BENCH-02` zum Auftrag `CR-291` wurde widerrufen. Prüfen Sie in der Werkstatt, welche Fahrzeuge jetzt eine weitere Prüfung brauchen. Zeigen Sie bitte an einem betroffenen Fahrzeug, wie Sie den Auftrag und die Änderung wiederfinden. Erklären Sie anhand eines Belegs, was die frühere Entscheidung für den heutigen Stand bedeutet.

**EN** · The bench report `BENCH-02` for work order `CR-291` has been withdrawn. Use the workspace to identify which vehicles now need another review. Starting from an affected vehicle, show how you find the order and the change. Use evidence from the application to explain what the earlier decision means today.

## Beobachtung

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

# SolveEtCalibra

**DE** | [EN](README.en.md)

[Arbeitsplatz öffnen](https://upgrade92.github.io/SolveEtCalibra/?lang=de) · [Lernzentrum](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) · [Direkt zum Editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) · [Prüfbericht](docs/VALIDATION.md) · [Builds und Prüfergebnisse](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml)

Lokale Kalibrierwerkstatt für xCU-Daten. Die statische Browseranwendung trennt A2L-Struktur und Rohwerte, verwaltet Delta-Varianten und hält Änderungen bis zum Fahrzeugstand in einem SHA-256-Journal fest.

**Entwicklungsstand 0.1.0** · Enthält das synthetische Beispiel Orion GT. Keine Verbindung zu einem Fahrzeug, keine Qualifikation für Serienfreigaben. Die Anwendung bildet Rollen lokal ab. Für unabhängige Freigaben sind externe Identitäts- und Integritätsnachweise erforderlich.

## Lernzentrum · 6 Folgen und 4 Kurzvideos

[**Mit dem Einstieg beginnen**](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) oder direkt zu einer Frage springen. Im selben Player findest du sechs Folgen mit englischer Oberfläche (11:30 Min.) und vier Kurzvideos mit deutscher Oberfläche (3:37 Min.). Alle 119 Kapitel haben eine Anleitung und Untertitel auf Deutsch und Englisch. Die Videos sind ohne Ton.

| Folge | Dauer | Was du am Beispiel prüfst |
| --- | --- | --- |
| [01 · Einstieg](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) | 1:30 | Wie finde ich `IdleSpeed` und kehre zur offenen Eingabe zurück? |
| [02 · Kalibrierung & Varianten](https://upgrade92.github.io/SolveEtCalibra/?learn=02&lang=de) | 2:00 | Was ändert sich zwischen Basis und Winter, und wie kontrolliere ich eine Vorschau für 200 Varianten? |
| [03 · Fahrzeugintegration](https://upgrade92.github.io/SolveEtCalibra/?learn=03&lang=de) | 1:30 | Warum fehlt `THM_01`, und passt das Manifest zum Winterversuch? |
| [04 · Prüfung & Freigabe](https://upgrade92.github.io/SolveEtCalibra/?learn=04&lang=de) | 2:00 | Wer darf bestätigen, wer freigeben und was zeigt das SUMS-Journal? |
| [05 · Änderungen nachvollziehen](https://upgrade92.github.io/SolveEtCalibra/?learn=05&lang=de) | 2:30 | Warum betrifft der Widerruf von `BENCH-02` die Fahrzeuge B und C, aber nicht A? |
| [06 · Pilot & Nachweise](https://upgrade92.github.io/SolveEtCalibra/?learn=06&lang=de) | 2:00 | Wie erkenne ich doppelte Ereignisse, einen Einheitenfehler und eine offene Abweichung im Archiv? |

Die Texte kannst du sofort lesen. **Video abspielen** lädt nur das gewählte Video. **Offline speichern** legt es in diesem Browser ab. Für einen externen Player kannst du Video und Untertitel einzeln herunterladen. [Bedienung und Grenzen](docs/LEARNING_CENTRE.md) · [Vier Kurzvideos mit deutscher Oberfläche](#vier-kurzvideos-mit-interaktiver-schrittfolge)

## Orion GT ausprobieren

Über **Projekte → Orion GT als Beispiel anlegen** erhältst du auch mit einem älteren Arbeitsstand ein eigenes, frisches Beispiel. Gib ihm einen lokalen Namen und öffne es im neuen Tab. Vorhandene Projekte bleiben erhalten.

- Unter **Kalibrieren → Kalibrierdaten** siehst du 32 Werte im Motorsteuergerät. Öffne **Kennfeld · TorqueMap** und wähle bei 4000 rpm und 100 % Fahrpedal die Zelle mit 335 Nm. Der Editor springt zu `TorqueMap[10]`. **Kennlinie · FanDuty** zeigt sechs Lüfterwerte.
- Unter **Prüfen & Freigeben → Aufgaben → Gesamtes Projekt** findest du vier Aufträge vom offenen Kaltstartabgleich bis zum erledigten Getriebevergleich.
- Unter **Prüfen & Freigeben → Prüfung** entscheidet die **Prüfstelle** mit Kommentar über das offene Review von **Basis**. **Review ablehnen** sperrt diese Revision in allen Varianten. Eine Korrektur erzeugt eine neue Revision, die wieder geprüft werden muss. Die ursprüngliche Begründung bleibt im Audit-Log.

Bei einer gesperrten Aktion zeigt ein Hinweis, welche Voraussetzung fehlt. Bewege den Zeiger darüber, fokussiere die Taste mit **Tab** oder tippe sie an. **Escape** schließt den Hinweis.

## Wo möchtest du anfangen?

- **Am eigenen Projekt arbeiten** – Öffne die Kalibrierung oder wähle unter **Projekte** eine lokale Kopie. Über **Arbeitsplatz** und **Fortsetzen** kehrst du im selben Tab zur laufenden Bearbeitung zurück.
- **Direkt zum Treffer springen** – Drücke **Strg + K** oder **⌘ + K** und suche nach `StartSpeed`, `Cranking speed` oder `CR-291`. Die [Suche](docs/WORKSPACE.md#werkstatt-durchsuchen) zeigt Variante, Herkunft und Aktion. **Zurück zu …** bringt dich zum laufenden Entwurf. Beispiele und Lernzentrum öffnen im selben Tab. **Zurück zur Werkstatt** bringt dich direkt zum Entwurf. Andere Projekte aus der Suche öffnen in einem eigenen Tab.
- **Mit der Tastatur bearbeiten** – Nach einem Parametertreffer führt **Tab** zu **Zum ausgewählten Parameter**. Drücke **Eingabe**, um direkt zum Rohwert zu springen. **Escape** schließt einen Dialog und bringt dich zum Auslöser zurück. [Tastaturwege und Prüfgrenzen](docs/ACCESSIBILITY.md)
- **Eine Sperre untersuchen** – Wähle **Gesperrte Varianten** unter **Gespeicherte Varianten**. Die Projektübersicht zeigt die betroffenen Varianten. **Offene Aufgaben** umfasst das ganze Projekt.
- **Den Ablauf kennenlernen** – **Winterversuch starten**, [**Änderung verfolgen**](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=de) und **Pilotarchiv prüfen** öffnen jeweils ein separates synthetisches Beispiel. Über **Pilot & Nachweise** erreichst du auch Nachweisindex und Übergabe.
- **Eine Erstnutzung beobachten** – Gib der Testperson nur den [Arbeitsauftrag](https://upgrade92.github.io/SolveEtCalibra/?first-use=task&lang=de). Öffne die [Moderation](https://upgrade92.github.io/SolveEtCalibra/?first-use=observe&lang=de) auf einem anderen Bildschirm. Sie startet im Probelauf. Sichere das Protokoll lokal, bevor du den Tab schließt. Die [Feldprüfung mit fünf Personen](docs/FIRST_USE.md) steht aus.

[Wegweiser für den Arbeitsplatz](docs/WORKSPACE.md) · [Produktplan](docs/PRODUCT_ROADMAP.md)

## Warum müssen zwei Fahrzeuge erneut geprüft werden?

[Änderung verfolgen](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&lang=de) · [Direkt zum Widerruf](https://upgrade92.github.io/SolveEtCalibra/?guide=CR-291&step=withdrawal&vehicle=C&lang=de) · [Alle acht Schritte und Belege](docs/GUIDED_TRACE.md)

Folge dem Kaltstartauftrag `CR-291` durch zwei Wertänderungen bis zum Pilotarchiv. Teste in Schritt 4 `winter.cdfx` als Rückimport. Die sieben Werte stimmen, doch die Datei ist die Ausgabe. Wähle **return.cdfx prüfen**, um weiterzugehen.

Wähle in Schritt 6 **Fahrzeug C** und öffne den Auftrag. Auf dem Rückweg siehst du, warum der Widerruf von `BENCH-02` nur B und C betrifft. A fährt mit der alten Revision. Die Archivprüfung bestätigt die damalige Entscheidung. Die Nachprüfung bleibt offen.

## Eine Sekunde über der Eskalationsfrist

[Störung und Rücknahme öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&runbook=1&lang=de) · [Anleitung und Gegenproben](docs/PILOT_RUNBOOK.md) · [Protokoll](examples/e8/pilot-runbook.json)

Der Starttest des Updates schlägt fehl. Im Fall **Eskalation verspätet** den Regler mit der linken Pfeiltaste von 181 auf 180 Sekunden stellen. Die Vorversion ist in beiden Fällen nach 1.080 Sekunden geprüft. Nur der zweite Lauf hält auch die Eskalationsfrist ein. **Protokoll speichern** bündelt die Ereignisse und das Pilotarchiv für eine zweite Offline-Sitzung.

Die synthetische Probe `INC-291` verändert kein System und erteilt keine Betriebsfreigabe. Lokal nachprüfen mit `npm run --silent check:runbook -- examples/e8/pilot-runbook.json`.

## Pilotarchiv in einer zweiten Sitzung prüfen

[Pilotarchiv öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=de) · [Beispielarchiv](examples/e8/pilot-archive.json) · [Prüfwert](examples/e8/pilot-archive.sha256) · [Anleitung und CLI](docs/PILOT_ARCHIVE.md)

Wähle **Offene Abweichung**. Alle zwölf Dateien stimmen und alle sechs Pflichtpunkte sind belegt. Trotzdem bleibt die Übergabe gesperrt, weil `OBS-01` noch offen ist. **Fremder Beleg** zeigt, wie die Prüfung eine ausgetauschte Datei trotz neu berechnetem Inhaltsverzeichnis erkennt.

Für einen eigenen Durchlauf im synthetischen Beispiel zuerst im Abnahmebogen **Pilotarchiv speichern** und **Prüfwert speichern** wählen. In einer frischen Sitzung **Archiv öffnen** und den getrennt erhaltenen Prüfwert laden. Die Prüfung läuft lokal ohne gespeichertes Projekt. Der Prüfwert dient dem Dateivergleich und bestätigt keine Identität.

## Pilotübergabe prüfen

[Abnahmebogen öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=de) · [Leere Vorlage](examples/e8/pilot-handoff-template.json) · [Vollständiges Beispiel](examples/e8/pilot-handoff.json) · [Prüfanleitung](docs/PILOT_HANDOFF.md)

Wähle **Offene Abweichung**. Alle sechs Pflichtpunkte sind geprüft, doch zum Pilotende fehlt der dokumentierte Abschluss der Rückgabe. **RTO um 1 s überschritten** zeigt, warum auch eine rechtzeitig eingespielte Sicherung zu spät sein kann.

Mit **Bogen ausfüllen** ordnest du die Belege zum Auftrag `CR-291` zu, wählst einen Sicherungslauf und prüfst das Ende des Versuchs. Bogen und Prüfbericht lassen sich getrennt speichern. Der lokale Vorversuch mit synthetischen Daten erteilt keine Betriebsfreigabe. Die CLI prüft das Beispiel mit `npm run --silent check:handoff -- examples/e8/pilot-handoff.json`.

## Qualifizierungsvorlagen für den Pilotfall

[Paket öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&kit=1&lang=de) · [Leere Vorlage](examples/e7/qualification-template.json) · [Ausgefülltes Beispiel](examples/e7/qualification-kit.json) · [Prüfanleitung](docs/QUALIFICATION_KIT.md)

Wie lässt sich zeigen, dass der Prüfer einen falschen Stand erkennt? Wähle **Falscher Befund**. Bei `REQ-07` siehst du, wie sich der eingetragene Bericht `BENCH-01` vom widerrufenen `BENCH-02` unterscheidet. Sechs Prüfpaare bleiben nachvollziehbar. Das Gesamtpaket ist gesperrt.

Mit **Vorlage ausfüllen** beschreibst du Einsatzgrenzen, Auswirkungen, Fehlererkennung und die Bewertung einer Änderung. **Prüfpaare ausführen** erzeugt die sieben Belege aus dem synthetischen Auftrag `CR-291`. Paket und Bericht kannst du lokal speichern. Die Prüfung bestätigt die Vollständigkeit des Beispiels. Unabhängige Beurteilung, TCL und Freigabe bleiben offen.

## Zwölf Fälle im Teamvergleich

[Pilotversuch starten](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&pilot=1&lang=de) · [Ablauf und Auswertung](docs/PILOT_CASES.md) · [Abnahmebogen für Betreiber](docs/OEM_PILOT.md)

Welche Fahrzeuge gehören zum Prüfbericht, und ist er am Stichtag noch verwendbar? **Team Nord** und **Team Süd** öffnen die Übung getrennt mit demselben Versuchscode. Jedes Team prüft sechs Fälle mit getrennten Quellen und sechs im Direktvergleich. Auch ein Abbruch zählt als Eintrag.

Nach dem letzten Fall jeweils **Teamdatei speichern**. Auf der Startseite unter **Abgaben auswerten** beide JSON-Dateien gemeinsam wählen. Erst dann erscheinen die Sollbefunde. Nur 24 richtige Antworten erlauben einen Zeitvergleich. Die Übung mit synthetischen Daten misst keinen Vorteil gegenüber einem Kundenwerkzeug.

## Ein Auftrag, zwei Fahrzeugstände

[Pilotfall öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&trace=1&lang=de) · [Prüfanleitung](docs/CHANGE_TRACE.md) · [Referenzdaten](examples/e7/cold/trace.json) · [Tests](tests/change-trace.test.ts)

Welche Fahrzeuge brauchen eine neue Prüfung, wenn der Prüfstand seinen Bericht zurückzieht? Wähle **Nach Widerruf** und dann **Fahrzeug C**. B und C teilen die neue ECM-Revision und den Bericht `BENCH-02`. A bleibt auf `Serie_01`. Unter **Historische Entscheidung** kannst du den ursprünglichen Befund mit der späteren Sperre vergleichen.

Öffne **EgrLimit außerhalb des Auftrags**. Obwohl 36 % laut A2L zulässig sind, stoppt die Prüfung. Auftrag `CR-291` erlaubt nur IdleSpeed und StartSpeed am vereinbarten Betriebspunkt. Der synthetische Fall ist offline nutzbar und verändert kein Arbeitsprojekt.

```sh
npm run --silent check:trace -- examples/e7/cold/trace.json
npm run --silent check:trace -- --after-revocation examples/e7/cold/trace.json
```

Der zweite Aufruf liefert absichtlich Exitcode `2` mit `REVOKED`. Die optionale Gegenprobe `python3 scripts/check-trace.py` liest die Originale separat und benötigt `jsonschema`.

## Sprache wechseln

**DE | EN** im Kopfbereich wechselt die Sprache auch im Winterversuch, in Dialogen und in den Videoanleitungen. [Deutsch](https://upgrade92.github.io/SolveEtCalibra/?lang=de) und [English](https://upgrade92.github.io/SolveEtCalibra/?lang=en) lassen sich direkt verlinken. Eine gültige Sprachangabe im Link hat Vorrang vor der im Browser gespeicherten Wahl. Ohne Vorgabe startet die Werkstatt auf Deutsch.

Der Wechsel erhält offene Eingaben und ändert weder Projektdateien noch Prüfsummen. Bezeichner und eigene Eingaben bleiben im Original. Nur die 15 fest zugeordneten Beispielnotizen von Orion GT erhalten eine englische Lesefassung. Das Journal selbst bleibt unverändert. Die sechs englischen Folgen und die vier deutschen Kurzvideos haben zusammen 119 zweisprachige Kapitel.

| Rollenmenü DE | Role menu EN |
| --- | --- |
| Administrator | Administrator |
| Kalibrierpilot | Calibration Pilot |
| Kalibrieringenieur | Calibration Engineer |
| Prüfstelle | Type Approval Authority |

## API-Vertrag mit zwei Standorten ausprobieren

[Interaktives Beispiel öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&lang=de) · [OpenAPI-Datei](contracts/e6/openapi.json) · [Felder und Fehlerfälle](docs/ENTERPRISE_CONTRACT.md)

Graz liefert einen Stand auf Basis von Version 7. Die Antwort geht verloren. In der Ansicht **API-Vertrag** zeigen die ersten vier Schritte, warum die Wiederholung weiterhin Version 8 liefert, eine geänderte Build-ID unter derselben Import-ID scheitert und der Offline-Stand aus Ingolstadt einen Konflikt meldet. Zwischen **Anfrage** und **Antwort** wechseln, um die Daten zu vergleichen.

Die Schritte fünf bis acht führen von den Orion-Regeln bis zum historischen Freigabeindex. Die Ansicht zeigt synthetische Nachrichten und öffnet kein Arbeitsprojekt. Der öffentliche Build enthält keinen Enterprise-Dienst. `npm run check:contract` prüft die Beispiele lokal.

### Antwortfolgen prüfen

[18 Antworten vergleichen](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&trace=1&lang=de) · [Prüfablauf und Fehlercodes](docs/ENTERPRISE_CONFORMANCE.md) · [Beispielprotokoll](examples/e6/orion-responses.json)

Wähle **Veränderte Wiederholung**. Schritt 13 liefert Version 9, obwohl die erste Antwort Version 8 zugesagt hat. Beide Antworten sind einzeln zulässig. Der Vergleich zeigt, wo die Folge auseinanderläuft. Der Referenzlauf und sechs gezielte Fehlerfälle funktionieren nach der ersten Installation auch offline.

Mit **Protokoll herunterladen** speicherst du den gewählten Fall als JSON. Prüfe ihn lokal mit `npm run --silent check:conformance -- orion-retry.json` im Projektverzeichnis. Für diese Gegenprobe ist Exitcode `2` das erwartete Ergebnis. Das mitgelieferte `examples/e6/orion-responses.json` ergibt `0`. Ausschließlich synthetische Daten verwenden.

### Wiederanlauf nach einem Ausfall prüfen

[Vier Zustände vergleichen](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&recovery=1&lang=de) · [Prüfanleitung](docs/ENTERPRISE_RECOVERY.md) · [Synthetische Zustandsauszüge](examples/e6/orion-recovery.json)

Wähle **Doppelte Freigabe**. Alle 18 Antworten sind korrekt, doch nach dem erneuten Abruf steht `release-042` zweimal im Auszug. Vergleiche **Rücksicherung** mit **Wiederholung**. Die Ansicht zeigt die erste Abweichung und lässt dich die Antworten und Zustände getrennt speichern.

Der folgende Aufruf prüft den fehlerfreien Referenzlauf. Für die Gegenprobe ersetzt du den zweiten Pfad durch den Download `orion-recovery-duplicate.json`. Dann meldet die CLI `DUPLICATE` mit Exitcode `2`.

```sh
npm run --silent check:recovery -- examples/e6/orion-responses.json examples/e6/orion-recovery.json
```

Die Beispiele laufen lokal. Ein tatsächlicher Wiederanlauf mit Betreiberjournal und gesicherten Originaldaten steht aus.

## ALM-Ereignisse für Orion GT prüfen

[Zustellungen vergleichen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&lang=de) · [Prüfanleitung](docs/ALM_EVENTS.md) · [JSON-Schema](contracts/e7/alm-events.schema.json) · [Beispieldatei](examples/e7/orion-events.json)

Öffne **Schritt 5** im Referenzlauf. Jira meldet Version 41 erneut, nachdem der Vorgang bereits Version 42 erreicht hat. Vergleiche **Bestätigung** und **Aktueller Stand**. Die ursprüngliche Antwort bleibt abrufbar, der Vorgang bleibt auf 42. Sieben Zustellungen ergeben vier Statuswechsel und drei Wiederholungen.

Wähle **Versionslücke** und dann **Ereignisse speichern**. Der lokale Prüfer stoppt bei der vierten Zustellung mit `GAP` und Exitcode `2`. Für den fehlerfreien Lauf verwende im folgenden Aufruf die mitgelieferte Datei.

```sh
npm run --silent check:alm -- examples/e7/orion-events.json
```

Die Beispiele für Jira und Codebeamer sind synthetisch und nach Installation offline nutzbar. Es gibt keine Verbindung zu einem Zielsystem. Ein geprüfter Vorgang erteilt keine Fahrzeugfreigabe.

## Stimmen Adresse, Wert und betroffene Fahrzeuge überein?

[Unabhängige Gegenprüfung öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&review=1&lang=de) · [Anleitung und CLI](docs/INDEPENDENT_REVIEW.md) · [Beispieldaten](examples/e7/review/boreal)

Unter **Pilot & Nachweise → Unabhängige Gegenprüfung** den Fall **Adresse verschoben** wählen. Bei `Torque[4]` stimmen die 300 Nm. Die Gegenprüfung stoppt trotzdem, weil der Zweitbefund `0x1000A` statt `0x10008` ausweist. **Referenzlauf** zeigt beide Planstände und beide Widerrufsversuche. Der Bericht lässt sich als JSON und lesbarer Text speichern.

Der separate Python-Leser rekonstruiert den Befund aus den Originalen ohne Zugriff auf das Soll. Die Werkstatt vergleicht seine Rückgabe mit der eigenen Auswertung und der vorab festgelegten Referenz. Die Beispiele sind synthetisch. Die unabhängige fachliche Abnahme beim Betreiber bleibt offen.

## Nachweispaket übergeben und Widerruf prüfen

[Nachweispaket & Widerruf öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&package=1&lang=de) · [Anleitung und CLI](docs/EVIDENCE_PACKAGE.md) · [Synthetische Eingaben](examples/e7/packages/boreal)

Unter **Pilot & Nachweise** die drei ursprünglichen Freigaben öffnen und **Widerruf anwenden** wählen. `BENCH-02` betrifft `V-17A` und `V-17B`. `V-16` behält seinen eigenen Prüfbericht. Mit **Historie wiederholen** lässt sich die frühere Entscheidung reproduzieren.

Ein zweites Team braucht für die historische Prüfung nur Paket und separat gesicherte Vereinbarung. Die spätere Widerrufsmitteilung und ihre Prüfsumme getrennt dazugeben. Der Export enthält Originaldaten im Klartext. Vor der Weitergabe den erlaubten Inhalt prüfen.

## Vom Auftrag zum Fahrzeug und zurück

[Nachweiskette prüfen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&plan=1&lang=de) · [Anleitung und CLI](docs/EVIDENCE_PLAN.md) · [Zwei Beispielsätze](examples/e7/plans)

Unter **Pilot & Nachweise** bei Boreal das Fahrzeug `V-17B` wählen und über **Zurück zum Auftrag** die Änderung von 280 auf 300 Nm bis `WO-17` verfolgen. Solstice verwendet für eine Pumpe denselben Berichtsnamen `BENCH-02`. **Bericht vertauscht** zeigt, warum dieser Beleg für Boreal ausscheidet.

Eigene Prüfpläne und Quellen lassen sich lokal mit einer separat gesicherten Planprüfsumme prüfen. Die Beispiele sind synthetisch. Der Feldversuch im Zielwerkzeug bleibt offen.

## Gegenimport im Zielwerkzeug vorbereiten

[Gegenimport prüfen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&readback=1&lang=de) · [Prüfplan und Anleitung](docs/TOOL_READBACK.md) · [Dateisatz](examples/e7/readback)

Wähle unter **Integration & API → Gegenimport prüfen** den Fall **Achsen vertauscht**. Beide Seiten zeigen 300 Nm. Die Temperatur steht rechts auf der Drehzahlachse. Der Vergleich stoppt bei `Torque[4]` mit `AXES`, obwohl zehn der elf Zellen übereinstimmen.

Für eigene Versuche prüft die Werkstatt die vorab gesicherte Planprüfsumme, die Originaldateien und die gesondert erfasste Rücklesung. Das Beispiel läuft offline mit synthetischen Daten. Die echte Rücklesung in der vereinbarten INCA- oder CANape-Version bleibt offen.

## Kalibrierdaten im Rundlauf

[Kennfeld vergleichen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&roundtrip=1&lang=de) · [Prüfanleitung](docs/EXCHANGE_ROUNDTRIP.md) · [Zuordnung](contracts/e7/bench-map.json) · [JSON-Schema](contracts/e7/bench-return.schema.json)

Wähle die **300 Nm** im Kennfeld. Bei 1.500 rpm und 30 °C muss `Torque[4]` als `TQ[1,1]` ankommen. Vergleiche Rohwert, Typ, Adresse und Achsen. Wähle anschließend **Gleicher Text, anderer Rohwert**. Beide Seiten zeigen „Hot“, doch der Wechsel von 22 auf 23 bei `Band` stoppt die Prüfung.

Speichere **Übergabe · CDFX** und **Rückimport · JSON**. Unter **Dateien und Prüfsummen** stehen die SHA-256-Werte beider Dateien. Der folgende Aufruf prüft die mitgelieferte Referenz.

```sh
npm run --silent check:roundtrip -- examples/e7/bench.cdfx examples/e7/bench-return.json
```

Für die Gegenprobe ersetze den zweiten Pfad durch den Download `bench-return-raw.json`. Erwartet werden `RAW` und Exitcode `2`. Alle elf Fälle nutzen synthetische Daten. Der Gegenimport in INCA und CANape steht aus.

## Nachweisindex für Tool-Qualifizierung und SUMS

[Verweise prüfen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&evidence=1&lang=de) · [Prüfanleitung](docs/QUALIFICATION_EVIDENCE.md) · [Prüfplan](contracts/e7/orion-evidence-plan.json) · [Beispielindex](examples/e7/orion-evidence.json)

Im **Referenzlauf** von **Bei Erfassung** auf **Nach Widerruf** wechseln. Drei von fünf Verweisen bleiben gültig. Wähle **Aufträge**, um die Abhängigkeit von der Entscheidung zu sehen. Unter **Dateien und Prüfsummen** kannst du den Prüfbericht speichern.

```sh
npm run --silent check:qualification -- examples/e7/orion-evidence.json
npm run --silent check:qualification -- --after-revocation examples/e7/orion-evidence.json
```

Der zweite Aufruf liefert absichtlich Exitcode `2` mit `REVOKED`. Die Indexdatei bleibt unverändert. Der lokale Vergleich mit synthetischen Daten prüft die Vollständigkeit. Er erteilt keine Tool-Qualifikation oder Fahrzeugfreigabe.

## 200 Varianten gemeinsam ändern

1. **Variantenserien → Beispiel mit 200 Varianten** lädt `GT-200.json` herunter. Über **Import** unter einem eigenen Projektnamen einlesen und **Hier wechseln** wählen. Das Ausgangsprojekt bleibt erhalten.
2. Als **Kalibrierpilot** die **Variantenserien** öffnen. `GT_Cold` schlägt für `IdleSpeed` 850 rpm vor. Vorher liegen 790 rpm unter der Pflichtgrenze. Der statistische Hinweis trifft dagegen die zulässigen 1.100 rpm.
3. Alle elf Seiten prüfen, die Zielmenge bestätigen, kommentieren und **Serie gemeinsam buchen** wählen. Danach zeigt die Übersicht 200 unveränderte Ziele und eine ausgeschlossene Referenz. Eine Sperre verhindert die gesamte Buchung.

Unter **Prüfung** kann die **Prüfstelle** für eine xCU Prüfstandsberichte vorschreiben. Die Dateiprüfsumme, Vorgabe und getestete Revision müssen übereinstimmen. Änderungen erzeugen neue Revisionen, für die ein eigener Bericht nötig ist. [Serienregeln, Berichtsvorlage und Grenzen](docs/VARIANT_SERIES.md)

## Kalibrierwerte im Vollabbild finden

Unter [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) **Import → Vollabbild prüfen → Beispiel HEX** öffnen. Nach `Torque[4]` suchen. Zwei getrennte Datensätze liefern zusammen 300 Nm an `0x00010008`. Beim **Beispiel S19** stimmen alle 14 Zellen überein. Das Kalibriersegment enthält 24 Parameterbytes, 8 Fremdbytes und 16 unbelegte Adressen.

Im **Beispiel BIN** zeigt **Dateibereiche und Zieladressen**, wie die 48 Dateibytes im Steuergerät verteilt sind. Die Positionen 37 und 38 ergeben zusammen wieder 300 Nm. Die [BIN-Karte](examples/partial-image/orion.bin.map.json) legt alle sieben Bereiche mit ihren Prüfsummen fest. Eine gekürzte Datei oder vertauschte Blöcke stoppen die Prüfung.

**Eigene Dateien prüfen** verlangt die A2L, die Segmentkarte und das Abbild sowie die getrennt bestätigte Zielkennung, Basisadresse und Kartenprüfsumme. Die Leseprüfung lässt Projekt und Entwurf unverändert. [Prüfsatz](examples/partial-image) · [Kartenformat, Grenzen und Gegenproben](docs/PARTIAL_IMAGE.md)

## Vollabbild und Rücklesung vergleichen

Unter [Vollabbild abgleichen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&imageReadback=1&lang=de) erst **Referenzlauf**, dann **Falscher Betriebspunkt** wählen. Wie im Referenzlauf stehen 300 Nm an `0x00010008`. Die Rücklesung meldet aber 2000 statt 1500 rpm. Damit stimmen nur 13 von 14 Zellen überein und die Prüfung stoppt. Die Beispieldateien lassen sich direkt im Browser herunterladen.

[Eigene Dateien und CLI](docs/IMAGE_READBACK.md) · [Prüfsatz](examples/e7/image-readback) · [Zweiter Leser](scripts/check-image-readback.py). Die lokale Prüfung gibt nur Status, Feldnamen und Zähler weiter. Der reale Gegenimport in INCA oder CANape bleibt offen.

## Drei Rücklesungen für eine Werkzeugversion prüfen

[**Rücklesungen bündeln**](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&corpus=1&lang=de) unter **Integration & API** öffnen. Der synthetische Versuch `RC-31` prüft ein Kennfeld, eine indirekte Kennlinie und ein Vollabbild. **Achse verschoben** wählen. Trotz identischer 300 Nm passen nur 30 von 31 Zellen. Lauf 03 stoppt den Gesamtbefund. **Pflichtlauf fehlt** zeigt, warum sich der Nenner auch bei einer unvollständigen Lieferung nicht ändert.

[Eigene Dateien und CLI](docs/READBACK_CORPUS.md) · [Prüfsatz](examples/e7/readback-corpus) · [Zweiter Leser](scripts/check-readback-corpus.py). Für den realen Nachweis sind drei freigegebene Quellen je Zielversion und eine unabhängige Rücklesung beim Betreiber erforderlich.

## Eine A2L vor dem Import prüfen

In [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) **Import → A2L-Kompatibilität prüfen → Drei Einstufungen** wählen. Das Beispiel enthält ein schreibbares, ein nur lesbares und ein abgewiesenes Objekt. Von den sechs Speicherzellen sind drei technisch schreibbar. Nach `Flow[1]` suchen, die Zelladresse und Quellzeile aufklappen und den vollständigen Bericht als JSON speichern. Das Projekt bleibt unverändert.

Unter **Eigene Dateien prüfen** lassen sich A2L, Includes und bei dynamischen Layouts das Parameterabbild gemeinsam auswählen. Prozentangaben erfordern einen vollständigen Abgleich mit einem unabhängigen Sollbestand. Bei einem Parserabbruch bleibt die Abdeckung offen.

[Anleitung und Referenzformat](docs/A2L_COMPATIBILITY.md) · [Drei synthetische Sollbestände](examples/a2l-compatibility)

## Einen Durchfluss als Sollwert vorgeben

In einer Projektkopie als Kalibrierpilot die [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) öffnen. Unter **Import → Formelumrechnung · FORMULA** zeigt **Ohne Rückformel** für `PumpFlow` den Rohwert 120 und 144 l/h. Die Ansicht erklärt, warum sich der Datensatz nur lesen lässt. Den Dialog schließen und beim nächsten Import **Mit Rückformel** wählen. `PumpBench` als neue Variante mit Kommentar übernehmen.

Bei `PumpFlow` als **Physikalischer Sollwert** zuerst `144,001` eingeben. Dieser Wert liegt zwischen zwei Rohwerten. Für `225` l/h erscheint **Rohwert übernehmen · 150**. Nach der Übernahme die Vorschau prüfen und mit Kommentar speichern. Im exportierten HEX oder S-Record steht an `0x3000` nun `96` statt `78` (hexadezimal). Das Temperaturwort bleibt `01 40`.

[Beide Beispiele](examples/a2l-formula) · [Grammatik, Grenzen und Gegenrechnung](docs/A2L_FORMULA.md)

## Eine Kennlinie mit zwei Längen ausprobieren

In einer Projektkopie als Kalibrierpilot die [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) öffnen. Unter **Import → Dynamische Kennlinie · NO_AXIS_PTS_X** die beiden direkten Beispiele vergleichen. Bei zwei Stützstellen beginnt `FNC_VALUES` an `0x2008`, bei drei an `0x200A`. Beide verwenden dieselbe A2L mit Platz für vier Punkte.

**3 Punkte · PWORD / PLONG** zeigt die indirekte Ablage. `Torque[1]` steht an `0x2082`. Zum Bearbeiten als neue Variante `CurveIndirect` mit Kommentar übernehmen. Struktur und Werte werden zusammen geprüft. Für eigene Daten die A2L samt Einbindungen und ein vollständiges HEX- oder S19-Parameterabbild gemeinsam auswählen.

[Adressen, Patch-Probe und Grenzen](docs/A2L_DYNAMIC_LAYOUT.md) · [Beispiele](examples/a2l-dynamic)

## Zwei Werte an derselben Adresse ausprobieren

In einer Projektkopie die [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) als Kalibrierpilot öffnen. Unter **Import → Gemeinsames Speicherwort · BIT_MASK** die Struktur `flags.a2l` als neue Variante `BitFields` übernehmen. Danach **Import → 2 · Werte prüfen · flags.hex** wählen. Beide Schritte brauchen einen Kommentar.

`FanDuty` von Rohwert 3 auf 5 ändern. Die Lüfterleistung steigt von 30 % auf 50 %, die Heizstufe bleibt bei 6. Beim Export entsteht das Wort `A6 6B`. In der Patch-Probe enthält das Ziel andere Nachbarbits. Dieselbe Änderung ergibt dort `C6 6A`.

[Speicherplan, Gegenprobe und Grenzen](docs/A2L_BIT_MASK.md) · [A2L, HEX und S19](examples/a2l-mask)

## Eingebettete Achsen ausprobieren

In den [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) in einer Projektkopie **Import → Eingebettete Achsen · STD_AXIS → 1 · Struktur prüfen** wählen. Als Kalibrierpilot die neue Variante `DirectMap` mit Kommentar übernehmen. Erneut **Import** öffnen und **2 · Werte prüfen** mit Kommentar übernehmen. Mitgeliefert sind eine Drehzahlachse, eine Temperaturachse und sechs Drehmomentwerte.

`Torque[4]` enthält 300 Nm bei 1.500 rpm und 30 °C. Ändere `Torque.X[1]` von 150 auf 165 und prüfe, welche Zellen jetzt bei 1.650 rpm liegen. Die Anleitung zeigt, wie die Werkstatt eine Patch-Kopie bei einer abweichenden Achse stoppt.

[Speicherplan und Patch-Probe](docs/A2L_STD_AXIS.md) · [A2L, HEX und S19](examples/a2l-std) · [Vom ersten Datensatz zum bezahlten Piloten](docs/PRODUCT_ROADMAP.md#vom-ersten-datensatz-zum-bezahlten-piloten)

## A2L aus mehreren Dateien laden

In den [Kalibrierdaten](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) **Import → Mehrere A2L-Dateien · /include → Beispiel mit vier Dateien prüfen** wählen. Die Vorschau zeigt **elf Parameter** im Modul `ECU`. **Quellen und Prüfsummen (4)** zeigt die Einbindungsfolge und die SHA-256-Werte. Die Vorschau lässt sich ohne Projektänderung schließen.

Für eigene Dateien die Hauptdatei und alle Fragmente gemeinsam auswählen. Bei Unterordnern **Zur Ordnerauswahl wechseln**. Nach dem Import führt die Parameteransicht zur Deklaration mit Datei und Zeile. **Export → ASAM A2L** liefert das aufgelöste Modul. Die unveränderten Originale sind einzeln abrufbar. Projekt- und Auditdateien enthalten den ganzen Satz einschließlich anderer Module.

[Anleitung, Grenzen und Fehlerbeispiele](docs/A2L_INCLUDES.md) · [Vier Beispieldateien](examples/a2l) · [Gegenprüfung](scripts/check-exchange.mjs)

## A2L, CDFX und Patch-Kopien

Unter **Import → E4 · Beispieldateien** stehen vier synthetische Dateien bereit. Den Versuch in einer Projektkopie durchführen.

1. Als **Kalibrierpilot** [bench.a2l](examples/e4/bench.a2l) als neue Variante importieren und danach [values.hex](examples/e4/values.hex) laden. Bei `Torque[4]` müssen 300 Nm bei 1.500 rpm und 30 °C stehen.
2. **Export → CDFX · Profil 1** wählen. Bei `Mode` den Text `Off & idle` auf Rohwert 0 abbilden und die Änderung begründen. Durch Import der CDFX-Datei kehrt der Wert zu `Drive` zurück. Bei `Band` ist `Hot` ein Intervall und erfordert einen expliziten Rohwert.
3. Unter **Prüfung** freigeben. In **Export → HEX / S-Record · Bestehende Datei patchen** [bench.hex](examples/e4/bench.hex) oder [bench.s19](examples/e4/bench.s19) wählen. Für `Torque[0], Torque[1]` ändern sich vier Bytes in drei Datensätzen. Bei ungeklärter Signaturabdeckung abbrechen.

[Profil, exakte Sollwerte und Grenzen](docs/EXCHANGE_PROFILE.md) · Der CDFX-Import erfordert dieselbe xCU, identische A2L und das dokumentierte Profil. Die unabhängige Gegenprobe für den synthetischen Korpus ersetzt keine Abnahme durch ein kommerzielles Zielwerkzeug.

## Integrationsregeln für Orion GT

Zwei einzeln zugelassene Softwarestände können zusammen gesperrt sein. Unter **Fahrzeug → Neuer Stand → Integrationsregeln** kannst du das mit drei synthetischen JSON-Dateien nachvollziehen. Die Dateien stehen auch direkt im aufklappbaren Bereich zum Download bereit.

1. Eine **Kopie des unveränderten Orion-GT-Beispiels** öffnen. Unter **Prüfung** als **Prüfstelle** das Review für Basis begründen und bestätigen. Anschließend als **Kalibrierpilot** die Revision mit Kommentar freigeben.
2. Unter **Fahrzeug** als **Prüfstelle** die Integrationsregeln öffnen. [Beispielmodell](examples/e3/orion-model.json) laden, Zuordnungen prüfen, Aktivierung begründen und bestätigen. Das Modell ist ab jetzt für alle neuen Bündelungen dieses Projekts verbindlich. Ein Wechsel erfordert eine höhere Version für dasselbe Ziel.
3. Als **Kalibrierpilot** die Varianten **Basis** und **Getriebe** wählen. Über **Istbeleg laden** das [unzulässige Paar](examples/e3/workshop-blocked.json) prüfen. Die Regel `GT-01` sperrt die Kombination. Den [zulässigen Istbeleg](examples/e3/workshop-pass.json) laden. Das Prüfprotokoll nennt die geprüften Revisionen.
4. Eine neue Fahrzeug-ID und einen Kommentar eingeben, bündeln und das Manifest speichern. Für eigene Stände die **Istvorlage für Auswahl** mit unabhängig erhobenen Daten vervollständigen. Die Werkstatt liest keine Fahrzeughardware aus.

[Modellformat, Sperren und CLI-Prüfung](docs/INTEGRATION_RULES.md) · Für eine fachliche Freigabe fehlen ein extern bestätigtes Modell und vertrauenswürdige Istbelege.

## Vier Kurzvideos mit interaktiver Schrittfolge

[Kurzvideos im Lernzentrum öffnen](https://upgrade92.github.io/SolveEtCalibra/?film=01) oder in der Werkstatt **Lernzentrum → Kurzvideos** wählen. Wähle einen Schritt und dann **Video abspielen**. Die Kapitelliste und die Pfeile pausieren am gewählten Schritt. Text, Untertitel und Offline-Speicher funktionieren wie bei den sechs Folgen.

| Ablauf | Was du im Beispiel prüfst | Video |
| --- | --- | --- |
| [01 · Winterversuch](https://upgrade92.github.io/SolveEtCalibra/?film=01) | THM_01 ergänzen, ECM_01 und TCM_01 vergleichen und den SHA-256-Wert des gespeicherten Manifests prüfen. | [51 s · WebM](https://upgrade92.github.io/SolveEtCalibra/demos/demo-01-winterversuch.webm) |
| [02 · Delta und Dreiwege-Merge](https://upgrade92.github.io/SolveEtCalibra/?film=02) | Basis und Winter vergleichen, eine Wertänderung begründen und den Konflikt als Calibration Pilot lösen. | [55 s · WebM](https://upgrade92.github.io/SolveEtCalibra/demos/demo-02-delta-merge.webm) |
| [03 · Prüfung und SUMS-Audit](https://upgrade92.github.io/SolveEtCalibra/?film=03) | Vom Engineer über die Type Approval Authority zum Pilot wechseln und beide Entscheidungen im Audit-Log prüfen. Die lokale Simulation dient zur Einführung in den Ablauf rund um UN ECE R156. | [56 s · WebM](https://upgrade92.github.io/SolveEtCalibra/demos/demo-03-sums-freigabe.webm) |
| [04 · Projektkopie und Wiederherstellung](https://upgrade92.github.io/SolveEtCalibra/?film=04) | Zwei Tabs getrennt bearbeiten und nach einem simulierten Dateischaden die externe Sicherung in ein neues Projekt einlesen. | [55 s · WebM](https://upgrade92.github.io/SolveEtCalibra/demos/demo-04-multi-projekt-recovery.webm) |

Alle vier Filme verwenden synthetische Daten und Texteinblendungen ohne Ton. Die Werkstatt lädt beim Start keine Videos. Nach vollständiger Installation des Offline-Caches bleiben alle Schritte als Text verfügbar. Für die Offline-Wiedergabe vorher **WebM speichern** wählen. [Aufnahmen neu erzeugen](docs/demos/README.md)

## Winterversuch mit fünf Steuergeräten

[Winterversuch direkt starten](https://upgrade92.github.io/SolveEtCalibra/?demo=winter) öffnet nur das Beispiel. Dieser Einstieg benötigt keinen Projektspeicher. Er eignet sich zum Vorführen auf einem geteilten Bildschirm. Mit **Zurück zur Werkstatt** gelangst du im selben Tab zum lokalen Projekt. Bei einem Wechsel aus der Werkstatt bleiben Eingaben bis zum Neuladen oder Schließen des Tabs erhalten. Bei einer älteren Offline-Version zunächst den Updatehinweis abwarten und neu laden.

Im [Editor](https://upgrade92.github.io/SolveEtCalibra/?view=editor&lang=de) ist derselbe Versuch unter **Fahrzeug → Winterversuch** verfügbar. Vom Arbeitsplatz aus wähle **Fahrzeug → Fahrzeug konfigurieren → Winterversuch**. Hier bleibt der Projektkopf der Werkstatt sichtbar. **Separat vorführen** öffnet die isolierte Ansicht.

1. Vier von fünf Steuergeräten sind ausgewählt. **THM_01** fehlt und der Nachweis bleibt gesperrt. **Thermik** ergänzen.
2. **Nachweis ansehen** öffnet den synthetischen Folgestand Winter_02 zur Referenz Serie_01. Zwei Revisionshashes haben sich geändert.
3. **ECM_01** öffnen. EgrLimit sinkt von 28 % auf 26 %. Dazu wechselt das Beispielattribut RXSWIN von SIM-001 zu SIM-002. Beide Stände zeigen ihre eigenen Prüfentscheidungen. Unter **TCM_01** steigt ShiftUp von 3.200 auf 3.300 rpm.
4. Über **Manifest speichern** den Nachweis herunterladen und bei **Manifest prüfen** wieder auswählen. Eine Kopie mit einem zusätzlichen Leerzeichen muss abweichen. Über **Beispielprojekt speichern** gibt es das dazugehörige Journal für den lokalen Prüfjob. Der globale Export gehört weiterhin zum eigenen Projekt.

Für eigene Daten unter **Fahrzeug → Neuer Stand** mindestens zwei freigegebene Varianten verschiedener xCUs wählen. Eine Referenz übernimmt die bisher gewählten Variantennamen mit den heute aktuellen Revisionen. Fehlende, zusätzliche oder doppelte xCUs sperren den Folgestand. Ohne Referenz entsteht eine eigene Linie. Nur der Calibration Pilot kann mit Kommentar bündeln. Unter **Nachweise** bleiben frühere Fahrzeugstände abrufbar.

[Analyse der 18 Lücken](docs/ENTERPRISE_GAP_ANALYSIS.md) · [Produktplan und Abnahme](docs/PRODUCT_ROADMAP.md) · [Prüfprotokoll](docs/VALIDATION.md)

## In fünf Minuten ausprobieren

1. Auf dem Arbeitsplatz **Projektübersicht** neben **Gespeicherte Varianten** öffnen. Im unveränderten Beispiel Orion GT fehlen keine Werte. Bei **Basis** ist ein Review offen, **Winter** ist freigabebereit und **Getriebe** ist freigegeben. Die Statuskarten und die Legende filtern die Liste. Über einen Variantennamen lassen sich die Kalibrierdaten direkt öffnen.
2. Unter **Vergleich** die Stände Basis und Winter wählen. Winter hat 100 rpm mehr Leerlaufdrehzahl und 60 rpm mehr Startdrehzahl. Bei EgrLimit unterscheiden sich die Metadaten. Die Zeile aufklappen, um die Änderungen zu sehen. Für einen Zeitvergleich dieselbe Variante auf beiden Seiten wählen und unter **Stand** einen Vorgänger auswählen.
3. **Vergleich als CSV** exportiert alle Treffer des aktuellen Filters mit beiden Revisionshashes und bietet die Prüfsumme getrennt an. Metadaten können vertrauliche Inhalte enthalten. Beide Stände bleiben unverändert.
4. Zum Bearbeiten unter **Kalibrierdaten** in Basis die Leerlaufdrehzahl auswählen, einen Rohwert und eine Begründung eintragen und speichern. Unter **Varianten → Verzweigen & zusammenführen** den Winterzweig zusammenführen. Als Calibration Pilot eine Konfliktseite wählen und die Entscheidung begründen.
5. In **Prüfung** die CB Warning lesen. Im Rollenmenü zur Type Approval Authority wechseln und nach Prüfung den konkreten Stand bestätigen. Zurück als Calibration Pilot den befundfreien Stand freigeben. Änderungen lösen eine erneute Prüfung aus.
6. Unter **Fahrzeug → Fahrzeug konfigurieren** eine ID angeben und die freigegebenen Motor- und Getriebestände bündeln. Unter **Export** das Projekt und die Prüfsumme getrennt sichern. Das **Audit-Log** zeigt den lokalen SUMS-Prüfverlauf. **Druck / PDF** bereitet alle gefilterten Einträge auf.

Für eigene Daten zuerst über **Import** eine A2L-Datei auswählen. Eine weitere xCU anlegen, den aktiven Stand migrieren oder als Administrator ein neues Projekt beginnen. Erst danach HEX oder S-Record auswählen. Bei einer Migration die Klassen ADDED, REMOVED und TYPE_CHANGED kontrollieren. Für reine Wertänderungen gelten die zugewiesenen Parameter- und Gruppenrechte. Ein neues A2L-Projekt erhält eine eigene Ablage.

## Lokale Projekte getrennt bearbeiten

**Projekte** im Kopfbereich öffnet das Verzeichnis dieses Browserprofils. Das bisherige Projekt heißt dort **Stammprojekt**. Sein bisheriger Speicherort und sein Journal bleiben beim Update erhalten. In der Projektkarte stehen der Name aus dem Journal, der lokale Name, die Projekt-ID, der Speicher und der aktuelle Stand.

1. Im Stammprojekt unter **Projekte → Kopie anlegen** einen lokalen Namen wie *Winter Nord* eintragen. **Kopie speichern** kopiert alle gespeicherten Varianten und die Historie. Unbestätigte Formulare bleiben im bisherigen Tab.
2. **In neuem Tab öffnen** und in der Kopie einen Wert ändern. Beide Tabs dürfen eine Variante namens *Basis* haben. **Hier wechseln** startet dagegen den aktuellen Tab neu. Vorher Eingaben speichern. Abbrechen oder Schließen lässt das aktive Projekt unverändert.
3. **Projekte → Sicherung erstellen** und **Projekt als SQLite** oder **Projekt als JSON** wählen. Die Prüfsumme getrennt verwahren. Der Export enthält den Projektnamen aus dem Journal. Die lokale ID und der Verzeichnisname einer Kopie bleiben im Browser.
4. Über **Projekte → Projekt importieren** die Datei wählen, einen freien lokalen Namen vergeben und **Import übernehmen**. Nach dem Öffnen denselben Stand im selben Format erneut exportieren und die Prüfsummen vergleichen. Unter **Import** lässt sich auch das aktive Projekt gezielt ersetzen. Dafür **Aktuelles Projekt ersetzen** wählen und den Verlust des bisherigen Verlaufs bestätigen.
5. Meldet die App einen veralteten Stand, Änderungen im anderen Tab kontrollieren und die Seite neu laden. Bei fehlender Projektdatei eines der angezeigten anderen Projekte ausdrücklich wählen. Die Anwendung erzeugt für einen verlorenen registrierten Stand kein neues Beispiel.

Falls nur die externe Sicherung übrig ist und das Verzeichnis gelesen werden kann, auf dem Fehlerbildschirm **Aus Sicherung wiederherstellen** wählen. Datei und freien lokalen Namen angeben. **Prüfen und als neues Projekt öffnen** liest den Verlauf und legt bei Erfolg eine neue ID an. Die beschädigte Datei bleibt erhalten. Das neue Projekt anschließend über den Projektlink in diesem Browserprofil öffnen. Bei einem beschädigten Verzeichnis kann die Sicherung in einem frischen, zugelassenen Browserprofil importiert werden.

Für eine Vorführung trotz fehlender Stammdatei gibt es zwei Wege. **Winterversuch ohne Projektspeicher öffnen** zeigt nur das Fahrzeugbeispiel. **Separates Beispiel anlegen** startet nach Bestätigung eine eigene lokale Werkstatt mit den synthetischen Daten von Orion GT. Den bisherigen Stand erhältst du nur aus einem erhaltenen Projekt oder seiner Sicherung zurück. Beim nächsten Aufruf der Grundadresse kannst du das zusätzliche Projekt wieder auswählen.

Ein Link auf eine Kopie enthält hinter dem Hashzeichen ihre lokale ID. Das Öffnen setzt denselben Ursprung und dasselbe Browserprofil voraus. Der Link enthält keine Kalibrierdaten. Ohne Projekt-ID öffnet die Werkstatt das Stammprojekt. Für andere Geräte die gesicherte Datei über einen zugelassenen Weg übertragen.

**Sicherungsgrenze.** Lokale Kopien teilen sich das Speicherkontingent. Beim Löschen der Websitedaten können alle Projekte gemeinsam verloren gehen. Jedes benötigte Projekt außerhalb des Browsers sichern. Die Projekttrennung verhindert versehentliche Zuordnungsfehler innerhalb der Anwendung. Alle Projekte desselben Profils bleiben für Anwendungen derselben Origin grundsätzlich zugänglich.

## Vorlagen erstellen und bis zum Fahrzeug verfolgen

1. Im frischen Beispiel **Basis** als Ziel wählen und **Vorlagen → Kaltstart · v1** öffnen. Die Vorschau zeigt die Änderungen von 800 auf 900 rpm für IdleSpeed und von 290 auf 350 rpm für StartSpeed. Die Quelle ist eine feste Revision von Winter. Die aufklappbare Zeile unter Quelle und Ziel zeigt Herkunft, Gültigkeitsbereich und vollständige Hashes.
2. In vorhandenen Projekten bleibt die Bibliothek zunächst leer. Als Calibration Pilot oder Administrator die gewünschte Quellvariante wählen, unter **Vorlagen → Neu** einen Namen vergeben, Parameter mit Werten auswählen und die Auswahl begründen. **Neue Version** übernimmt auf Wunsch dieselben Schlüssel mit den Werten der jetzt aktiven Variante. Frühere Versionen bleiben abrufbar.
3. Die Zielvariante im Kopfbereich wählen. Die xCU muss übereinstimmen. **Identische A2L** verlangt denselben Quelltext. **Kompatible Parameter** erlaubt beispielsweise geänderte Adressen bei gleicher Kennung, gleichem Datentyp, gleicher Einheit und Umrechnung. Ein fehlender Schlüssel, ein fehlendes Schreibrecht oder ein verletzter Zielgrenzwert sperrt die gesamte Übernahme. Auch ausgeblendete Zeilen werden geprüft.
4. Änderungen kontrollieren, begründen und **Vorlage übernehmen** wählen. Suche und Filter ändern nur die Anzeige. Die neue Revision enthält die geänderten Rohwerte. Metadaten und Freigaben werden nicht übertragen. Geschützte Änderungen verlangen ein Review. Die Prüfung und Bündelung zum Fahrzeug erfolgen wie oben beschrieben.
5. Unter **Verwendung** zeigen **Übernahmen** alle Anwendungen der Version, **Aktive Varianten** die heute wirksamen Werte und **Fahrzeugstände** die zum Zeitpunkt der Bündelung wirksamen Werte. Eine spätere manuelle Änderung beendet die Zuordnung für den jeweiligen Schlüssel in dieser Variante. Über **Nachweis als JSON** die vollständigen Zuordnungen exportieren und die Prüfsumme getrennt sichern. Dieser Nachweis kann vertrauliche Kennungen und den Vorlagenkommentar enthalten. Für die Wiederherstellung weiterhin den Projektexport verwenden.

Die Beispielvorlage wird nur beim erstmaligen Anlegen von Orion GT erzeugt.

## Eine Aufgabe vom Auftrag bis zur Prüfung bearbeiten

1. Im Beispiel **Basis** aktivieren. Als Calibration Pilot unter **Aufgaben → Neue Aufgabe** einen Titel eintragen, die Funktionsgruppe **Motor** und den **Calibration Engineer** wählen. Den Auftrag im Kommentar beschreiben. Die Anwendung vergibt eine eindeutige ID. Auch Administratoren können Aufgaben anlegen und zuweisen.
2. Im Rollenmenü zum Engineer wechseln. **Bei mir** zeigt die nächsten eigenen Schritte. **Starten** auswählen, einen Kommentar eintragen und bestätigen. Über **Parameter der Gruppe Motor öffnen** direkt zu den zugehörigen Kalibrierdaten springen. **Zurück zu A-001** führt zur ersten Aufgabe, bei weiteren Aufgaben steht dort die jeweilige ID.
3. **Zur Prüfung geben** bindet die aktuelle Revision. Als Type Approval Authority unter **Bei mir** die Einreichung prüfen. Nach einer Änderung des Standes muss die Aufgabe zur Bearbeitung zurückgegeben und erneut eingereicht werden. Die Zuständigkeit für den gesamten Funktionsumfang wird erneut geprüft.
4. Bei einem Hindernis unter **Nächster Schritt** die Aktion **Eskalieren** wählen und begründen. Pilot und Administrator sehen den Fall unter **Bei mir** und können ihn neu zuweisen. **Gesamtes Projekt** bezieht alle Varianten ein. Vor einem Eingriff an einem anderen Stand dessen Variante aktivieren.
5. Der **Verlauf** dokumentiert je Schritt Rolle, Revision, Kommentar und Ereignis. Ein Aufgabenabschluss lässt das formale Review unter **Prüfung** und die Freigabe des Kalibrierstands unberührt. Die lokale Aufgabenliste verschickt keine Nachrichten. Für die Zuweisung an den Engineer sind bereits vorhandene Schreibrechte für alle Parameter der Gruppe erforderlich.

## Eine Variante mit einer Gruppe vergleichen

Unter **Vergleich → Variantenprüfung** steht die im Kopfbereich aktive Variante im Mittelpunkt. Nur Varianten derselben xCU auswählen, die fachlich zum Einsatzzweck passen. **Gruppe prüfen** zeigt für jeden Parameter, wie viele Referenzwerte nutzbar sind. Mit **Einzelwerte** lassen sich die beteiligten Stände und die Gründe für Ausschlüsse prüfen. Das Auswählen oder Entfernen einer Referenz verwirft die Anzeige der bisherigen Ergebnisse.

Für die statistische Einordnung sind mindestens vier verschiedene, vom Ziel abweichende Referenzrevisionen mit kompatiblen, vorhandenen und innerhalb ihrer A2L-Grenzen liegenden Werten erforderlich. Die kleine Orion-GT-Demo hat anfangs nur eine weitere Motorvariante. Daher zeigt sie zunächst **Ohne Wertung**. Ein gemeinsamer Ursprung kann die Aussagekraft einer Gruppe auch bei mehreren Revisionen einschränken.

Das blaue Feld zeigt die mittleren 50 % der Referenzwerte. Der Punkt zeigt den Wert der aktiven Variante. Ein Punkt außerhalb des berechneten Bereichs ist ein Prüfhinweis. Die Gruppenwahl bleibt flüchtig. Für die Freigabe und das Kommando `check:project` gelten die festen Prüfregeln des Projekts.

## Lokal bauen und prüfen

Node.js 24 mit npm und ein aktueller Browser mit Web Crypto, Web Locks, WebAssembly und IndexedDB werden benötigt. Für die unabhängigen Dateitests in `npm test` zusätzlich Python 3.9 oder neuer als `python3` bereitstellen. `npm run check:exchange` nutzt ergänzend GNU `objcopy` aus Binutils. Die Web-App benötigt diese Werkzeuge nicht.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Den vom Preview-Server ausgegebenen localhost-Link öffnen. Der Build in `dist/` enthält relative Pfade, lokale Schriften, Worker, SQLite WASM, Lizenztexte und den Offline-Cache. HTTPS oder localhost verwenden. Nach vollständiger Installation des Service Workers funktioniert der Neustart ohne Netzwerk. Für Entwicklungsarbeit gibt es `npm run dev`. Das Offline-Verhalten am Produktionsbuild testen.

```sh
npx playwright install --with-deps chromium
npm run e2e
npm audit --audit-level=high
```

`npm run check:learning` spielt alle 69 Schritte nach. `npm run record:learning` erzeugt die sechs Folgen neu, `npm run record:demos` die vier Kurzvideos. Dafür zusätzlich FFmpeg mit libass und libvpx, ffprobe und DejaVu Sans installieren. [Aufbau und Grenzen](docs/demos/README.md)

Playwright prüft die gebaute Anwendung unter `/SolveEtCalibra/`. Für eine vorhandene Chromium-Installation kann PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH gesetzt werden. Das Testverfahren und die Ausführungsgrenzen stehen im [Prüfbericht](docs/VALIDATION.md).

## Ein Kalibrierprojekt lokal oder in einer eigenen Pipeline prüfen

Über **Export → Projekt als JSON** einen Snapshot außerhalb des öffentlichen Repositorys speichern. Der folgende Aufruf benötigt Node 24 und die installierten Abhängigkeiten einschließlich Vite. Der Pfad ist ein Beispiel. Die Prüfung läuft ohne Browser und schreibt keine Änderungen in das Projekt.

```sh
npm run --silent check:project -- ../projekt.json
npm run --silent check:project -- ../projekt.json --variant Winter
npm run --silent check:project -- ../projekt.json --variant Getriebe --require-released
```

Der Prüfer validiert die gesamte Ereigniskette und spielt auch bei einer Variantenauswahl alle Befehle nach. Standardmäßig müssen alle ausgewählten Varianten vollständig, befundfrei und ohne offenes Review sein. Mit `--require-released` zählt ausschließlich eine für den aktuellen Revisionshash protokollierte Freigabe. Bei aktiver Berichtspflicht verlangen beide Modi zusätzlich einen aktuell gültigen bestandenen Bericht. Das optionale Feld `bench` gibt je Variante `PASS`, `MISSING`, `FAIL`, `EXPIRED`, `POLICY` oder `REVOKED` aus.

| Exitcode | Bedeutung |
| ---: | --- |
| 0 | Alle gewählten Varianten erfüllen die Regel |
| 1 | Aufruf oder Datei ungültig, Journalprüfung fehlgeschlagen, Projekt leer, Variante unbekannt oder Prüfer nicht verfügbar |
| 2 | Gültiges Projekt, mindestens eine Variante verfehlt die Regel |

Die Standardausgabe enthält genau ein JSON-Objekt mit `version` und `ok`. Bei gültigen Eingaben folgen `policy`, der Journal-Endhash `head` und `variants` mit Status, Befundzahlen, Reviewpflicht und Ergebnis `passed` je Stand. Nur bei einer Ablehnung kommt `rejected: true` hinzu. Die Begründung bleibt im Projekt und seinen Audit-Ausgaben. Andernfalls benennt `error` die Fehlerklasse. Die öffentliche CI testet diese Schnittstelle mit synthetischen Projekten. Interne Varianten- und xCU-Kennungen sowie Hashes gehören in geschützte Protokolle. Ein lokal gespeicherter Freigabevermerk belegt keine Identität.

### Einen früheren Fahrzeugstand unabhängig vom aktuellen Zweig prüfen

Beide Dateien aus dem Winterversuch außerhalb des Repositorys ablegen. Im Repository mit installierten Abhängigkeiten ausführen, die Pfade bei Bedarf anpassen.

```sh
npm run --silent check:project -- ../Winterversuch.json --vehicle Winter_02 --baseline Serie_01 --manifest ../Fahrzeug-Winter_02.json
```

Dieser Modus verlangt `--vehicle` und `--manifest` zusammen. `--baseline` fordert optional eine bestimmte Referenz. Für einen verpflichtenden Folgestand diesen Schalter immer setzen. Die aktuellen Variantenfilter sind in diesem Modus unzulässig. Der Prüfer validiert zuerst das gesamte Projekt einschließlich aller späteren Ereignisse und berechnet danach den historischen Nachweis. Das Ergebnis enthält den Hash des Fahrzeugereignisses, die Anzahl der xCUs, die erwartete SHA-256-Prüfsumme, `manifestMatches` und `baselineMatches`. Ohne angeforderte Referenz ist die letzte Bedingung immer erfüllt.

| Exitcode | Fahrzeugprüfung |
| ---: | --- |
| 0 | Dateibytes und gegebenenfalls verlangte Referenz und Modellprüfsumme stimmen überein |
| 1 | Aufruf oder Datei unbrauchbar, Fahrzeug unbekannt oder Journal ungültig |
| 2 | Gültiges Projekt, Nachweis, angeforderte Referenz oder Modellprüfsumme weicht ab |

Für verbindliche E3-Prüfungen zusätzlich `--model-sha256` mit der unabhängig festgelegten Sollprüfsumme angeben. Ein Stand ohne Modell verfehlt diese Bedingung ebenfalls. [Beispielaufruf](docs/INTEGRATION_RULES.md)

Die Datei enthält Projekt- und Zweignamen, Prüfattribute, Zeitpunkte und Rollen. Vertraulich aufbewahren. Eine Neuspeicherung mit anderer Formatierung ändert die Bytes. Ein Treffer belegt die Übereinstimmung mit dem vorgelegten Projekt. Für Echtheit, tatsächlichen Einbau und technische Kompatibilität braucht es weitere Belege. Ein Manifest allein kann kein Projekt wiederherstellen.

## Leistung prüfen

Das Projekt und die Umrechnungstabellen bleiben im Worker. Die Parameterliste zeigt acht Zeilen und die Details einer Auswahl. Die Prüfung lädt je 50 Befunde nach. Für den Audit-Druck werden alle Treffer des aktuellen Filters geladen.

Nach dem Produktionsbuild misst `node scripts/measure.mjs` die Antwortgrößen und in separaten Durchläufen die Bildabstände. Mit `MEASURE_PHASES=1` erfasst das Skript für jeden Schritt die Zeit bis zur Antwort, zur Aktualisierung der Seite und zum folgenden Animationsframe. Die [Messwerte und Grenzen](docs/VALIDATION.md#messung-des-worker-protokolls) zeigen auch den Test mit 100.000 Parametern.

Mit `MEASURE_HISTORY=1 MEASURE_DASHBOARD=1 MEASURE_RUNS=3 node scripts/measure.mjs` werden zusätzlich ein Offline-Neustart und die Projektübersicht für 200 synthetische Varianten geprüft. Mit `MEASURE_PEERS=1` im selben Aufruf kommt die Variantenprüfung hinzu. Zum Abschluss muss der JSON-Export bytegleich mit der Eingabe sein.

## GitHub Pages

[Pages-Einstellungen](https://github.com/Upgrade92/SolveEtCalibra/settings/pages) öffnen und als Veröffentlichungsquelle **GitHub Actions** wählen. Der [Workflow](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) prüft Pushes auf main und Pull Requests. Er veröffentlicht bei erfolgreicher Prüfung von main oder manuellem Start auf main das Verzeichnis dist. Zieladresse nach erfolgreichem Deploy ist [upgrade92.github.io/SolveEtCalibra/](https://upgrade92.github.io/SolveEtCalibra/). Auch ohne Pages steht der gebaute Stand im erfolgreichen Prüfjob als Artefakt zur Verfügung.

Bei jedem Build entsteht `sbom.cdx.json` mit npm-Abhängigkeiten, SQLite-Laufzeitversion und Prüfsumme des WASM-Moduls. Die CI archiviert die Stückliste getrennt von den statischen Dateien. Private Kalibrierungen gehören weder in dieses öffentliche Repository noch in CI-Artefakte.

**Aktualisieren bei Offline-Nutzung** Die Anwendung lädt neue Versionen beim Online-Aufruf im Hintergrund. Nach vollständiger Installation verwenden neu geöffnete oder neu geladene Tabs die neue Ausgabe. Bestehende Tabs bleiben offen. Den eigenen Entwurf vor dem Neuladen speichern. Wer noch eine ältere Ausgabe ohne Updatehinweis sieht, öffnet die Seite online und lädt sie nach abgeschlossener Installation erneut. Die lokalen Browserdaten enthalten das Projekt und sollten erhalten bleiben.

## Unterstütztes Datenprofil

| Bereich | Geprüftes Verhalten und Grenzen |
| --- | --- |
| A2L | UTF-8, ein PROJECT, lokale Dateisätze mit [`/include`](docs/A2L_INCLUDES.md), explizite Modulauswahl bei mehreren MODULE-Blöcken, Blockstruktur, Kommentare, CHARACTERISTIC, AXIS_PTS, MOD_PAR mit Version, EPK, Adressen, Systemkonstanten und Speichersegmenten, Funktionsgruppen, MOD_COMMON-Byteordnung und direkte RECORD_LAYOUT mit einem Feld oder dem [Profil für eingebettete Achsen](docs/A2L_STD_AXIS.md). Der Export behält den Projektrahmen und das ausgewählte Modul einschließlich Kommentaren. Die TypeScript-Schnittstelle serializeA2L unterstützt zusätzlich validierte Feldänderungen in den fünf Kernblöcken. |
| Kompatibilität | [A2L.06](docs/A2L_COMPATIBILITY.md) prüft Kalibrierobjekte und Zellen getrennt mit Quelle, Zeile, Adresse und Einstufung. Reine Diagnose ohne Schreibrechte. |
| Vollabbild | [A2L.07 und A2L.07b](docs/PARTIAL_IMAGE.md) prüfen HEX, S-Record und explizit zugeordnetes BIN im Lesemodus. Maximal 96 MiB Bildtext oder 32 MiB BIN, 32 MiB kartierte Adressen, 512 KiB belegte Kalibriersegmentdaten und 4.096 Zellen. |
| Bildabhängige Layouts | [A2L.04](docs/A2L_DYNAMIC_LAYOUT.md) für `CURVE` und `MAP` mit `STD_AXIS`, Zählern, expliziter Ausrichtung, Reserven und `STATIC_RECORD_LAYOUT`. Absolute `PWORD`- und `PLONG`-Ziele nur im selben eindeutig deklarierten Datensegment. |
| Bitfelder | [`BIT_MASK`](docs/A2L_BIT_MASK.md) für direkte, vorzeichenlose Einzelwerte. Gemeinsame Speicherwörter nur mit disjunkten Masken. Unbelegte Bits stammen aus dem bestätigten Parameterabbild oder beim Patch aus der Zieldatei. |
| Werte | Skalare und feste Blöcke, Kennlinien und Kennfelder mit festen, gemeinsam referenzierten und eingebetteten Achsen mit fester oder aus dem Bild gelesener Punktzahl. Flache Schlüssel bleiben in Speicherreihenfolge. Die Anzeige löst die Achsenkoordinaten auf. Vorzeichenbehaftete und vorzeichenlose 8-, 16-, 32- und begrenzt 64-Bit-Werte, IEEE Float32 und Float64. Nur exakt darstellbare, endliche Werte. |
| Formeln | [`FORMULA` und `FORMULA_INV`](docs/A2L_FORMULA.md) mit begrenzter Grammatik. Schreiben erfordert die vollständige Rückprüfung eines ganzzahligen 8- oder 16-Bit-Typs. Ohne Rückformel oder bei breiteren Typen ist nur eine lokale Vorschau möglich. |
| Umrechnung | Identität, LINEAR, linear invertierbare RAT_FUNC, numerische COMPU_TAB mit TAB_INTP und TAB_NOINTP, TAB_VERB mit COMPU_VTAB und COMPU_VTAB_RANGE. Text wird nur bei eindeutigem Einzelwert zurückgerechnet. Bei fehlender Byteordnung gilt MSB_LAST. |
| Grenzen | Kein vollständiger ASAM-Validator. `#include`, herstellerspezifische Adressierung, Zeigerketten, `BIT_OPERATION`, Masken auf Blöcken oder Achsen und beliebige Formelauswertung sind nicht freigegeben. Erweiterungsblöcke können im Quelltext erhalten bleiben, ohne semantisch ausgewertet zu werden. |
| Intel HEX / S-Record | HEX 00–05 und S0–S3, S5–S9 mit Längen-, Adress-, Zähl- und Prüfsummenkontrollen. Die Kalibrierung übernimmt nur vollständige definierte Werte. Der normale Export erzeugt ein neues Parameterabbild. Patch-Kopien bewahren alle fremden Bytes und ursprüngliche Metadaten. |
| CDFX | [Profil 1](docs/EXCHANGE_PROFILE.md) für vollständige Werte mit Einheiten, Achsen und Qualitätsmetadaten. Ein Wiederimport ändert weder Rechte noch frühere Freigaben. |
| Portabilität | Kanonisches JSON und SQLite-Datenbankabbild mit validiertem Replay. Für Wechsel der SQLite-Engine JSON verwenden. Abweichende DB-Abbilder werden abgelehnt. |
| Audit | JSON mit Journal, CSV und Markdown als Zusammenfassungen. PDF über Browserdruck. Der lokale SHA-256-Vergleich erkennt keine vollständige Neuschreibung ohne vertrauenswürdige Referenz. |
| Größen im regulären Import | Maximal 100.000 aufgelöste Parameter, acht Millionen Zeichen A2L, 16 MB Bildtext, zwei Millionen adressierte Bytes, 64 MiB Snapshots, 50.000 Ereignisse beim Replay. Diese Eingabegrenzen sind keine Zusage über Laufzeiten oder Gerätespeicher. |

A2L-Dateien vor realer Nutzung unabhängig gegen die [ASAM-Spezifikation](https://www.asam.net/standards/detail/mcd-2-mc/) und Referenzdaten prüfen. Grenzwerte und statistische Befunde sind Entscheidungshilfen. Das System enthält keine fahrzeugspezifische Sicherheitsvalidierung.

## Entwurf und Nachweise

- [Produktplan und nächste Abnahmekriterien](docs/PRODUCT_ROADMAP.md)
- [Architektur](docs/ARCHITECTURE.md) und [formale Spezifikation](docs/FORMAL_SPECIFICATION.md)
- [Teststrategie](docs/TEST_STRATEGY.md), [Gate 0](docs/GATE_0.md) und [Prüfbericht](docs/VALIDATION.md)
- [EU-Einordnung](docs/EU_COMPLIANCE.md), [technische Dokumentation](docs/TECHNICAL_DOCUMENTATION_EU.md) und [Sicherheitsmeldungen](SECURITY.md)
- [Fortschritt](PROGRESS.md) und [maschineller Arbeitsstand](docs/AGENT_STATE.json)

## Lizenz

Die eigenen Inhalte dieses Repositorys stehen ab diesem Lizenzstand unter der [GNU Affero General Public License, Version 3](LICENSE) (`AGPL-3.0-only`). Bereits erteilte Rechte an früheren Ständen bleiben bestehen. Drittanbieter behalten ihre Lizenzen, die im Build unter `THIRD_PARTY_NOTICES.txt` aufgeführt sind.

Kommerzielle Nutzung ist unter der AGPL möglich. Für eine abweichende Lizenz des Kerns und geplante proprietäre Enterprise-Dienste gelten die Voraussetzungen in [COMMERCIAL.md](COMMERCIAL.md). Dort sind auch die Quellcodepflichten bei geänderten Netzwerkfassungen erläutert.

# Produktplan · SolveEtCalibra

[OEM-Pilot und Abnahmebogen](OEM_PILOT.md) · [18 Ausgangsbefunde und OEM-Vergleich](ENTERPRISE_GAP_ANALYSIS.md) · [Prüfprotokoll](VALIDATION.md) · [Entwicklungsstand](../PROGRESS.md)

## Auffindbarkeit der Anwendung · 01.01.2027

**SEO.01 · [Suchmetadaten und Sitemap](SEO.md).** Die Werkstatt bleibt der direkte Einstieg für beide Sprachen. Die Sitemap führt ausschließlich die kanonische Startadresse. Titel, Beschreibung, strukturierte Daten und Vorschaugrafik sind ohne JavaScript verfügbar. Die Google Search Console ist laut Projektinhaber eingerichtet. Die Indexierung bleibt offen. Die fachlichen Pilotabnahmen bleiben offen.

## Technischer Stand am 01.01.2027

E1 und E2 sind als lokale Vorführung und Projektverwaltung umgesetzt. [Direkt zum Winterversuch](https://upgrade92.github.io/SolveEtCalibra/?demo=winter) · [Prüfergebnisse und Grenzen](VALIDATION.md). G01–06 sind für das geprüfte lokale Profil abgedeckt. Bei G17 sind die Trennung und das Rückspielen geprüft. Lastabnahme und Betreiberübung stehen aus. Der lokale Regelpfad für G07–08 ist mit einem synthetischen Modell umgesetzt. Für E4.5 sind die [vier Kurzvideos und ihre interaktive Schrittfolge](demos/README.md) vorgezogen. Das [lokale Austauschprofil 1](EXCHANGE_PROFILE.md) ist für den synthetischen Korpus umgesetzt. Der [lokale E5-Ablauf](VARIANT_SERIES.md) umfasst die 200er-Serie und revisionsgebundene Prüfberichte für G11–13. Ein fachlich freigegebenes E3-Modell, der E4-Gegenimport im Zielwerkzeug, reale Prüfstandsdaten, die Abnahme durch Fachanwender, der private E6-Dienst, die Zielsystemabnahme und das Pilotpaket sind offen.

Die lokale Werkstatt einschließlich der Austauschfunktionen ist auf Deutsch und Englisch bedienbar. Der [englische Einstieg](../README.en.md) führt zu sechs Aufnahmen mit englischer Oberfläche und 69 zweisprachigen Kapiteln. Die vier deutschen Kurzvideos mit 50 Kapiteln bleiben erreichbar. Der [öffentliche E6-Entwurf](ENTERPRISE_CONTRACT.md) umfasst die API-Beschreibung, synthetische Vertragstests, den [Abgleich von Antwortfolgen](ENTERPRISE_CONFORMANCE.md) und die [Prüfung der Wiederherstellung](ENTERPRISE_RECOVERY.md). Für E7 sind der [Ereignisvertrag für ALM-Brücken](ALM_EVENTS.md), der [synthetische Rundlauf für Kalibrierdaten](EXCHANGE_ROUNDTRIP.md) und der [Nachweisindex für Tool-Qualifizierung und SUMS](QUALIFICATION_EVIDENCE.md) lokal prüfbar. Der [durchgängige Referenzfall](CHANGE_TRACE.md) verbindet außerdem einen Auftrag mit zwei Fahrzeugständen. Der [Pilotversuch mit sechs Prüffallpaaren](PILOT_CASES.md) ist als synthetische Übung mit zwei Teams verfügbar. Die [Qualifizierungsvorlagen](QUALIFICATION_KIT.md) verbinden sieben Fehlwirkungen mit reproduzierbaren Prüfungen des lesenden Referenzfalls. In E8 prüft der [Abnahmebogen für die Pilotübergabe](PILOT_HANDOFF.md) sechs Pflichtpunkte, die Zielzeiten und einen Abweichungsabschluss am selben Auftrag. Eine zweite Sitzung prüft das [Pilotarchiv](PILOT_ARCHIVE.md) und wiederholt den Befund lokal. Die [synthetische Betriebsprobe](PILOT_RUNBOOK.md) prüft im selben Auftrag die Rückkehr zur vorherigen Werkzeugversion nach einem fehlgeschlagenen Update. Die E6-Betriebsabnahme und der Einsatz realer Adapter bleiben offen.

## Variante C · Arbeitsplatz und Fachansicht

**Entscheidung vom 28.12.2026.** Vor der Betriebsprobe P4.34 steht die Orientierung für neue Anwender. Der Arbeitsplatz beantwortet drei Fragen. An welchem Projekt arbeite ich? Was muss ich prüfen? Wo kann ich den Ablauf an einem Beispiel lernen? Der Parametereditor behält seine dichte Fachansicht. Die Werkstatt und die unabhängigen Übungen müssen auch nach einem Sprachwechsel erkennbar getrennt bleiben.

| Schritt | Umfang | Abnahme und Stopp |
| --- | --- | --- |
| UX.01 · umgesetzt | Arbeitsplatz, sechs Aufgabenbereiche, Projektwechsel, aktive Variante, offene Aufgaben, Journal und getrennte Referenzfälle. Direkteinstieg in die Fachansicht. | Archiv in höchstens zwei Auswahlaktionen. Keine unsichtbaren Fokusziele im geschlossenen Menü. Weiterarbeiten im selben Tab erhält die Eingaben. Ein Stand aus einem anderen Projekt oder ein verschwundener Entwurf stoppt die Veröffentlichung. |
| UX.02 · umgesetzt | Übergreifende Suche mit Tastaturzugang, gruppierten Treffern für Parameter, Projekte, Aufträge und Nachweise sowie kontextabhängigen Aktionen. | IDs und Bezeichnungen in DE und EN finden. Quelle und Gültigkeitsbereich vor dem Öffnen sichtbar. Keine automatische Projektumschaltung oder Änderung. Mehrdeutiges erfordert Auswahl. |
| UX.03 · Kernweg umgesetzt, native Abnahme offen | [Tastaturweg und Prüfprotokoll](ACCESSIBILITY.md) für Arbeitsplatz, Suche, Editor und Dialoge. WCAG 2.2 AA bleibt das Ziel. Die Prüfung mit nativem Screenreader und echtem Browserzoom steht aus. | Je Kernablauf dokumentierter Test mit Tastatur und Screenreader, zusätzlich automatisierte Prüfungen und Sichtkontrolle. Blockierte Bedienung stoppt. Ein grüner Automatentest allein belegt keine Konformität. |
| UX.04 · umgesetzt | [Geführte Anwenderreise mit `CR-291`](GUIDED_TRACE.md) vom Auftrag über Delta und Rückimport zu den Fahrzeugständen, Widerruf, Übergabe und Archiv. | Jeder Schritt erklärt die Entscheidung und verlinkt den Beleg. Vor- und Rückwärtssuche führen zum selben Stand. Kein stiller Wechsel des Auftrags. |
| UX.05 · umgesetzt | [Lernzentrum](LEARNING_CENTRE.md) mit sechs reproduzierbaren Folgen, englischer Oberfläche, Untertiteln, zweisprachiger Schrittfolge und wählbarem Offline-Download. Die vier Kurzvideos sind seit UX.07 im selben Player verfügbar. | Kapitel, Untertitel, Offline-Wiedergabe und Text ohne Video prüfen. Keine Filmübertragung beim normalen Start. Veraltete oder vom Beispiel abweichende Schritte sperren die Folge. |
| UX.05a · Werkstatt ergänzt | [Gruppierte Navigation, Sperrhinweise, begründete Ablehnung und ein vollständigeres Beispiel](WORKSPACE.md#das-neue-beispiel-öffnen) vor der Feldprüfung. | Gleiche Ziele und Fußzeile in allen Werkzeugen. Ablehnung darf weder als offenes Review noch als Freigabe erscheinen. Stopp bei Datenverlust, falscher Revisionsbindung oder einer ausführbaren gesperrten Aktion. |
| UX.06 · P1 · Technik umgesetzt, Feldprüfung offen | [Erstnutzung](FIRST_USE.md) mit fünf neuen Fachanwendern beobachten. Hilfe, Irrwege, Abbrüche, Zeit und fachliche Fehler erfassen. | Erst nach fünf Sitzungen mindestens vier selbstständige Lösungen. Selbst gefundene Hilfe ist zulässig. Jede falsche Freigabe von B oder C stoppt die Abnahme sofort. Ergebnisse getrennt vom [OEM-Versuch](OEM_PILOT.md) protokollieren. |
| UX.07 · umgesetzt | [Zehn Lernvideos](LEARNING_CENTRE.md) in einem Player und Rückkehr zum Entwurf im selben Tab. | [Browserfälle](../e2e/in-app-navigation.spec.ts) für Direktlink, Tastatur, Verlauf, Übungsdaten und Offline-Kopie. Stopp bei ungefragtem Tabwechsel, verlorenem Entwurf oder Vermischung von Beispiel und Projekt. |

**UX.01 · [Arbeitsplatz](WORKSPACE.md).** Der [Test des Arbeitsplatzes](../tests/workspace-home.test.ts) legt Ziele, Direkteinstieg und Zählweisen fest. `src/workspace-home.ts` bündelt die Navigation. `src/WorkspaceHome.tsx` bezieht die vorhandenen lesenden Abfragen für Übersicht, Aufgaben und Journal. `src/App.tsx` hält den vorherigen Arbeitsbereich im Tab und steuert den Fokus. Die [Browsertests](../e2e/workspace-home.spec.ts) prüfen beide Sprachen, schmale Ansichten, tatsächliche Übergänge und Offline-Betrieb. Bestehende Editorfälle und der Recorder nutzen den Direkteinstieg. [Messwerte und Prüfumfang](VALIDATION.md).

**UX.02 · [Übergreifende Suche](WORKSPACE.md#werkstatt-durchsuchen).** [Modultests](../tests/workspace-search.test.ts) und [Browsertests](../e2e/workspace-search.spec.ts) behandeln gleichnamige Treffer, Sprachwechsel, Kataloggrenzen, die Rückkehr zu offenen Entwürfen und den gezielten Aufruf eines Belegs. Die Suche liefert je nach Quelle eine andere Aktion. Andere Projekte bleiben bis zur expliziten Auswahl geschlossen. Lokale Aufträge und synthetische Beispiele bleiben auch bei gleicher ID getrennt.

**UX.03 · [Zugänglichkeit](ACCESSIBILITY.md).** [Sieben Browserfälle](../e2e/accessibility.spec.ts) prüfen den Fokus am aktiven Entwurf, Dialoge, Tastatur, Statusmeldungen, Kontrast, reduzierte Bewegung und Umbruch bis 320 CSS-Pixel. Die manuell ausgewerteten Sprachprotokolle des virtuellen Screenreaders und die offenen nativen Gegenproben bleiben dem jeweiligen Ablauf zugeordnet. Neue Wege übernehmen diese Prüfungen. Die Abnahme mit den tatsächlich verwendeten Hilfsmitteln steht aus.

**UX.04 · [Vom Auftrag zum Pilotarchiv](GUIDED_TRACE.md).** Die acht Schritte führen in beiden Sprachen von `CR-291` über den CDFX-Rückimport und die Fahrzeugstände zum Archiv. [Modultests](../tests/guided-trace.test.ts) prüfen die Bindung an einen Auftrag und die unveränderte historische Entscheidung. [Browserfälle](../e2e/guided-trace.spec.ts) prüfen Rückwärtssuche, falsche Belege, lokale Entwürfe, Fokus, Status, Originaldateien und den Offline-Weg. B und C bleiben nach dem Widerruf zur Nachprüfung markiert.

**UX.05 · [Lernzentrum](LEARNING_CENTRE.md).** Getting Started (90 s), Calibration & Variants (120 s), Vehicle Integration (90 s), Review & Release (120 s), End-to-End Traceability (150 s) und Pilot & Evidence (120 s) sind abrufbar. Die [Modultests](../tests/learning-centre.test.ts) prüfen Zeitachsen, zweisprachige Untertitel, Beispieldaten und Dateien. Die [Browserfälle](../e2e/learning-centre.spec.ts) bedienen alle 69 Ziele, prüfen den lokalen Entwurf und spielen jede einzeln gespeicherte Folge ohne Netz ab. Widersprüche im Beispiel, veraltete Aufnahmen oder ein automatischer Filmabruf beim Start stoppen die Abnahme.

**UX.06 · [Beobachtete Erstnutzung](FIRST_USE.md).** Neutraler Arbeitsauftrag und separate Moderation sind auf Deutsch und Englisch verfügbar. Die [Modultests](../tests/first-use.test.ts) prüfen die Wertung. Die [Browserfälle](../e2e/first-use.spec.ts) prüfen Zeitmarken, Tastaturweg, Wiederaufnahme und die Trennung von Probelauf und Feldreihe.

**UX.06 · Feldprüfung zurückgestellt · 0 von 5 Feldsitzungen.** Fünf neue Fachanwender sollen ohne Vorführung am selben Versionsstand die Folgen des Widerrufs für `CR-291` bestimmen, vom Fahrzeug zur Änderung zurückfinden und die frühere Entscheidung einordnen. Hilfe, Eingriffe und Belege privat auswerten. Abbrüche bleiben in der Reihe. Fehler, Korrektur und Wiederholungsprüfung getrennt dokumentieren. Automatisierte Tests zählen nicht als Teilnehmende.

**UX.07 · Einheitliche Navigation.** Die bisherigen Adressen der vier Kurzvideos und sechs Folgen bleiben gültig. Beide Gruppen teilen Kapitelwahl, Untertitel, Offline-Speicher und Rückweg. Der Winterversuch nutzt einen eigenen Worker. Parallele Projekte und bewusst in einem anderen Tab geöffnete Links bleiben möglich. Die Feldprüfung UX.06 bleibt offen.

**A2L.01 · [Lokale Dateisätze](A2L_INCLUDES.md) umgesetzt.** Am synthetischen Prüfstand liefern Einzeldatei und verschachteltes `/include` dieselben elf Werte und Adressen. Quellorte, Einbindungsfolge, Originalbytes und Prüfsummen bleiben im Projekt nachvollziehbar. [Tests im Browser](../e2e/a2l-includes.spec.ts) und [Gegenprüfung der Bildformate](../scripts/check-exchange.mjs) sichern diesen Umfang ab.

**A2L.02 · [Eingebettete Achsen](A2L_STD_AXIS.md) lokal umgesetzt.** Direkte Kennlinien und Kennfelder mit explizit festen Stützstellenzahlen. [Tests](../tests/a2l-std-axis.test.ts) prüfen u. a. Speicherpositionen, Byteordnung, Segmentende, Achsenrichtung und den Schutz fremder Bytes. [Browserfälle](../e2e/a2l-std-axis.spec.ts) verbinden Beispiel, Bearbeitung, Offline-Wiederanlauf und Export. Die unabhängige fachliche Bestätigung an Originaldaten steht aus.

**A2L.03 · [Gemeinsames Speicherwort](A2L_BIT_MASK.md) lokal geprüft.** `BIT_MASK` für direkte vorzeichenlose Einzelwerte, einschließlich nicht zusammenhängender Masken. Einzeländerung, gemeinsame Änderung, abweichendes Patch-Ziel, gesperrte Fremdbits und Wiederanlauf sind durch [Modultests](../tests/a2l-bit-mask.test.ts), [Browserfälle](../e2e/a2l-bit-mask.spec.ts) und [Gegenrechnung](../scripts/check-exchange.mjs) belegt. Ein realer Gegenimport steht aus.

**A2L.04 · [Dynamische und indirekte Speicherlayouts](A2L_DYNAMIC_LAYOUT.md) lokal geprüft.** Zwei Längen derselben Kennlinie, kompakte und statische Kennfelder, Ausrichtung, Reserven sowie absolute `PWORD`- und `PLONG`-Ziele innerhalb desselben Segments. [Modultests](../tests/a2l-dynamic-layout.test.ts), [Browserfälle](../e2e/a2l-dynamic-layout.spec.ts) und [unabhängiger Bytevergleich](../scripts/check-exchange.mjs) decken beide Bytefolgen und beide Bildformate ab. Ein anderer Zeiger sperrt die Patch-Kopie auch bei identischen Zielwerten.

**A2L.05 · [Formelauswertung](A2L_FORMULA.md) lokal geprüft.** `FORMULA` und `FORMULA_INV` für Temperatur und Pumpenförderung. Bei 8- und 16-Bit-Ganzzahlen prüft die Werkstatt sämtliche Rohcodes auf eindeutige Rückrechnung. Die Vorschau zeigt gesperrte Werte mit Grund. Für beide Beispiele sind 1.017 Werte und die Dateiadressen unabhängig gegengerechnet.

**A2L.06 · [Kompatibilitätsbericht](A2L_COMPATIBILITY.md) lokal geprüft.** Drei synthetische Referenzen mit fünf Objekten und 23 Speicherzellen. Der Bericht weist Herkunft, Einstufung und Gründe aus. Die Anteile schreibbarer Objekte und Zellen erscheinen erst bei vollständigem Einzelabgleich. Abbruch oder unbekannter Umfang ergeben „Abdeckung offen“. Die Diagnose erteilt keine Schreibrechte. Mindestens drei freigegebene Quellen je Zielversion bleiben für die Feldabnahme erforderlich.

**E7.1a · [Unabhängigen Gegenimport vorbereiten](TOOL_READBACK.md) lokal geprüft.** Die Vorprobe bindet einen getrennt gesicherten Prüfplan, A2L, Parameterabbild, CDFX, Beleg und Rücklesung an dieselbe Werkzeugversion und denselben Prüfbereich. Der unabhängige Python-Leser bestätigt elf übereinstimmende Zellen und den gezielten Achsentausch bei `Torque[4]`. Fehlender Rohwert, verschobene Adresse und zurückgegebene Übergabe stoppen. E7.1 bleibt bis zur originalen Rücklesung im benannten Zielwerkzeug offen.

**E7.2a · [Projektübergreifender Prüfplan](EVIDENCE_PLAN.md) lokal geprüft.** Boreal und Solstice verbinden Auftrag, Build, A2L, Delta, Gegenimport, Prüfbericht und Fahrzeug in beiden Richtungen. Der gleichnamige Bericht aus dem anderen Projekt stoppt. Eine erst zur Laufzeit erzeugte Projektkennung lässt sich mit einem durchgängig passenden Satz prüfen. `CR-291` bleibt als historische Kontrolle erhalten.

**E7.2b · [Portables Nachweispaket und Widerruf](EVIDENCE_PACKAGE.md) lokal geprüft.** Zwei Planstände mit fünf vereinbarten Dateien lassen sich ohne Stammprojekt prüfen. `RV-17` betrifft die Freigaben für `V-17A` und `V-17B`. `V-16` bleibt ausgenommen. Der zweite Leser bestätigt für den synthetischen Satz die unveränderte Historie und die betroffenen Prüfungen, Aufträge und Freigaben.

**E7.2c · [Unabhängige Gegenprüfung](INDEPENDENT_REVIEW.md) synthetisch geprüft.** Ein vorab festgelegter Sollsatz, die Werkstatt und ein separater Python-Leser stimmen für 22 Zellen, drei historische Freigaben und zwei getrennte Widerrufsversuche überein. Bei 300 Nm an einer um zwei Byte verschobenen Adresse stoppt der Vergleich. Die Abweichungsliste gibt es in DE und EN sowie als JSON. Die Gegenprüfung an freigegebenen Originalen durch eine unabhängige Fachstelle ist offen.

**A2L.07 · [Vollständige Abbilder schreibgeschützt prüfen](PARTIAL_IMAGE.md) synthetisch geprüft.** Zwei vollständige Beispieldateien liefern dieselben 14 Zellen. Die separat bestätigte Segmentkarte bindet A2L und Zelladressen. Die Prüfung kontrolliert Zielkennung und Basis am Abbild. Pro Segment zeigt sie Parameterbytes, Fremdbytes und Lücken. Bei einem fehlenden Pflichtbyte entfällt der gesamte Bericht.

**A2L.07b · [Binärabbilder mit expliziter Adresszuordnung](PARTIAL_IMAGE.md#bin-mit-expliziter-zuordnung) synthetisch geprüft.** Die [Gegenproben](../tests/partial-binary.test.ts) verlangen für die BIN-Datei dieselben 14 Zellen, Rohwerte und Bereichsbilanzen wie bei HEX und S19. Alle 48 Byte sind genau einer Adresse zugeordnet. Falsche Basis, Lücken in der Datei, überlappende oder vertauschte Bereiche, abweichende Blockprüfsummen und gekürzte Dateien stoppen die Prüfung. Keine Ableitung von Lücken aus Füllwerten. Nur lesen.

**E7.1b · [Vollabbild mit unabhängiger Rücklesung abgleichen](IMAGE_READBACK.md) synthetisch geprüft.** `IR-42` bindet Originalbytes, Zielstand, Werkzeugversion, Prüfumfang und Betriebspunkte vorab. Der getrennte BIN-Leser bestätigt alle 14 Zellen. Dieselben 300 Nm an einer falschen Adresse oder Stützstelle, fehlende Zellen, ein anderer Softwarestand und ein zurückgegebener Werkstattbericht stoppen den Vergleich. Für eigene Dateien enthält der Befund nur Status, Feldnamen und Zähler. [E7.1a](TOOL_READBACK.md) bleibt unverändert.

**E7.1c · [Rücklesungen je Werkzeugversion bündeln](READBACK_CORPUS.md) synthetisch geprüft.** Der vorab festgelegte Korpus `RC-31` bindet drei unterschiedliche A2L-Quellen an ein Werkzeug, eine Version und eine Konfiguration. Die [Tests](../tests/readback-corpus.test.ts) wiederholen jede Einzelprüfung mit Originalbytes. Kopien, fehlende Läufe, abweichende Werkzeugstände und gegenläufige Zählfehler stoppen den Gesamtbefund. Bei einem falschen Betriebspunkt bleiben 30 von 31 Treffern und zwei bestandene Läufe von drei. Die Feldabnahme bleibt offen.

**P4.34 · [Störung und Rücknahme](PILOT_RUNBOOK.md) synthetisch geprüft.** Der [Vertragstest](../tests/pilot-runbook.test.ts) und die [Übung](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&runbook=1&lang=de) verbinden das fehlgeschlagene Update mit Übergabe und Pilotarchiv. Die Nachprüfung einer zweiten Sitzung stimmt im Beispiel mit dem ersten Bericht überein.

**Nächster technischer Schritt · P4.35 · Pilotende und Datenrückgabe am Beispiel.** In `tests/pilot-exit.test.ts` mit der vertauschten Empfangsbestätigung `RETURN-01` anstelle von `RETURN-02` beginnen. Nach der Betriebsprobe die Rückgabe des vereinbarten Datenumfangs, den simulierten Rechteentzug und den Verbleib der Arbeitskopien für denselben Auftrag prüfen. Fehlender oder veralteter Empfangsbeleg, offener Zugriff oder ungeklärte Kopie sperren den Abschluss. Die Probe darf weder Daten löschen noch Berechtigungen verändern.

**Offene Praxisnachweise.** Freigegebenen A2L-Korpus, benannte Version von INCA oder CANape und unabhängige Rücklesemöglichkeit für E7.1 organisieren. Ausfälle nach Häufigkeit und Auswirkung priorisieren. Die Feldprüfung UX.06, der Gegenimport E7.1 und eine reale Betriebsprobe bleiben offen. Reale Daten bleiben beim Betreiber. Die bisherigen E6- bis E8-Betriebsbedingungen gelten weiter.

## Priorisierung

**Erster OEM-Pilot · Eine Änderung vom Auftrag bis zum unabhängig geprüften Fahrzeugstand nachweisen.** Ein zweites Team soll ohne Rückfrage beim Autor bestimmen, was sich geändert hat, welche Fahrzeuge betroffen sind und welcher Prüfbericht für welchen Stand gilt. Auch nach einem neuen Build muss die frühere Entscheidung reproduzierbar bleiben. Die Gegenprobe beginnt beim widerrufenen Bericht und führt zurück zum Auftrag.

Der geplante [Pilotversuch](OEM_PILOT.md) läuft zunächst lesend neben dem führenden Kundenprozess. INCA oder CANape bleiben am Arbeitsplatz im Einsatz. Wir messen Zeit bis zur richtigen Entscheidung, Fehlentscheidungen und manuelle Übertragungen. Verbindliche Freigaben, Rückmeldungen an Kundensysteme und Hardwarezugriff erfordern jeweils eine eigene Abnahme. Die [Herstellerquellen und sechs offenen Entscheidungen](ENTERPRISE_GAP_ANALYSIS.md#oem-vergleich-nach-p427) begründen die Auswahl.

| Reihenfolge | Öffentliche Entwicklung | Privater Praxisnachweis | Entscheidungsgrenze |
| --- | --- | --- | --- |
| 1 · P0 · Belegkette | P4.28 bis P4.34 lokal umgesetzt. Die Rückgabe der Übungsakte in einer zweiten Sitzung ist erprobt. Die unabhängige fachliche Prüfung steht aus. | Fachbereich und unabhängige Prüfung legen einen Auftrag, zwei Stände, Quellversionen, Sollbefunde und Datenrechte fest. | Ein vollständiger, aber fremder Beleg muss scheitern. |
| 2 · P0 · Erster Gegenimport | E4 gezielt um die im Korpus fehlenden Konstruktionen erweitern. | Eine benannte Version von INCA **oder** CANape, ein führendes Auftragssystem und eine PLM-Baseline im Lesebetrieb prüfen. E6 mit zwei Mandanten parallel aufbauen. | Ohne originale Rückmeldung bleibt der Werkzeugvergleich offen. Der zweite Werkzeugpfad braucht eine eigene Abnahme. |
| 3 · P0 vor Mehrpersonenbetrieb | E6-Vertrag und Gegenproben mit den benötigten Rechten und Entwürfen fortschreiben. | Identität, Synchronisation mit mindestens 50 Personen, Archiv und Rücksicherung nachweisen. Erst danach die freigegebenen Rückmeldungen ins Auftragssystem aktivieren. | Kein Berechtigungsverlust, Konflikt oder Ausfall darf zu einer stillen Buchung führen. |
| 4 · Profilabhängig | Synthetische Mess- und Integritätsbelege prüfen. | Messdatei, lesender Prüfstand, autorisierte Image-Erstellung und Programmierung einzeln abnehmen. | Der Dateipilot benötigt keinen Schreibzugriff auf eine ECU. Ein Pilot mit Gerätezugriff braucht alle dafür einschlägigen Nachweise. |
| 5 · P0 vor Übergabe | Freigegebene Schnittstellen und Negativfälle reproduzierbar halten. | Unabhängige Bewertung für den Einsatzfall und E8-Betriebsübung im vereinbarten Umfang. | Ausschlüsse bleiben im Abnahmebericht und in den tatsächlich verfügbaren Funktionen sichtbar. |

Ein belegter falscher Stand oder drohender Datenverlust hat Vorrang. Dann folgen Voraussetzungen für den nächsten Versuch. Bei gleichem Risiko hat der kürzere unabhängig prüfbare Weg Vorrang. Alle Grenzwerte sind interne Abnahmeziele.

## Vom ersten Datensatz zum bezahlten Piloten

**Positionierung im internationalen Markt.** Unabhängige Prüfung und Nachvollziehbarkeit von Kalibrieränderungen (*Independent Calibration Verification & Traceability*). Zuerst eine Übergabe zwischen Entwicklungsdienstleister und Auftraggeber lesend begleiten. Der Kunde arbeitet weiter mit seinen bestehenden Werkzeugen. Die zu prüfende Hypothese lautet, dass ein zweites Team damit schneller zur richtigen Entscheidung kommt und jede betroffene Fahrzeugkonfiguration begründen kann.

**Warum dieser Einstieg?** [AVL CRETA 6](https://www.avl.com/en-at/testing-solutions/all-testing-products-and-software/connected-development-software-tools/avl-creta) beschreibt bereits CI-Anbindung und Ausreißerprüfung. [Vector vCDMcenter 25.1](https://www.vector.com/en/product/vcdm/vcdmcenter/) bietet Variantenvergleich im Browser und REST-Automatisierung. [ETAS INCA eCDM](https://www.etas.com/de/produkte-und-dienstleistungen/tools-zur-datenerfassung-und-verarbeitung/software-products/inca-software-produkte/ecdm/) beschreibt den Austausch mit CRETA und vCDM. API-Zugang, unterstützte Versionen, Rechte und tatsächlich übertragene Qualitätsmetadaten vor einem Adapterversuch prüfen. Diese Herstellerangaben belegen weder ein Alleinstellungsmerkmal noch einen Geschwindigkeitsvorteil für SolveEtCalibra.

### Technische Nachweise für den Markteinstieg

Die lokalen Vorproben verwenden öffentliche Beispiele. Die Abnahme der jeweiligen Verfahren im Einsatzumfeld bleibt offen. Originaldaten und Herstelleradapter verbleiben in der freigegebenen Umgebung des Betreibers.

| Priorität und Ergebnis | Abnahme | Stoppbedingung |
| --- | --- | --- |
| P0 · [A2L.06 Kompatibilitätsbericht](A2L_COMPATIBILITY.md) · Feldabnahme offen | Für mindestens drei unterschiedliche, freigegebene Datenquellen je Version alle erkannten Objekte und Zellen getrennt ausweisen. Eindeutig schreibbar, nur lesbar oder abgewiesen, jeweils mit Datei, Zeile und Grund. Zähler und Nenner gegen einen unabhängigen Bestand prüfen. | Unbekannter Gesamtumfang oder abgebrochener Parser ergibt „Abdeckung offen“. Keine Prozentzahl aus einer erfolgreichen Teilmenge. Keine Schreibfreigabe aus dem Diagnosebericht. |
| P0 · E7.1 Gegenimport · [Parameterdatei](TOOL_READBACK.md), [Vollabbild](IMAGE_READBACK.md) und [Korpus pro Werkzeugversion](READBACK_CORPUS.md) lokal geprüft, Feldabnahme offen | Ein konkretes INCA- oder CANape-Release beim Partner festlegen, Originalexport und echtes Rücklesen sichern. 100 % der vereinbarten Rohwerte und Adressen einschließlich Achsen, Einheiten, Zuordnungen und Qualitätsstatus gegenprüfen. Dateiweg zuerst, eCDM-Zugang separat bewerten. | Ein verlorener Rohwert, vertauschte Achsen, fehlender Pflichtbeleg oder bloße Rückgabe des eigenen `sec-data`-Blocks sperren die Abnahme. |
| P0 · [E7.2a · Projektübergreifend nutzbare Nachweiskette](EVIDENCE_PLAN.md) · lokal geprüft | Prüfplan und tatsächliche Quellen als getrennte, versionierte Eingaben übernehmen. Zwei zuvor unbekannte Projekte mit verschiedenen Kennungen ohne Änderung am Prüfcode öffnen. Auftrag, Build, A2L, Delta, Gegenimport, Bericht und Fahrzeug in beiden Richtungen prüfen. | Fixe Abhängigkeit von `OrionCold`, fremde Belege mit passenden Namen oder stilles Ergänzen aus Beispielen. `CR-291` bleibt reproduzierbarer Kontrollfall. |
| P0 · [E7.2b · Portables Nachweispaket und Widerruf](EVIDENCE_PACKAGE.md) · lokal geprüft | Nur vereinbarte Originale und Belege mit Inhaltsverzeichnis, Version, Prüfsummen und Geltungsbereich übergeben. Zweites Team prüft ohne Zugang zum Stammprojekt. Widerruf zeigt betroffene und ausgenommene Fahrzeuge, betroffene Prüfungen, Aufträge und Freigaben. Historische Entscheidung bleibt reproduzierbar. | Fehlende Pflichtquelle, überzählige vertrauliche Daten, pauschale Sperre oder Umschreiben der Historie. Ungekürzte Projekt- und Auditdateien sind für diesen Zweck ausgeschlossen. |
| P0 · [E7.2c · Unabhängige Gegenprüfung](INDEPENDENT_REVIEW.md) · lokal geprüft, Feldabnahme offen | Fachliche Stelle fixiert Sollbefunde vorab. Getrennte Implementierung liest Originale und überprüft Adressen, Rohwerte, Betriebspunkte und Auswirkungsmenge. Abweichungen sind als maschinenlesbarer Befund und nachvollziehbarer Bericht verfügbar. | Browser und CLI mit demselben Prüfcode zählen als ein Verfahren. Fehlende Unabhängigkeit oder widersprüchliche Ergebnisse bleiben offen. |
| P1 · E6 und Qualifizierung | Vor Mehrpersonenbetrieb zwei Mandanten, zwei Standorte mit je 30 parallelen Sitzungen, Rechteentzug, echte Identitäten, geschützte Freigaben und Wiederanlauf prüfen. Die unabhängige Stelle bewertet den konkreten Einsatzfall mit dem [Vorlagenpaket](QUALIFICATION_KIT.md). | Verlorene oder doppelte Änderung, Zugriff über Mandantengrenzen oder ungeprüfte Wiederherstellung. Keine Serien- oder Qualifizierungszusage aus einer Simulation. |
| P2 · Messdaten und Hardware | Erst MDF4 mit Kanälen, Zeitbasis, Lauf und Revision verknüpfen, dann lesender Prüfstandsversuch. Schreibzugriff erfordert eine eigene Abnahme. | Fehlende Geräteidentität oder Zuordnung stoppt die Messwertübernahme. Keine Fahrzeugprogrammierung im Dateipiloten. |

### Kommerzielle Linie und Entscheidung über die Fortsetzung

| Stufe | Ansprechpartner und Angebot | Nachweis für die nächste Stufe |
| --- | --- | --- |
| 1 · Community | Kalibrieringenieure testen lokal auf Deutsch oder Englisch und erhalten den [Kompatibilitätsbericht](A2L_COMPATIBILITY.md). | Ein Entwicklungspartner benennt eine reale Übergabe, die freigegebenen Daten und das Vergleichsverfahren. Keine Kundendaten in öffentlichen Issues. |
| 2 · Erster bezahlter Versuch | Entwicklungsdienstleister, Datenverantwortliche und unabhängige Qualitätssicherung vereinbaren Umfang, Preis, Datenrechte, Rückgabe und Abbruch vor Beginn. | Schriftlich beauftragter, bezahlter Pilot. Zwei Teams prüfen sechs gültige Fälle und sechs passende Gegenfälle nach dem [Abnahmebogen](OEM_PILOT.md). 12/12 korrekt, alle Pflichtverweise auflösbar und mindestens 30 % kürzere Medianzeit bei unverändertem oder geringerem manuellen Übertragungsaufwand. Bei Fehlern keinen Zeitvorteil ausweisen. |
| 3 · Tier-1 | Geschützte Übergabe über Organisationsgrenzen, kundenspezifische Integration, Support und vereinbarte Betriebsform. | Unabhängige Wiederholung beim Empfänger sowie E6–E8-Nachweise für die gewählte Betriebsform. Einrichtungsaufwand, Sonderentwicklung und laufende Betreuung gesondert messen. |
| 4 · Internationale Wiederholung | Zweiter Kunde mit anderer Werkzeugkonfiguration und englischsprachigem Prüfteam. | Gleicher versionierter Prüfkern, neues Projekt nur über Daten, Konfiguration und freigegebene Adapter. Bei notwendigem Kernumbau zuerst die Produktgrenze überarbeiten, anschließend erneut messen. |

Kein bezahlter Pilot und kein nachgewiesener Zeitvorteil sind bisher dokumentiert. [Editionen und Rechte](../COMMERCIAL.md), [Praxisversuch](OEM_PILOT.md) und die zurückgestellte [Erstnutzung](FIRST_USE.md) haben getrennte Abnahmen. Die kommerzielle Linie ersetzt keine der technischen Freigabegrenzen.

## Etappen und Freigabegrenzen

| Etappe · Priorität | Zuständigkeit und Abhängigkeit | Arbeitspakete | Abnahme und Stoppbedingung |
| --- | --- | --- | --- |
| E1 · P0 · Vorführung | Domäne, UI, CI · auf P4.18 | G01–06 · Variante korrekt binden, Referenz als Sollmenge, Vorprüfung, historisches Manifest, lokaler Prüfjob, isoliertes Beispiel | Fünf xCUs, zwei Stände, ein prüfpflichtiger Wechsel. Alle Gegenproben unten bestanden. Kein Schreibzugriff des Beispiels auf das Arbeitsprojekt. |
| E2 · P0 · Lokale Projekte | Speicher, QA · nach E1 | P4.19, G06, G17 · Projektverzeichnis, stabile Projekt-ID, getrennte SQLite-Ablage, explizite Sicherung, Wiederherstellung und Migration | Bestehendes Projekt bytegleich erhalten. Zwei Projekte mit gleichnamigen Zweigen in zwei Tabs. Abbruch, Speicherknappheit und veraltete Schreibvorgänge verändern kein fremdes Projekt. 100 Wechsel, null Zuordnungsfehler. |
| E3 · P0 · P4.20 | Fahrzeugarchitektur und Prüfstelle · auf E1/E2 | G07–08 · Sollstückliste und Regeln | Jede Sollentscheidung reproduzierbar. Ungeklärte Pflichtmerkmale sperren. |
| E4 · P0 · Datenaustausch | Formatverantwortliche und unabhängiges Referenzlabor · auf E3 | G09–10 · A2L, CDF und In-Place-Patching | Vollständiger Rücklesevergleich. Kein stiller Verlust. |
| E4.5 · P1 · Einstieg | Fachtraining und UI · auf E1/E2, vorziehbar | Tour, Videos und Lesefassung | Vier geprüfte Pfade. Kein Zugriff auf produktive Daten bei der Aufnahme. |
| E5 · P1 · Serien von Varianten | Fachkalibrierung und Testmanagement · auf E3/E4 | G11–13 · Abhängigkeiten, Gruppen, Prüfstandsberichte | Mindestens 200 Ziele. Jede unzulässige Änderung stoppt die ganze Serie. |
| E6 · P0 vor Mehrpersonenpilot | Betreiber, IT-Sicherheit, Integration · nach Entscheidung zur Betriebsform | G14–16 · Enterprise-Server, Identität, API | Zwei Mandanten und zwei Standorte. Keine Selbstfreigabe oder unberechtigte Buchung. |
| E7 · P0 vor Pilotabnahme | Integration und unabhängige Qualitätssicherung · E4–E6 | G17–18 · Brücken und Werkzeugbewertung | Abgenommene Rundläufe, Lastprofil und geprüfte Vorlagen. Kritische Befunde sperren. |
| E8 · P0 vor Übergabe | Betreiber, Lizenzverantwortliche und Pilotkunde · E6/E7 | Installation, Betrieb, Rücknahme und Lizenzpaket | Unabhängige Neuinstallation und Wiederanlauf bestanden. Ohne dokumentierte Freigaben kein Betrieb. |

### Open Core und Verantwortlichkeiten

Dieses öffentliche Repository enthält die lokale Browser-Werkstatt E1–E4.5 unter [AGPL-3.0-only](../LICENSE). Die lokalen E5-Operationen bleiben hier. Zentrale E5-Jobs und alle Multi-User-, Server-, SSO- und HSM-Komponenten sowie die Enterprise-Pakete E6–E8 werden separat in privaten proprietären Repositories entwickelt. Öffentlich bleiben die Schnittstellenbeschreibung und synthetische Vertragstests. Weder private Abhängigkeiten noch Kundendaten gelangen in das Pages-Bündel. Vor jeder geschlossenen Kombination ist die Rechtekette zu prüfen. [Architektur](ARCHITECTURE.md) · [Kommerzielle Lizenzoption](../COMMERCIAL.md)

Für jede Etappe dokumentiert die zuständige Stelle den geprüften Commit, Eingaben, vorab festgelegte Sollentscheidungen, beobachtete Ergebnisse und Abweichungen. **Stopp** sperrt die betroffene Freigabe bis zur Korrektur und erfolgreichen Wiederholung aller betroffenen Gegenproben. Ein fehlender Beleg zählt als offene Abnahme.

## E1 · Abnahmereihenfolge

| Schritt | Versuch | Erfolgskriterium |
| --- | --- | --- |
| E1.1 | Zwei Namen, derselbe Hash. Unvollständige, zusätzliche, doppelte und gleich große falsche xCU-Menge. | Gewählter Name bleibt richtig. Mit Referenz sperrt die Domäne jede Abweichung, auch ohne UI. Eigenständige Altstände bleiben lesbar. |
| E1.2 | Basis, Folgestand und spätere Änderungen einschließlich Projektname. JSON und SQLite erneut öffnen. | Identisches Manifest bis auf Byteebene mit tatsächlicher Freigabe, ggf. Review, Schema- und Wertprüfsummen, Attributen und Referenz. |
| E1.3 | Manifest im lokalen Job gegen vollständiges Projekt prüfen. Ein Byte ändern, falsche Referenz anfordern, Journal beschädigen. | Status 0 für Übereinstimmung, 2 für fachliche Abweichung, 1 für Eingabefehler. Keine Dateipfade oder Kalibrierwerte im Fehlerprotokoll. |
| E1.4 | Vorprüfung und isolierte Wintererprobung im Browser. | Sperre vor dem Speichern sichtbar. Fünf xCUs vor und nach dem Wechsel. Download und lokaler Prüfjob stimmen überein. Arbeitsprojekt nach Beispiel bytegleich. |
| E1.5 | Frische Installation, gesamter Testlauf, Offline-Neustart und ausgelieferte Seite. | Typprüfung, Build, SBOM, Regression und Browserprüfung bestanden. Prüfbericht mit Grenzen und nächstem Arbeitspaket. |

**Weitere Validierung.** Ziel für die moderierte Vorführung sind höchstens fünf Minuten bis zum richtigen Befund und einem geprüften Export bei mindestens vier von fünf erstmals eingewiesenen Fachpersonen. Jede Fehlfreigabe beendet den Versuch. Dieser Benutzertest ist offen. Für die spätere Lastabnahme mindestens 30 kalte und 30 warme Läufe je vereinbartem Profil einschließlich einer kombinierten Last, p50 und p95, Spitzenverbrauch und Fehlerquote dokumentieren. Interne Ausgangsziele für das kleine 200-Varianten-Profil sind p95 unter 500 ms bis zur Übersicht und unter drei Sekunden bis zur Offline-Wiederaufnahme. Die bisherigen Mediane ersetzen diese Prüfung nicht.

## E2 · Abnahme der lokalen Projektverwaltung

| Schritt | Prüfung | Ergebnis |
| --- | --- | --- |
| E2.1 | Migration aus der bisherigen Version für OPFS und IndexedDB | Ursprünglicher Speicherort und Dateiprüfsumme nach Öffnen und Kopieren unverändert. |
| E2.2 | Dieselbe Variante in zwei Projekten und ein dritter Tab mit veraltetem Stand | Getrennte Werte, Entwurf im Ursprung erhalten, veralteter Schreibversuch abgefangen. |
| E2.3 | JSON und SQLite getrennt zurückspielen, neues Projekt aus A2L beginnen | Erneute Exporte bytegleich, eigene ID je Projekt, ursprünglicher Stand erhalten. |
| E2.4 | Quotenfehler, Transaktionsabbruch, fehlende Datei und unbekannte ID | Kein halbfertiger Eintrag, keine stille Ersetzung, intakte Kopie ausdrücklich auswählbar. |
| E2.5 | 100 abwechselnde Offline-Starts des Workers | 100 korrekte Zuordnungen für Projekt-ID, Variante und Rohwert. |

[Prüfaufbau und Einschränkungen](TEST_STRATEGY.md) · [Ergebnisse](VALIDATION.md)

## E3 · Integrationsregeln (P4.20)

1. Der [synthetische Regelkorpus](../tests/integration-rules.test.ts) prüft verbotene Kombinationen, Voraussetzungen, fehlende Belege, falschen Markt, RXSWIN-Wechsel und zwei Modellversionen.
2. Die [versionierte Sollstückliste](INTEGRATION_RULES.md) bindet das Projekt an eine Fahrzeugfamilie, einen Typ und Markt. Gültigkeitszeitraum, Pflicht- und optionale xCUs, Hardwarerevision, Softwarebeleg und RXSWIN-Zuordnung ergänzen die Referenzprüfung. Die Prüfstelle aktiviert die Version. Für eine andere Modellreihe ein eigenes Projekt anlegen.
3. Vorprüfung, Speichern, Manifest und CLI werten dieselben Regeln aus. Der Nachweis nennt Regel-ID, Grund, Sollversion, Inhaltsprüfsumme und geprüfte Iststände. Der [Browserfall](../e2e/integration-rules.spec.ts) prüft Sperre, erlaubte Messung und Offline-Wiederaufruf. Der Prüfjob kann das Modell über `--model-sha256` unabhängig vorgeben.

**Abnahme.** Je Regel mindestens ein positiver und zwei negative Fälle mit unabhängig festgelegten Ergebnissen. Alle verbotenen Kombinationen auch ohne UI gesperrt. Nach einem Modellwechsel bleiben alte Nachweise reproduzierbar. Vor einem Fachpiloten ist ein fachlich freigegebenes Modell erforderlich.

**Stopp.** Fehlende oder mehrdeutige Zuordnung, unbekanntes Pflichtmerkmal, widersprüchliche Regeln, beschädigte Modellversion oder abweichende CLI-Entscheidung. Aus einer A2L folgt keine Gerätefreigabe.

## E4 · Datenaustausch und In-Place-Patching

**P4.21** umfasst [Achsen und verbale Tabellen](../tests/exchange-profile.test.ts), das [CDFX-Profil](../tests/exchange-cdf.test.ts) und [Patch-Kopien](../tests/exchange-patch.test.ts). Der [Browserablauf](../e2e/exchange.spec.ts) ergänzt die Lesetests mit Python und GNU Binutils. [Sollwerte und Grenzen](EXCHANGE_PROFILE.md). Für die fachliche Abnahme bleiben der Rundlauf im vorgesehenen Kundensystem und die unabhängige Bestätigung der Dateien offen.

| Teilpaket | Abnahme | Stopp |
| --- | --- | --- |
| A2L und CDF-Profil | Profilversion, Einheiten, Dimensionen, Achsenreferenzen, Mehrdimensionalität, Layout, Byteordnung, Metadaten und Skalierungstoleranzen vorab registrieren. Referenzwerkzeug liest die exportierten Daten mit denselben Adressen und Rohwerten. | Unbekannte Konstruktion mit Wertwirkung, fehlende Achse, Dimensionsbruch oder stiller Verlust. |
| Verbale Umrechnungstabellen | `COMPU_VTAB` und `COMPU_VTAB_RANGE` mit Einzelwerten, Intervallgrenzen, Lücken und Default-Text gegen den Korpus prüfen. Rückrichtung nur bei eindeutigem Rohwert zulassen. | Überlappungen, widersprüchliche Zuordnungen oder eine automatische Rückrechnung eines mehrdeutigen Texts. |
| Intel HEX und S-Record | Gezieltes Patchen im bestehenden Adressraum auf einer Arbeitskopie. Änderungen auf freigegebene Parameterbytes und betroffene Satzprüfsummen begrenzen. Auch Satzgrenzen, erweiterte Adressen und Big Endian abdecken. Unabhängig zurücklesen und Differenzmenge gegen die Erlaubnisliste prüfen. | Adresslücke, Doppelbelegung, falsche Ausgangsprüfsumme, unklare Signaturabdeckung, geänderter Header, Startsatz, fremdes Firmwarebyte oder unerwartet geänderte Formatierung. Keine Teilausgabe. |

Je Konstruktion und Dateiformat mindestens ein Positiv- und zwei Negativfälle. 100 % der vereinbarten Rohwerte und Adressen exakt. Ein unveränderter Durchlauf muss bytegleich sein. Originaldatei erhalten. Der gewöhnliche Export erzeugt ein neues Parameterabbild. Die optionale Patch-Kopie ist ein getrennter Vorgang und verlangt einen freigegebenen Stand sowie explizit geklärte Signaturabdeckung. Ein Fahrzeugzugriff ist außerhalb des Umfangs.

### Seriendaten aus A2L und vollständigen Abbildern

**Praxisabnahme nach dem synthetischen Referenzfall.** Formatverantwortliche und Referenzlabor inventarisieren je Zielversion den freigegebenen Korpus. Sie zählen vollständig lesbare, eindeutig schreibbare und abgewiesene Parameter getrennt, einschließlich der Gründe und der Gesamtmenge. Zuerst die Konstruktionen bearbeiten, die den ersten Gegenimport blockieren. Für jedes neue Profil gelten die obigen Gegenproben. Profil 1 bleibt reproduzierbar.

| Erweiterung | Nachweis | Stopp |
| --- | --- | --- |
| [A2L.01 · Dateisätze](A2L_INCLUDES.md) · synthetisch geprüft | `/include` ausschließlich innerhalb eines explizit gelieferten Dateisatzes auflösen. Dateihashes, Reihenfolge, Modul und Quellort erhalten. `#include` nur als gesondert belegten Lieferantendialekt zulassen. | Fehlende oder doppeldeutige Quelle, Pfad außerhalb des Pakets, Zyklus, überschrittenes Größen- oder Tiefenlimit. Kein Netzabruf. |
| [A2L.07 und A2L.07b · Vollabbilder](PARTIAL_IMAGE.md) · HEX, S-Record und BIN synthetisch geprüft | Zielkennung, Basis, Kartenprüfsumme, alle vereinbarten Werte und eine lückenlose Bilanz je Segment. Große Bilder mit Speicherbudget prüfen. Bei BIN alle Dateipositionen und Zieladressen vorab festlegen und jeden Block prüfen. | Falsches Ziel, Überlappung oder Lücke in einem benötigten Wert. Kein Auffüllen mit Nullen, keine Ablage fremder Firmwarebytes im Projekt, keine Lockerung von `readImage` oder der Patch-Regeln. |
| [A2L.02](A2L_STD_AXIS.md) und [A2L.04](A2L_DYNAMIC_LAYOUT.md) · synthetisch geprüft | `STD_AXIS` und `RECORD_LAYOUT` mit festen und variablen Anzahlen, Füllbytes, Reserven, statischen Abständen und begrenzter indirekter Adressierung. Offener Praxisnachweis mit zwei Längen und unabhängiger Rücklesung. | Ungültiger Zähler, fehlende Bytes, unklare Ausrichtung, unzulässiger Zeiger, Überlappung oder Überschreitung der Segmentgrenze. Kein Patch bei abweichenden Steuerfeldern. |
| [A2L.03](A2L_BIT_MASK.md) · synthetisch geprüft | Zwei Parameter an derselben Adresse in beiden Bytefolgen lesen. Beim HEX- und S19-Patch nur die ausgewählten Bits ändern. Unbelegte Bits aus dem jeweiligen Original erhalten. | Überlappende Bitrechte, ungleiche Speicherbreiten, abweichende Bytefolge, fehlende Originalbits oder nicht darstellbarer Wert. |
| [A2L.05 · `FORMULA` und `FORMULA_INV`](A2L_FORMULA.md) · synthetisch geprüft | Rechenoperationen, Tiefe und Prüfarbeit begrenzen. Vorwärtswerte, Einheiten, Definitionsbereich und Rückrechnung an unabhängig bestimmten Punkten prüfen. Nur bei erfolgreicher Vollprüfung schreiben. | Unzulässiger Ausdruck, Division durch null, nicht endliches Ergebnis, ungenauer Sollwert oder mehrdeutige Inverse. Bei fehlender Rückformel oder zu großem Speichertyp nur Lesevorschau. |

Der Gegenimport prüft zusätzlich die Übertragung von Reifegrad, Kommentaren und Prozessdaten. Ein gesondertes Austauschprofil für Fremdwerkzeuge muss die tatsächlich gelesenen Daten auch ohne `sec-data` belegen können. Ein fehlender Rohwert bei mehrdeutigem Text darf nicht aus der ursprünglichen Übergabe ergänzt werden. Der [bisherige Rundlauf](EXCHANGE_ROUNDTRIP.md) und die [Vorprobe mit getrennter Rücklesung](TOOL_READBACK.md) sind synthetische Kontrollen.

## E4.5 · Automatisiertes Video-Onboarding und Guided Tour

**Umfang.** Interaktive Schritt-für-Schritt-Hilfe mit einzeln anwählbaren Kapiteln in der UI. Playwright führt Winterversuch, Delta-Merge, lokale SUMS-Freigabe und Wiederherstellung in frischen Profilen aus. Aufnahme, Text und Kapitelmarken verwenden denselben Ablauf. Einstieg über README und Werkstatt, ohne automatische Videodownloads.

**Abnahme.** Vier abspielbare WebM-Dateien von je 45–60 Sekunden. Eingeblendete Schritte, erkennbare Klickziele, lesbare Pausen, Tastaturbedienung und Textzugriff ohne Video. Alle vier Endzustände im Recorder prüfen. Das Öffnen der Hilfe erhält laufende Eingaben. Für die fachliche Abnahme lösen mindestens vier von fünf erstmals eingewiesenen Personen die E1-Aufgabe in fünf Minuten.

**Stopp.** Aufnahmen aus Kundenprofilen, fingierte Prüfergebnisse, unlesbare oder überdeckte Ziele, ein gebrochener Pfad, falsche Freigabe oder Verlust einer Eingabe. Nach Änderungen an den gezeigten Abläufen neu aufzeichnen und nachprüfen.

## E5 · Serien von Varianten (P4.22)

[Bedienung und Berichtsschema](VARIANT_SERIES.md) · [Serientests](../tests/variant-series.test.ts) · [Berichtstests](../tests/bench-evidence.test.ts) · [Browserablauf](../e2e/series.spec.ts)

| Teil | Im lokalen Profil umgesetzt | Ausstehender Praxisnachweis |
| --- | --- | --- |
| G11 | Regelgebundene Auswahl, Vorschau aller Seiten und eine Speicherung der gesamten Serie. | Laufzeit und Speicher mit repräsentativen Kennfeldern und Verzweigungen auf Zielhardware. |
| G12 | Fachgrenzen, Ausnahmen und getrennte Auswertung statistischer Hinweise. | Fachlich bestätigte Grenzwerte und Bewertung von Fehlalarmen an unabhängigen Daten. |
| G13 | Vorgabe je xCU, SHA-256, Revisionsbindung, Gültigkeit und Widerruf. Historie im Fahrzeugmanifest. | Unabhängig verwaltete Messnachweise und verbindliche Berechtigungen. |

**Umfang.** Abhängigkeitsanalyse je xCU, Schema, Regel und Einsatzbereich. Betroffene Varianten und Ausschlüsse vorab auflisten. Sammeländerungen an eine feste Menge von Ausgangsrevisionen binden. Prüfstandsberichte mit ID, Prüfstand, Messkonfiguration, Ergebnis, Dateihash und getesteter Revision verknüpfen.

**Abnahme.** Mindestens 200 Varianten über mehrere Seiten. Alle zulässigen Änderungen gemeinsam buchen und erneut einlesen. Bei einem gesperrten letzten Ziel, abgelaufenen Rechten oder konkurrierender Änderung null Teilbuchungen. Alle bekannten Pflichtverstöße erkennen. Fehlalarme und übersehene statistische Fälle getrennt ausweisen. Nach Wertwechsel gilt ein alter Bericht nur für die alte Revision.

**Stopp.** Unvollständige Vorschau, verdeckte Teilbuchung, ungeklärte Abhängigkeit oder fehlender, veränderter oder falsch zugeordneter Pflichtbericht.

## E6 · Enterprise-Server und kryptografische Identität

**P4.23 · Öffentlicher Vertrag.** [OpenAPI 3.1](../contracts/e6/openapi.json), [synthetische Vertragstests](../tests/enterprise-contract.test.ts) und [acht Schritte in DE und EN](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&lang=de) sind für die Vertragsversion 1.0.0 umgesetzt. Der Fall Graz und Ingolstadt unterscheidet Wiederholung, ID-Kollision und Versionskonflikt. Die Entscheidung nennt Identität, Rolle, Standort, Revision, Sollmodell, Nachweis und Belegreferenz. Die Tests setzen das Ergebnis einer externen Signaturprüfung als Eingabe voraus.

**P4.24 · Abgleich.** Der [Prüfplan](../contracts/e6/orion-plan.ts) bindet 18 synthetische Antworten an zwei Mandanten und zwei Standorte. Die [Folgetests](../tests/enterprise-conformance.test.ts) erkennen vertauschte Mandanten, veränderte Wiederholungen und eine irrtümliche Offline-Buchung auch bei einzeln zulässigen Nachrichten. [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&trace=1&lang=de) und [CLI](ENTERPRISE_CONFORMANCE.md) zeigen die erste Abweichung. Originalprotokolle und Betriebsnachweise bleiben privat.

**P4.25 · Wiederanlauf.** Die [Wiederanlauftests](../tests/enterprise-recovery.test.ts) vergleichen die Antworten aus P4.24 mit [vier getrennten synthetischen Zustandsauszügen](../examples/e6/orion-recovery.json). [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e6&recovery=1&lang=de) und [CLI](ENTERPRISE_RECOVERY.md) prüfen die einmalige Buchung je Mandant, die gespeicherten Konflikte, den Verbrauch der Challenge und die Bindung der Ergebnisse. Fehlende oder doppelte Einträge, geänderte Belege und unbegründete Versionssprünge stoppen den Vergleich. Die echte Rücksicherung und der unabhängige Abgleich mit dem Betreiberjournal bleiben Voraussetzung für die Betriebsabnahme.

**Umfang.** Zentrale Mandanten-Datenbank, SSO über OIDC, serverseitige Rechte und Funktionstrennung. Lokale Dropdown-Rollen verlieren im Dienst jede Autorität. Die Freigabe bindet Mandant, Person, Rolle, Entscheidung, Revision, Sollmodell und Nachweishash. Je Betreiberprofil eine verifizierte WebAuthn-/Passkey-Assertion mit einmaliger, an diesen Vorgang gebundener Challenge oder eine HSM-Signatur über den Freigabedatensatz mit getrennt belegter Person und Berechtigung. Ein Login allein genehmigt keinen Stand. Widerruf, Rotation, unabhängige Prüfung und Archivierung vorsehen.

Die versionierte REST-API mit OpenAPI, Fehlerkatalog, Autorisierung, Idempotenz, Versionskonflikten und Beispielen für Import, Prüfung, Freigabe und Export dokumentieren. Datenfreigabe, Löschung, Netzgrenzen, Schlüsselverantwortung und externe Nachweise mit dem Betreiber vereinbaren.

**Abnahme.** Zwei Mandanten, zwei Standorte. Je freigegebenem Signaturprofil verifizierbarer Originalbeleg und abgewiesene Gegenproben für veränderte Revision, Mandantenwechsel, wiederholte Challenge, Rechteentzug und Selbstfreigabe. Unterbrochene Übermittlung und Wiederholung buchen genau einmal. Gleichzeitige Offline-Änderungen lösen einen expliziten Konflikt aus. Rücksicherung und API-Vertrag im Betreiberumfeld testen.

**Stopp.** Fremdzugriff, ungeprüfte Identität, ersetzbare Entscheidung, fehlende Nachprüfung oder stiller Konflikt. Bei Ausfall des Identitäts- oder Signaturdienstes keine Freigabe.

### Offline-Entwürfe und verbindliche Synchronisation

**Privater Dienst · Betreiber und Plattformteam.** Entwurf für den Pilotbetrieb ist eine transaktionale Datenbank, vorzugsweise PostgreSQL, mit versioniertem Artefaktspeicher. Die Sprache des Dienstes bleibt offen. Der [Vertrag 1.0.0](ENTERPRISE_CONTRACT.md) setzt vorhandene Artefakte voraus. Übergabe, Empfangsbestätigung, Rechte und Abruf von Änderungen seit einem bestätigten Stand benötigen eine versionierte Ergänzung.

1. Der Client hält Offline-Entwürfe mit Ausgangsrevision, Auftrags-ID, Schema und Änderungsliste lokal. Bei Wiederverbindung zuerst den aktuellen Stand abrufen. Eine unveränderte Wiederholung muss denselben Ausgang liefern, sofern die Person noch berechtigt ist.
2. Der Dienst prüft rollenbasierte Rechte (RBAC) und Geltungsbereich für Lesen, Ändern, Prüfen, Freigeben und Exportieren bis zu Mandant, Projekt, Fahrzeug, xCU, Funktionsgruppe und Kennlinie. Gemeinsame Achsen und abhängige Parameter einbeziehen. Fehlende Rechte sperren die gesamte Sammeländerung.
3. Der Dienst bestätigt erst nach dauerhafter Speicherung von Stand, Wiederholungsschutz und Journalverweis. Veraltete Basis führt zum expliziten Konflikt. Beide Entwürfe erhalten und den Dreiwegevergleich mit neuer Auftrags-ID erneut einreichen. Eine Änderung am Schema verlangt eine neue Zuordnung.

**Abnahme.** Zwei Standorte, zwei Mandanten, mindestens 50 gleichzeitig aktive Personen. Lastprofil, Netzwerkunterbrechung und Antwortverlust nach Buchung gemäß [Pilotversuch](OEM_PILOT.md) prüfen. Die bestehende [Folge mit 18 Antworten](ENTERPRISE_CONFORMANCE.md) und die [vier Wiederanlaufzustände](ENTERPRISE_RECOVERY.md) zusätzlich aus echter Betreiberbeobachtung rekonstruieren. Jede Doppelbuchung, verlorene bestätigte Änderung oder mandantenfremde Information stoppt die Abnahme.

### Identität und unabhängig prüfbares Journal

**Privater Dienst · Identitätsbetrieb und unabhängige Prüfung.** OIDC zuerst, SAML über eine vom Betreiber freigegebene Föderation bei Bedarf. Stabile Personenkennung und aktuelle Rechte am Entscheidungszeitpunkt prüfen. Personenbestätigung über WebAuthn und ein betreiberseitiger Signaturdienst mit Smartcard oder HSM, etwa über PKCS#11, sind getrennt zu bewertende Profile. Ein geforderter Hardwarebezug braucht einen eigenen Nachweis. Die lokale Rolle „Type Approval Authority“ bleibt eine Simulation.

Entscheidungen nur an ein fortlaufendes Serverjournal anhängen (Append-only). Korrekturen und Widerrufe ergänzen die Historie. Unabhängig verwaltete unveränderliche Archivkopien, signierte Prüfpunkte, getrennte Administration, Aufbewahrungsregeln und einen extern ausführbaren Prüfer vorsehen. Nach Rücksicherung die letzte bekannte Folge einschließlich offener Vorgänge mit dem Archiv abgleichen.

**Abnahme und Stopp.** Eine Person verliert während der Offline-Phase ihre Rechte. Ein Administrator ersetzt einen Eintrag, kürzt das Journal oder spielt eine ältere Sicherung ein. Der Prüfer muss jede Abweichung erkennen. Bei fehlender unabhängiger Bestätigung bleibt die betroffene Freigabe gesperrt. Schlüsselwechsel darf die historische Nachprüfung nicht verhindern. Die Signatur einer Entscheidung und die Signatur eines Firmwareabbilds haben verschiedene Zwecke und Berechtigungen.

## E7 · Ökosystem-Brücken und Tool-Qualifizierung

**P4.26 · Öffentlicher Ereignisvertrag.** Die [Vertragstests](../tests/alm-events.test.ts) binden beide synthetischen Vorgänge an Mandant, Projekt, Revision, Quellversion und den historischen E6-Nachweis. [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&lang=de) und [CLI](ALM_EVENTS.md) bestätigen sieben Zustellungen mit genau vier Statuswechseln. Dieselbe Meldung erhält auch nach einem weiteren Wechsel ihre ursprüngliche Bestätigung. Neue IDs für veraltete oder belegte Versionen, Lücken, fehlende Zuordnung, veränderte Wiederholungen und falsche Nachweise stoppen die Prüfung. Keine Meldung kann eine Fahrzeugfreigabe erteilen. Jira- und Codebeamer-Anbindung, Zugangsdaten, Webhook-Betrieb und Zielsystemabnahme bleiben privat.

**P4.27 · Rundlauf für Kalibrierdaten.** Die [Tests](../tests/exchange-roundtrip.test.ts) erzeugen aus dem [E4-Korpus](EXCHANGE_PROFILE.md) die CDFX-Übergabe und vergleichen sie mit einem separat erfassten synthetischen Rückimport. [Kennfeldansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&roundtrip=1&lang=de) und [CLI](EXCHANGE_ROUNDTRIP.md) prüfen elf Zuordnungen einschließlich Typ, Rohwert, Einheit, Achsen und Texttabellen. Ein optionaler zweiter Leser rekonstruiert alle 20 Speicherbytes. Die Ausgabe hält beide Dateiprüfsummen fest. Unbekannte Versionen, falsche Bindungen, fehlende, zusätzliche oder doppelte Einträge und Bedeutungsänderungen stoppen den Lauf. Die privaten Adapter und reale Gegenimporte in vereinbarten INCA- und CANape-Versionen sind separat abzunehmen.

**P4.28 · Nachweisindex für Tool-Qualifizierung und SUMS.** Der [versionierte Prüfplan](../contracts/e7/orion-evidence-plan.json) definiert fünf Pflichtverweise mit Einsatzgrenze, Fehlwirkung, Erkennung, Test und Artefaktprüfsumme. Die [Tests](../tests/qualification-evidence.test.ts) prüfen jeden Verweis und alle 31 unvollständigen Teilmengen. [Browser](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&evidence=1&lang=de) und [CLI](QUALIFICATION_EVIDENCE.md) trennen den Werkzeugtest für `ECU_02` von den vier Fahrzeugbelegen für `GT_EU`. Sie melden betroffene Folgebelege bei Software- und RXSWIN-Änderungen, falschem Import und simuliertem Widerruf. Der vollständige synthetische Index erteilt keine Qualifikation oder Freigabe. Projektspezifische Bewertungen, Originalbelege und die unabhängige Abnahme bleiben privat.

**P4.29 · Ein Auftrag, zwei Fahrzeugstände.** [Tests](../tests/change-trace.test.ts), [Prüfanleitung](CHANGE_TRACE.md) und [Offline-Ansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&trace=1&lang=de) verwenden ausschließlich das neue Beispielprojekt OrionCold. Der Auftrag erlaubt nur IdleSpeed und einen StartSpeed-Betriebspunkt zwischen 750 und 1.100 rpm. Der Prüfer rekonstruiert das vollständige Delta, liest beide CDFX-Dateien und prüft PLM, Bericht und historische Entscheidung. EgrLimit außerhalb des Auftrags stoppt die Zuordnung. Nach Widerruf von BENCH-02 sind genau B und C erneut zu prüfen. Der [zweite Leser](../scripts/check-trace.py) bestätigt die Zuordnung. Echte Werkzeug- und Betreiberabnahme bleiben offen.

**P4.30 · Sechs Prüffallpaare für den Pilotversuch.** [Tests](../tests/pilot-cases.test.ts), [Übung](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&pilot=1&lang=de) und [Auswertung](PILOT_CASES.md) trennen Aufgaben und Sollbefunde. Beide Teams bearbeiten zwölf Kurzfälle zu Softwarestand, Importversion, Projektzuordnung, Kennfeldachsen, Rohwert und Widerruf in verschiedener Reihenfolge. Zu jedem Gegenfall gehört eine unveränderte Kontrolle. Erst nach zwei vollständigen, passenden Abgaben erscheinen die Einzelbefunde. Jede Abweichung und jeder Abbruch sperrt den Zeitvergleich. Die unabhängige Durchführung mit neuen Fällen und die Zeitmessung des realen Kundenablaufs im [Betreiberpilot](OEM_PILOT.md) stehen aus.

**P4.31 · Qualifizierungsvorlagen für den Pilotfall.** Der [Editor](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&kit=1&lang=de) bietet eine [leere Vorlage](../examples/e7/qualification-template.json) und ein [ausgefülltes Beispiel](../examples/e7/qualification-kit.json). Ausgehend von `CR-291` prüfen [Vertragstests](../tests/qualification-kit.test.ts) und [zweiter Leser](../scripts/check-kit.py) die Zuordnung von sieben Fehlwirkungen zu Kontrolle, Gegenprobe und Beleg. Abweichende Versionen, fehlende Zuordnungen, falsche Befunde und eine unbegründete Übernahme blockieren das [Paket](QUALIFICATION_KIT.md). Für den realen Einsatz bleiben fachliche Gegenprüfung, TCL-Festlegung, Originalbelege und Freigabe offen.

**Umfang.** Pro Zielversion dokumentierte Import-/Export-Adapter für vereinbarte INCA- und CANape-Austauschformate. Jira- und Codebeamer-Webhooks mit Ereignis-ID, Rückverweis, Wiederholungs- und Fehlerbehandlung. Versions-, Feld- und Einheitenzuordnungen sowie erlaubte Datenflüsse vorab freigeben.

Das Vorlagenpaket umfasst Einsatzgrenzen, Fehlerwirkungsanalyse, Begründung von Tool Impact und Tool Error Detection, Herleitung des Tool Confidence Level (TCL), Qualifizierungsplan, Prüfkorpus, Ergebnisbericht und Änderungsbewertung. Für SUMS ergänzen eine Zuordnung von RXSWIN, Softwareständen, Änderungen, Prüfungen, Freigaben und Aufbewahrung den Nachweisindex. Bezugspunkte sind [ISO 26262-8](https://www.iso.org/standard/68390.html) und [UN ECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update). Die anzuwendenden Ausgaben und der Einsatzkontext sind projektspezifisch festzulegen. Vorlagen allein qualifizieren kein Werkzeug.

**Abnahme.** Zielwerkzeuge bestätigen alle vereinbarten Rundläufe. Doppelte und vertauschte Ereignisse sowie Ausfälle führen zu keiner falschen Statusbuchung. Unabhängige Qualitätssicherung prüft das ausgefüllte Paket einschließlich Bedrohungsmodell, kombinierter Last nach E1-Messplan und Rückverfolgbarkeit jeder Anforderung zum Test.

**Stopp.** Stiller Datenverlust, unkontrollierter Statuswechsel, offene kritische Abweichung, fehlende unabhängige Bewertung oder unbelegte Qualifikationsbehauptung.

### Live-Anbindungen und Qualifizierungspaket

| Arbeitspaket | Abnahme im Betreiberumfeld | Stopp |
| --- | --- | --- |
| ALM, Git und PLM | Ein führendes System je Feld festlegen. Zuerst einen Auftrag aus Jira, Codebeamer oder Polarion und den Git-Commit samt Build-Artefakt lesen. Stücklistenrevision und Gültigkeit aus dem vereinbarten PLM-System binden. Rückverweise funktionieren in beide Richtungen. | Unbekannter Mandant, beweglicher Branch als einziger Beleg, ersetzte Stückliste oder mehrdeutiger Auftrag. |
| Bidirektionale Adapter | Erst nach E6 je Zielversion einzeln Schreibrechte für Status und Prüfverweise freigeben. Dauerhafte Versandliste, Empfangsbestätigung, Wiederholung und Abgleich nach Ausfall prüfen. Eine Rückmeldung darf keine Endlosschleife erzeugen. | Die [sieben Referenzzustellungen](ALM_EVENTS.md) erzeugen mehr oder weniger als vier Wechsel, ein veraltetes Ereignis überschreibt den Stand oder ein Ticket erteilt eine Freigabe. |
| Werkzeug und Funktionskontext | INCA und CANape getrennt prüfen. Zugriff auf INCA eCDM vor einer Adapterentscheidung klären. Parameter auf die freigegebene Fassung der Funktionsbeschreibung, etwa in EHANDBOOK, und den passenden Messkanal zurückführen. | Verlorene Pflichtfelder, nur aus der Ursprungsdatei ergänzte Werte oder Verweis auf eine andere Funktionsversion. |
| ISO 26262 | Für die konkrete Werkzeugversion, Konfiguration und Verwendung die oben genannten Vorlagen mit Fehlerfällen und unabhängigen Sollwerten ausfüllen. Je nach Bewertung Qualifizierungsmaßnahmen für TCL2 oder TCL3 begründen und nach Änderungen wiederholen. | Pauschaler TCL für das Gesamtprodukt, fehlender Prüfer, ungeklärte Fehlwirkung oder ungetestete Änderung im Einsatzbereich. |
| Automotive SPICE und UN R156 | Getrennte Sichten auf denselben Belegbestand. Für SUP.10, SUP.8 und SPL.2 Änderungsauftrag, Baseline und Auslieferung verknüpfen. Für das Hersteller-SUMS vor und nach der Änderung u. a. Hardware, Software, Integritätsdaten, RXSWIN soweit anwendbar, Zielmenge, Verträglichkeit und Validierung zuordnen. | Widersprüchliche Historie, fehlende Auswirkungsbewertung oder Gleichsetzung des Index mit Prozessfähigkeit, Typgenehmigung oder Rechtskonformität. |

### Integritätsprüfung und OEM-Signatur für HEX und S19

**Privat · Hersteller und Schlüsselverantwortliche.** Die lokale [Patch-Kopie](EXCHANGE_PROFILE.md) behält ihre Sperre. Nur für ein freigegebenes Zielprofil darf ein separater Dienst die autorisierte Änderung an einem authentisierten Original verarbeiten. Das Profil legt Basisstand, Zielhardware, erlaubte Parameterbits, geschützte Bereiche, Reihenfolge und zugelassene Prüfer fest. Versionierte Plugins für Blockprüfsummen wie CRC32 getrennt vom Herstellerdienst für MACs oder Signaturen, etwa HMAC, RSA oder ECDSA, verwalten. Schlüssel bleiben beim Betreiber.

**Abnahme und Stopp.** Original, Änderungsauftrag, Endabbild, Profilversion und Beleg zusammenhalten. Eine unabhängige Herstellerprüfung bestätigt Integrität und zulässige Differenzmenge einschließlich Prüffeldern. Unbekannte Abdeckung, falsche Zielversion, geändertes Fremdbyte, Dienstabbruch oder ungültiger Endbeleg sperren die Ausgabe. Kein Rückfall auf ungeschützte Dateien. Die Freigabe des Abbilds erlaubt noch keinen Geräteschreibzugriff.

### Messung und Gerätezugriff in getrennten Stufen

| Stufe · privater Prüfstand | Abnahme | Stopp |
| --- | --- | --- |
| Messdatei | MDF4 mit Hash, Testlauf, ECU-Kennung, Zeitbasis, Kanal, Einheit, Messkonfiguration und geprüfter Revision an den E5-Bericht binden. Eine zweite Auswertung reproduziert den vereinbarten Befund. | Fehlende Pflichtkanäle, Zeitversatz außerhalb der vereinbarten Toleranz, falsche Revision oder widerrufener Bericht. |
| Nur lesen | Gekoppelter lokaler Dienst mit bestätigter Sitzung, erlaubten Ursprüngen und begrenzten Funktionen. Erst Simulator, dann isolierter Prüfstand. XCP über CAN oder Ethernet für freigegebene RAM-Werte, UDS über CAN oder DoIP für die vereinbarte Diagnose. Aktive Seite und Messalter anzeigen. | Falsche ECU, unpassende A2L, Seitenwechsel, Verbindungsabbruch oder veralteter Messwert. Keine Anzeige als aktueller Iststand. |
| Programmierung als eigene Option | Nur nach unabhängiger Sicherheitsprüfung, Herstellerfreigabe, passendem Image-Beleg und geprobter Wiederherstellung. Web-App übergibt einen gebundenen Auftrag an den zugelassenen Programmierdienst. Zielstand anschließend unabhängig zurücklesen. | Unklarer Gerätezustand, fehlende Verriegelung oder Rücklesefehler. Nach Unterbrechung keine automatische Wiederholung. Erst Zielzustand klären und sicheren Wiederanlauf nachweisen. |

Die öffentliche Pages-App erhält weder eine Gerätebrücke noch Schlüssel oder eine frei adressierbare Schreibschnittstelle.

## E8 · Pilot- und Lizenzpaket

**P4.32 · Abnahmebogen für die Pilotübergabe.** Der [zweisprachige Bogen](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&lang=de) ist eine lokale Übung für den lesenden Pilotversuch. [Prüfplan und Beispiele](PILOT_HANDOFF.md) verbinden Auftrag, Qualifizierungsvorlagen, Datenrechte, Vertragsrahmen, Rücksicherung und Pilotende mit Zuständigkeit, Einsatzgrenze, Version, Status und Beleg. Die [Tests](../tests/pilot-handoff.test.ts) verlangen sechs passende Pflichtpunkte, einen belegten Abweichungsabschluss und einen passenden Sicherungsstand innerhalb beider Zeitgrenzen. Fehlende, vertauschte oder veraltete Belege stoppen. Eine vollständige Übungsakte erzeugt keine Betriebsfreigabe, Lizenz oder unabhängige Unterschrift. Die nachfolgenden Abnahmekriterien für den privaten Betreiberpilot bleiben offen.

**P4.33 · Rückgabe und Prüfung des Pilotarchivs.** Die [Empfangsansicht](https://upgrade92.github.io/SolveEtCalibra/?contract=e8&archive=1&lang=de) prüft in einer frischen Sitzung zwölf Einträge und wiederholt Auftrag, Qualifizierungspaket und Übergabe. Die [Tests](../tests/pilot-archive.test.ts) verlangen den bytegleichen Bericht. Fehlende, doppelte, zusätzliche, vertauschte oder fremde Einträge stoppen. Das gilt auch bei neu berechnetem Verzeichnis. Ein gesperrter Bogen bleibt mit seinem Sperrgrund prüfbar. Der [separate Prüfwert](PILOT_ARCHIVE.md) unterscheidet zwei für sich gültige Lieferungen desselben Auftrags. Er bestätigt keine Identität.

**P4.34 · Betriebsprobe und Rücknahme · synthetische Vorprobe umgesetzt.** Der [Prüfplan](../contracts/e8/runbook-plan.json) ordnet `INC-291` dem Auftrag `CR-291` und der Rücksicherung `DR-01` zu. CAL stoppt, die Pilotleitung eskaliert an OPS, OPS stellt die Vorversion wieder her und QA prüft beide Belege. Ein vollständiges Archiv kann dennoch fachlich gesperrt sein. Die [Prüfung](PILOT_RUNBOOK.md) stoppt auch bei fehlender Zuständigkeit, falscher Reihenfolge, Fristüberschreitung, anderer Werkzeugversion oder vertauschten Belegen. Ein zweites Team kann das Protokoll im Browser oder mit der CLI prüfen. Der [zweite Leser](../scripts/check-runbook.py) rekonstruiert den veröffentlichten Referenzfall. Installation, echte Rücksicherung, Identitätsprüfung und Betriebsfreigabe bleiben beim Betreiber.

**Lieferumfang.** Versionierte Docker-/On-Premise-Referenz mit fixierten Images, SBOM, Konfigurationsvorlage ohne Geheimnisse, Migrations- und Rücknahmeweg. Betriebshandbuch mit Rollen, Überwachung, Störungsmeldung und Updates. SLA- und Backup-Runbook mit Verantwortlichen, Eskalationsfristen, Aufbewahrung, Wiederanlaufzeit (RTO) und maximalem Datenverlust (RPO). Vertrag nennt Nutzungsumfang, Laufzeit, Support, Datenrückgabe und Löschung.

**Abnahme-Checkliste für Entwicklungsdienstleister und Tier-1-Zulieferer**

- [ ] Der ausgefüllte [Abnahmebogen](OEM_PILOT.md) dokumentiert den geprüften Auftrag, die zugelassenen Zielversionen, das Vergleichsergebnis und die Einschränkungen. Der lesende Vorversuch allein erlaubt keinen produktiven Mehrpersonenbetrieb.
- [ ] Einsatzgrenze, Lizenzkette, Ansprechpartner, Datenfreigaben, SLA, RTO und RPO vorab schriftlich vereinbart.
- [ ] Betreiber installiert in leerer Zielumgebung anhand des Handbuchs und prüft Mandantentrennung, Rollen, Adapter und einen vollständigen Freigabenachweis.
- [ ] Betreiber übt Ausfall, Eskalation, Rücknahme und Wiederherstellung aus externer Sicherung. Gemessene Zeiten und Datenverlust halten die vereinbarten Grenzen ein. Nachweise bleiben überprüfbar.
- [ ] Datenexport und Pilotende geprobt. Fachverantwortliche, Betrieb und unabhängige Qualitätssicherung zeichnen das Ergebnis ab.

**Stopp.** Ein offener Pflichtpunkt, ungeklärte Rechte, überschrittenes Wiederanlaufziel oder kritischer Befund blockiert die Übergabe. Ein Pilot begründet keine Serienfreigabe.

## Bisherige Arbeitsabläufe bis P4.19

| Arbeitsablauf | Ausgangslage P4.11 | Abnahmekriterium für SolveEtCalibra | Stand und Priorität |
| --- | --- | --- | --- |
| Projekt überwachen | Einzelne aktive Variante und Audit-Log | Mindestens 200 Varianten gemeinsam prüfen, fehlende Werte und offene Reviews getrennt sehen, nach xCU und Status filtern und den betroffenen Stand öffnen | P4.13 · umgesetzt |
| Stände vergleichen | Dreiwege-Merge mit Konfliktentscheidung | Zwei Stände derselben xCU schreibgeschützt gegenüberstellen, Vorgänger und Zweige einbeziehen, physikalische Differenzen von Schema- und Metadatenänderungen trennen und exportieren | P4.14 · umgesetzt |
| Daten in einer Pipeline prüfen | CI prüft die Anwendung | Lokale JSON-Projektdatei unabhängig nachspielen, Ergebnis je Variante maschinenlesbar ausgeben, ungültige oder nicht freigabefähige Stände mit Fehlercode melden | P4.15 · umgesetzt |
| Lange Historien offline öffnen | Lokales SQLite, Dateiimport und Offline-Cache | Wiederanlauf und Speicher für mehrere Journalgrößen messen, Export nach Offline-Neustart mit Eingabe vergleichen | P4.12 · gemessen |
| Variantenübergreifende Plausibilität | Grenzwerte und Statistik je Revisionslinie | Vergleichsgruppen nach xCU, kompatiblem Schema und Einsatzzweck festlegen. Jede Abweichung auf Vergleichsmenge und Regel zurückführen. Unpassende Einheiten ausnehmen | P4.16 · manuell gewählte Gruppe, statistischer Hinweis |
| Vorlagen und Wiederverwendung | Versionierte Komponenten und Delta-Varianten | Vorlagen mit Herkunft und Gültigkeitsbereich, Übernahmevorschau und Verwendungsnachweis bis zum Fahrzeugstand | P4.17 · umgesetzt |
| Projektarbeit und Prüfprozesse | Lokale Rollen, feste Prüfregel und Kommentar | Aufgaben und Zuständigkeiten je Funktion, prüfbare Statusübergänge und Eskalation. Übergeordnete Prüfpflichten müssen unveränderlich bleiben | P4.18 · lokal mit Rollen umgesetzt |
| Datenformate und Werkzeuganbindung | Begrenztes A2L-Profil, HEX, S-Record, SQLite und JSON | Freigegebener Referenzkorpus, unabhängige Gegenprüfung, dokumentierte Formatgrenzen und reproduzierbare Rundläufe mit Zielwerkzeugen | Vor produktiver Nutzung |
| Mehrere Offline-Projekte | Ein aktives Projekt pro Browserprofil und Origin | Projektverwaltung mit getrennten lokalen Speichern und expliziter Sicherung. Kein Datenverlust oder unbemerkter Projektwechsel | P4.19 · lokal umgesetzt |
| Standortübergreifende Arbeit | Statische Anwendung mit lokal simulierter Identität | Für zentrale Verteilung, Synchronisierung und verbindliche Freigaben müssen Identitäten, Dienstbetrieb, Schlüsselverwaltung, Konfliktregeln und externe Nachweise mit dem Betreiber geklärt werden | Architekturentscheidung |
| Qualifikation | Entwicklungsprüfungen mit synthetischen Daten | Repräsentativer Lasttest auf Zielhardware, unabhängige Fach- und Sicherheitsprüfung, geregelte Freigaben und Datenwiederherstellung | Vor produktiver Nutzung |

## Grenzen des aktuellen Auftrags

Die öffentliche GitHub-Pages-Anwendung bleibt lokal und offline nutzbar. Es werden keine Kundendaten in dieses Repository übertragen. Die Auslieferungs-Pipeline testet nur künstliche Daten. Eine Datenprüfung in einer Betreiber-Pipeline läuft in dessen Umgebung. Für verbindliche Freigaben reichen Hashkette und lokal wählbare Rollen allein nicht aus.

Ergebnisse und Einschränkungen werden in [VALIDATION.md](VALIDATION.md) fortgeschrieben. Maßstab sind reproduzierbare Arbeitsabläufe mit dokumentierten Eingabemengen und Fehlerfällen. Herstellerangaben sind keine gemessenen Vergleichswerte.

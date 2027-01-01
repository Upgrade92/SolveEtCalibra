# OEM-Pilot · Eine Änderung bis zum Fahrzeugstand verfolgen

Plan vom 27.12.2026 · [Roadmap](PRODUCT_ROADMAP.md) · [Quellen und offene Fragen](ENTERPRISE_GAP_ANALYSIS.md#oem-vergleich-nach-p427) · [Bisherige Tests](VALIDATION.md)

**Was kann ein zweites Team ohne Hilfe des Autors entscheiden?** Es erhält einen Änderungsauftrag und zwei Fahrzeugstände. Es muss den betroffenen Parameter am richtigen Betriebspunkt finden, den tatsächlich geprüften Stand benennen und erklären, welche erneuten Prüfungen ein widerrufener Bericht auslöst.

Der erste Versuch begleitet den laufenden Prozess lesend. Der Betreiber stellt die zugelassenen Exporte in seiner Umgebung bereit. Das Kundensystem bleibt führend. Keine Rückbuchung, Fahrzeugfreigabe oder Programmierung. Ein positives Ergebnis bedeutet nur, dass die vereinbarten Nachweise für diesen Fall vollständig und widerspruchsfrei sind.

## Vorbereitung eines bezahlten Versuchs

Die [kommerzielle Linie](PRODUCT_ROADMAP.md#vom-ersten-datensatz-zum-bezahlten-piloten) trennt den lokalen Nachweis, den beauftragten Versuch und die Wiederholung bei einem zweiten Kunden. Vor Beginn die freigegebenen Originalquellen, die Version des Zielwerkzeugs, die fachlichen Sollbefunde und den Zugang des zweiten Teams festhalten. Ein Zahlungsbeleg allein bestätigt keine fachliche Abnahme.

**Versuchsunterlagen für E7.1.** Mit [E7.1a](TOOL_READBACK.md) zuerst das synthetische Paar prüfen. Anschließend den Prüfplan samt Werkzeugrelease, Konfigurationskennung, Modul, Zielzuordnung und Qualitätsangaben vor der Übergabe festlegen. Den SHA-256-Wert des Plans getrennt hinterlegen. Ein zweites Team sichert nach dem Einlesen den originalen Werkzeugexport und dokumentiert die Rücklesung mit eigenem Beleg. Die Zuordnung zum Originalexport vor Ort unabhängig prüfen. Der lokale Abgleich kann eine nachträglich aus der Übergabe erstellte, formal vollständige Abschrift nicht erkennen. Für die Feldabnahme den Originalnachweis und die tatsächlich beobachteten Werte verlangen.

**Abgleich je Werkzeugversion.** Vor dem ersten Lauf mindestens drei freigegebene Quellen samt Herkunft, Einzelplänen und Sollzahlen für [E7.1c](READBACK_CORPUS.md) vereinbaren. Die prüfende Stelle verwahrt die Korpusprüfsumme separat. Alle Pflichtläufe und alle Zellen müssen übereinstimmen. Fehlende Unterlagen nachfordern und Abweichungen für genau diesen Werkzeugstand klären. Der synthetische Versuch `RC-31` dient der Vorbereitung.

**Unabhängige Gegenprüfung für E7.2c.** Die Fachstelle legt [Sollbefund und Umfang](INDEPENDENT_REVIEW.md) vorab fest. Die Gegenstelle erhält nur das Paket und zwei kontrollierte Widerrufsszenarien. Ergebnisse getrennt sichern, dann jede Adresse, jeden Rohwert, die Achsen am Betriebspunkt, frühere Entscheidungen und die Auswirkungen der beiden Mitteilungen abgleichen. Ein gleicher Anzeigewert an verschobener Adresse muss stoppen. Ohne freigegebene Originale, dokumentierte Trennung der Beteiligten und Auflösung aller Widersprüche bleibt die Abnahme offen.

**Übergabeprobe für E7.2b.** Die prüfende Stelle verwahrt die [Vereinbarung](EVIDENCE_PACKAGE.md) getrennt. Das zweite Team reproduziert zuerst die damaligen Entscheidungen in einem leeren Browserprofil. Anschließend die separat bestätigte Mitteilung prüfen. Bei `RV-17` sind `V-17A` und `V-17B` erneut zu prüfen. `V-16` bleibt ausgenommen. Vor und nach dem Widerruf muss die Prüfsumme der Historie identisch sein. Der Versuch stoppt bei überzähligen oder fehlenden Dateien, abweichendem Umfang oder falsch betroffenen Freigaben.

**Zuordnungsprobe für E7.2a.** Zwei [synthetische Prüfpläne](EVIDENCE_PLAN.md) verwenden `BENCH-02` in derselben Version. Beide regulären Läufe müssen bis zum jeweiligen Auftrag zurückführen. Bei vertauschten Berichten muss die Prüfung in beiden Richtungen des Tauschs am Projektbezug stoppen. Vor der Übernahme in einen Betreiberpilot muss die prüfende Stelle den erwarteten Bestand und die getrennt gesicherte Planprüfsumme bestätigen. Ein positiver Dateivergleich erteilt keine Freigabe.

**Zusätzliche Vorprobe für den Werkzeugvergleich.** Mit dem [eingebetteten Kennfeld](A2L_STD_AXIS.md) die Zelle `Torque[4]` mit 300 Nm erst bei 1.500 rpm, danach bei 1.650 rpm beobachten. Im Zielwerkzeug beide Achsen und die Rohwerte ohne Hilfe der Ausgangsdatei zurücklesen. Eine Rückmeldung mit identischem Zahlenwert am alten Betriebspunkt muss scheitern. Die Vorprobe erweitert den technischen Korpus, die sechs Fallpaare und die Beobachtungen zu UX.06 bleiben separat.

**Gemeinsame Adresse.** Beim [Maskenbeispiel](A2L_BIT_MASK.md) beide Feldnamen, Masken, Bytefolge und vollständige Wörter vor und nach dem Rückimport protokollieren. Die Änderung an `FanDuty` muss `HeatLevel` und sämtliche übrigen Bits des jeweiligen Ziels erhalten. Das Labor prüft eine Einzeländerung, beide Änderungen in vertauschter Reihenfolge und die Ablehnung einer überlappenden Maske. Eine Gegenstelle, die pro Adresse nur einen Wert zurückgibt, lässt den Nachweis offen.

**Verschobene Felder.** Bei der [Kennlinie mit zwei Längen](A2L_DYNAMIC_LAYOUT.md) für jeden Lauf die A2L und das verwendete Abbild identifizieren. Das zweite Team liest Zähler, Kapazität, Adresse und Wert von `Torque[1]` sowie die angrenzenden Bytes unabhängig zurück. Beim Zeigerbeispiel zusätzlich Slot und Ziel dokumentieren. Eine Kopie mit geändertem Zeiger und identischen Daten am anderen Ziel muss gesperrt bleiben. Erst nach dieser synthetischen Vorprobe denselben Vergleich mit freigegebenen Eingaben und benannter Werkzeugversion im Betreiberumfeld durchführen.

**Rückrechnung.** Für das [Pumpenbeispiel](A2L_FORMULA.md) in der vereinbarten Zielversion die tatsächlichen Rohcodes und Einheiten vor und nach dem Export rücklesen. Bei 225 l/h werden Code 150 an `0x3000` und unverändert 40 °C an `0x3001` erwartet. Zusätzlich Nullpunkt, Grenzwerte, den nicht darstellbaren Sollwert 144,001 l/h sowie die Variante ohne Inverse vorlegen. Rundung, Einheitentausch und geänderte Fremdbytes gesondert protokollieren. Anschließend den Versuch mit den freigegebenen Originalen und einer unabhängig festgelegten Solltabelle wiederholen. Ohne Rücklesedaten bleibt E7.1 offen.

**Umfang vorab sichern.** Für den [Kompatibilitätsbericht](A2L_COMPATIBILITY.md) je vereinbarter Zielversion mindestens drei unterschiedliche, freigegebene Quellen auswählen. Eine unabhängige Stelle legt vor dem Lauf die erwarteten Objekte, Zellen, Quellorte, Adressen und Einstufungen fest. Quelldateien und Prüfbericht im vereinbarten Bereich aufbewahren. Einen Fall mit unveränderter Gesamtmenge und vertauschter Zelladresse wiederholen. Die Abdeckung muss offen bleiben. Fehlende Rücklesedaten im Zielwerkzeug können auch bei vollständig abgeglichenem Bestand nicht ersetzt werden.

**Vollabbild lesen.** Die zuständige Stelle gibt [Karte, Zielkennung und Basis](PARTIAL_IMAGE.md) getrennt vom Bild vor. Ein zweites Team liest dieselben Zelladressen, Rohwerte und die Belegung der Segmente unabhängig aus. Je Format ein Parameterbyte entfernen und die Satzprüfsumme neu bilden. Bei fehlendem Byte, umgesetzter Adresse oder falscher Zielkennung darf kein Bericht entstehen. Die Übung mit `ORION-W2` ist synthetisch. Freigegebene Originale bleiben beim Betreiber.

## Drei Gegenproben mit heutigen Beispielen

Der [Nachweisindex P4.28](QUALIFICATION_EVIDENCE.md) prüft diese Fälle und einen simulierten Widerruf an den getrennten synthetischen Beispielen. [P4.29](CHANGE_TRACE.md) führt die Gegenproben im gemeinsamen Projekt OrionCold zusammen und ermöglicht die Rückwärtssuche über mehrere Fahrzeugstände.

| Plausibler, aber falscher Schluss | Was sich bereits kontrollieren lässt | Geprüfte Sperre in P4.28 |
| --- | --- | --- |
| „Die RXSWIN ist gleich, also gilt die alte Prüfung.“ | Im [Orion-Modell](../examples/e3/orion-model.json) haben `ECM_01-SW1` und `ECM_01-SW2` beide `OR-GT-001`. Nur SW2 verlangt über `GT-02` zusätzlich `THM_01-SW1`. | Geändertes Softwareartefakt und betroffene Nachweise melden. Fehlende Pflicht-xCU sperrt den neuen Stand. Die frühere Entscheidung bleibt rekonstruierbar. |
| „Revision und Prüfsumme passen, also gehört der Beleg zum jüngsten Import.“ | Der [E6-Export](../examples/e6/orion-responses.json) gehört zu `imp-041`, Version 8. `imp-043`, Version 9 hat dieselbe Revision und dieselbe Nachweisprüfsumme. | Der [ALM-Verweis](ALM_EVENTS.md) bleibt an den historischen Auftrag gebunden. Die falsche Importversion sperrt auch bei gleichem Hash. |
| „Beide Einzelprüfungen sind grün, also gehören sie zusammen.“ | Der [E7-Rundlauf](EXCHANGE_ROUNDTRIP.md) prüft elf Elemente von `ECU_02`. Der [E3-Iststand](../examples/e3/orion-pass.json) enthält `ECM_01` und `TCM_01`. | Der Rundlauf darf die Funktion des Werkzeugs belegen. Als Fahrzeugbeleg für diesen Stand ist er unzulässig. Keine Umbenennung oder stillschweigende Zuordnung. |

## Versuch mit einem gemeinsamen Datenstand

Der [synthetische Datensatz](../examples/e7/cold/trace.json) bindet Auftrag, beide ECM-Revisionen und die folgenden Quellen. Im Betreiberpilot den Ablauf in einer benannten Zielwerkzeugversion mit freigegebenem Material unabhängig wiederholen. Welche Stelle die Daten liefert, wird vor dem Versuch bestätigt.

| Führende Stelle | Eingabe und Bindung | Prüfentscheidung |
| --- | --- | --- |
| Änderungsmanagement | Ein ALM-Auftrag mit Version, Begründung, erlaubter Parameterliste, verantwortlicher Person und Abnahmekriterien | Liegt jede Änderung innerhalb des Auftrags? |
| Fahrzeugarchitektur | PLM-Stücklistenrevision, Markt, Gültigkeit, HW/SW, RXSWIN soweit anwendbar, Sollregelversion und Fahrzeugmenge vor und nach der Änderung | Welche Stände sind betroffen, welche ausdrücklich ausgenommen? |
| Build und Kalibrierung | Git-Commit, Build-ID, Hashes von Software, A2L und Datensatz, xCU-Revision, Rohwert, Einheit, Achsen und Betriebspunkt | Ist die richtige Zelle am richtigen Softwarestand geändert? |
| Zielwerkzeug | Version, Konfiguration, Originalübergabe und separat ausgelesener Rückimport mit eigener Prüfsumme | Stimmen Rohwert, Bedeutung, Reifegrad und Pflichtmetadaten überein? Bei fehlender Information bleibt das Ergebnis offen. |
| Prüfstand | Lauf-ID, Konfiguration, gemessener Stand, Bericht, Gültigkeit, Widerruf, gegebenenfalls MDF4 mit Kanälen und Zeitbasis | Deckt der Bericht genau diese Revision und den geforderten Versuch ab? |
| Unabhängige Prüfung | Historische Entscheidung, prüfende Stelle, Zeitpunkt, Beleg-ID, Version des Prüfplans und archivierte Eingaben | Lässt sich die Entscheidung mit dem damaligen Kenntnisstand wiederholen? Darf derselbe Beleg heute noch verwendet werden? |

Jeder Verweis führt innerhalb desselben Mandanten und Projekts zum Original und zurück. Eine Stelle außerhalb des erzeugenden Systems legt die erwarteten Zuordnungen, betroffenen Stände und Sperrgründe vorab fest. Sie prüft Originale und Ergebnisse mit einem getrennten Verfahren. Browser und CLI mit demselben Prüfcode zählen für die Unabhängigkeit als eine Implementierung.

**Verbindliche Zuordnung für P4.29.** A bleibt auf `Serie_01` mit der alten ECM-Revision und `BENCH-01`. B und C verwenden die neue ECM-Revision aus `Winter_02` mit TCM_01 bzw. THM_01. Nach Widerruf von `BENCH-02` müssen genau B und C als erneut zu prüfen erscheinen. Die historische Sicht behält die ursprüngliche Entscheidung samt Zeitbezug. Die aktuelle Sicht sperrt die Wiederverwendung des Belegs und nennt Auftrag und Verantwortliche.

**Auftragsgrenze.** Für `CR-291` die vollständigen Rohdatensätze vergleichen. Zulässig sind IdleSpeed und StartSpeed bei −20 °C und 10 V mit Zielwerten von 750 bis 1.100 rpm einschließlich. Schon eine zusätzliche Änderung von EgrLimit um einen Prozentpunkt muss den Nachweis stoppen. [Referenzlauf und Gegenproben](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&trace=1&lang=de)

## Vor der Beauftragung des unabhängigen Teams

Mit den [Qualifizierungsvorlagen](QUALIFICATION_KIT.md) lassen sich Auftragsgrenze, Fehlwirkungen und erwartete Ergebnisse vorab durchspielen. Das öffentliche Beispiel gilt nur für den synthetischen Auftrag `CR-291`. Für den konkreten Pilotversuch dokumentiert der Betreiber separat, welche Anforderungen durch eigene Originalfälle, unabhängige Sollwerte und Gegenprüfungen abgedeckt sind. Die verantwortliche Stelle bewertet offene Auswirkungen, Fehlererkennung und die zulässige Nutzung der Ergebnisse. Ein vollständiges Beispielpaket setzt keinen der folgenden Abnahmepunkte auf bestanden.

## Abnahmebogen für den lesenden Pilotversuch

**Vorab festlegen.** Fachbereich und unabhängige Qualitätssicherung vereinbaren Zielwerkzeug, Versionen, Datenrechte, Referenzverfahren und Messziele. Der Betreiber bestimmt Aufbewahrung, Zugriff, Rückgabe und Löschung. Ohne nutzbares Zielwerkzeug oder unabhängige Sollbefunde bleibt es bei der synthetischen Erprobung. P4.29 zeigt einen Referenzlauf und elf benannte Gegenproben. [P4.30](PILOT_CASES.md) stellt die sechs Fallpaare für eine öffentliche Probe mit zwei Ansichten bereit. Die Zeitwerte der Musterabgaben sind konstruiert. Für den eigentlichen Versuch eigene, unveröffentlichte Fälle und einen vorab getrennt hinterlegten Lösungsschlüssel verwenden. Den heutigen Kundenprozess im vorgesehenen Zielwerkzeug unabhängig messen. Alle vier Messgrößen unten bleiben bis dahin offen.

**Versuchsaufbau.** Sechs gültige Fälle und sechs jeweils einzeln veränderte Gegenfälle. Für jeden Gegenfall gibt es eine passende gültige Kontrolle. Die drei obigen Fehlermuster in das gemeinsame Projekt übertragen. Hinzu kommen vertauschte Kennfeldachsen bei gleichem Zahlenwert, geänderter Rohwert bei gleichem Anzeigetext und ein widerrufener Pflichtbericht. Eine absichtlich fehlende Information muss als offen oder gesperrt erkennbar sein.

Zwei eingewiesene Teams bearbeiten je zwölf Fälle. Pro Fall testet ein Team den heutigen Kundenablauf und das andere SolveEtCalibra. Für die Hälfte der Fälle die Zuordnung tauschen, gültige und fehlerhafte Fälle ausgleichen und die Reihenfolge variieren. Die Prüfer kennen die Sollbefunde vorher nicht. Die Zeit läuft vom Öffnen des Auftrags bis zur dokumentierten Entscheidung einschließlich Rückwärtssuche. Einrichtungsaufwand, Wartezeiten, Rückfragen, manuelle Übertragungen und Abbrüche getrennt erfassen.

| Messgröße | Vorläufiges internes Ziel | Befund vor dem ersten Versuch |
| --- | --- | --- |
| Richtige Zuordnung und Entscheidung | 12 von 12 einschließlich aller betroffenen und ausgenommenen Stände. Keine fälschliche Bestätigung und keine pauschale Sperre gültiger Kontrollen. | Offen |
| Nachvollziehbarkeit | Alle Pflichtverweise in beide Richtungen auflösbar. Identischer historischer Befund nach neuem Build und erneutem Öffnen. | Offen |
| Nutzen gegenüber dem Kundenablauf | Bei vollständiger und korrekter Auswertung beider Verfahren mindestens 30 % kürzere Medianzeit und keine zusätzlichen manuellen Übertragungen. | Ungemessen |
| Unabhängigkeit | Fachliche Gegenprüfung der Originale durch ein zweites Team ohne Erläuterung durch den Autor. Werkzeugversionen, Grenzen und Abweichungen protokolliert. | Offen |

Zeitgewinn = 1 − Medianzeit mit SolveEtCalibra / Medianzeit im bisherigen Verfahren. Fehler und Abbrüche nie aus der Bilanz streichen. Bei unvollständigem oder fehlerhaftem Vergleich keinen Geschwindigkeitsvorteil ausweisen. Die Stichprobe entscheidet über einen Folgeversuch. Eine allgemeine Markt- oder Leistungsaussage lässt sich daraus nicht ableiten.

**Entscheidung.** Schon eine falsche Bestätigung, ein unerklärter Datenverlust oder ein unberechtigter Zugriff stoppt den Versuch. Bei korrekter Prüfung ohne Zeitgewinn zuerst den größten manuellen Aufwand untersuchen. Für eine Ausweitung dokumentieren Fachbereich und unabhängige Prüfung die Ergebnisse, offenen Befunde und den ausdrücklich zugelassenen Umfang.

### Protokoll zum Ausfüllen

| Eintrag | Vom Betreiber festzuhalten |
| --- | --- |
| Versuch | Datum, Fall-ID, Team, Verfahren, Versionen, Rechte, Ablage der Originale und des vorab fixierten Sollbefunds |
| Fachliches Ergebnis | Auftrag, Ausgangs- und Zielstand, erwartete und ermittelte Menge, Entscheidung, Sperrgrund, Nachweis-ID |
| Aufwand | Dauer, Rückfragen, manuelle Übertragungen, Wartezeiten, ggf. Abbruchgrund |
| Abschluss | Abweichungen, Wiederholungsbedarf, Urteil der unabhängigen Prüfung, Verantwortliche und Umfang des nächsten Versuchs |

Die ausgefüllte Fassung bleibt in der Betreiberumgebung.

## Getrennte Lastprobe vor dem Mehrpersonenbetrieb

Vorgeschlagenes E6-Profil für den privaten Dienst. Zwei Standorte mit je 30 gleichzeitigen Sitzungen im selben Projekt. Ein zweiter Mandant führt parallel Kontrollzugriffe mit identischen fachlichen Kennungen aus. Automatisierte Sitzungen und tatsächlich beteiligte Fachpersonen getrennt ausweisen.

1. Über 30 Minuten bearbeiten die 60 Sitzungen jeweils mindestens zehn Aufträge. Eine Standortverbindung für fünf Minuten unterbrechen. Unabhängige Änderungen und konkurrierende Entwürfe auf derselben Basis gezielt mischen.
2. Einer Person während der Trennung das Schreibrecht auf eine Kennlinie entziehen. Einen Auftrag nach erfolgter Buchung ohne Empfangsbestätigung wiederholen. Einen Konflikt und einen Freigabebeleg über eine echte Rücksicherung hinweg nachprüfen.
3. Für jede Auftrags-ID Endzustand, Anzahl dauerhafter Buchungen und Belegzuordnung rekonstruieren. Keine verlorene bestätigte Änderung, keine doppelte Wirkung, keine Fremdauskunft, keine stille Konfliktauflösung. Zugriffe mit entzogenen Rechten bleiben gesperrt.
4. Latenz bis zur Bestätigung und Zeit bis zum vollständigen Abgleich nach Rückkehr des Netzes getrennt messen. p50, p95, Fehlerrate, Datenvolumen und Spitzenlast festhalten. Betreiber und Fachbereich vereinbaren Grenzen vor dem Lauf. Für die Betriebsabnahme gelten zusätzlich die Lastwiederholungen und Wiederanlaufziele aus [E1 und E8](PRODUCT_ROADMAP.md).

## Abnahme vor der Pilotübergabe

Den [Abnahmebogen aus P4.32](PILOT_HANDOFF.md) an `CR-291` durchspielen. Die Übung macht sechs Zuständigkeiten sichtbar. Der fachliche Vergleich und der Zeitversuch oben bleiben eigenständige Prüfungen. Die synthetische Akte bestätigt keine Durchführung beim Kunden.

| Vor Übergabe festhalten | Im Betreiberpilot zu belegen |
| --- | --- |
| Auftragsgrenze und Prüfumfang | Originale, konkrete Versionen, unabhängige Sollwerte und Ergebnis des Fachvergleichs |
| Rechte und Vertragsrahmen | Schriftlich bestätigter Umfang, Laufzeit, Kontakte, Nutzungs- und Datenrechte |
| Ausfall und Wiederanlauf | Vorab vereinbarte Ziele, tatsächlich wiederhergestellte Inhalte und Zeiten einschließlich Verifikation |
| Pilotende und Abweichungen | Export, Empfangsbestätigung, Zugriffsende, Löschprotokoll sowie dokumentierte Nachprüfung jeder Korrektur |

Offene Punkte, ungeklärte Rechte und Zielüberschreitungen stoppen die Übergabe. Ein Abschlussvermerk ohne passenden Beleg genügt nicht. Originale, Verträge und Unterschriften in der Betreiberumgebung belassen.

## Die Übergabe ohne Projektzugriff durchspielen

Team A wählt im [Bogen](PILOT_HANDOFF.md) `DR-02` und sichert Bericht, Archiv und Prüfwert. Team B erhält die [Rückgabe](PILOT_ARCHIVE.md) und den Vergleichswert über getrennte Wege. Es prüft die Datei in einer frischen Sitzung ohne Zugriff auf das Projekt von Team A und legt den rekonstruierten Befund vor. Beide Teams vergleichen erst danach die Berichte. Erwartet werden dieselben Eingabebytes und dieselbe Entscheidung bei 1.800 Sekunden RTO und 300 Sekunden RPO.

Als Gegenprobe ersetzt Team A das Archiv durch den vollständigen Lauf `DR-01` zum selben Auftrag. Der ursprüngliche Prüfwert muss die Verwechslung aufdecken. Eine zweite Gegenprobe mit ungeklärter Abweichung und **passendem** Prüfwert muss die Sperre trotz vollständiger Akte erhalten. Für die spätere Betreiberabnahme bleiben Originale, Empfangsbestätigung, unabhängige fachliche Prüfung und Nachweis des Zugriffsendes erforderlich.

## Störung und Rücknahme vor dem Betreibertermin prüfen

Für diese [Vorprobe](PILOT_RUNBOOK.md) mit der festgelegten Lieferung `DR-01` beginnen. Team A übergibt das Protokoll ohne den erwarteten Befund. Team B wiederholt die Prüfung offline und benennt die erste verletzte Bedingung, die verantwortliche Rolle, die Rückkehrversion und die beiden Zeitziele. Erst danach die Berichte und Eingabeprüfsummen vergleichen. Im Grenzfall 180/181 Sekunden muss sich das Ergebnis ändern, obwohl die Wiederanlaufzeit gleich bleibt.

Für einen realen Termin vereinbaren Betreiber und Fachbereich vorab Verantwortliche, Messpunkte, Grenzwerte und Belege. Die Nachweise für den tatsächlichen Ausfall, die Identitäten und die Rücksicherung aus einer externen Kopie bleiben außerhalb des öffentlichen Repositorys.

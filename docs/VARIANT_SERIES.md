# Variantenserien und Prüfstandsberichte · P4.22

[Werkstatt](https://upgrade92.github.io/SolveEtCalibra/?lang=de) · [Prüfprotokoll](VALIDATION.md) · [Technische Grenzen](ARCHITECTURE.md)

## 200 Ziele prüfen

1. **Variantenserien → Beispiel mit 200 Varianten** erzeugt [ein synthetisches Projekt](../src/seriesExample.ts) im Worker. Die Aktion liest keine Werte aus dem Arbeitsprojekt. `GT-200.json` über **Import** mit eigenem Projektnamen laden und **Hier wechseln** wählen.
2. Als **Kalibrierpilot** die **Variantenserien** öffnen. `GT_Cold` bindet `ColdStart` v1 an `ECM_01` und den Namensanfang `GT_`. Die Referenz bleibt außen vor. Die Zeile `GT_001` aufklappen und die Revision, die A2L-Kennung und den Wechsel von 790 auf 850 rpm prüfen.
3. Alle elf Seiten durchsehen. Die Referenz zählt als eigene Vorschauzeile. Die Zielmenge bestätigen, die Entscheidung begründen und **Serie gemeinsam buchen** wählen. Die Vorschau neu prüfen. Sie zeigt 200 unveränderte Zielzweige und eine ausgeschlossene Referenz.
4. Über **Export** eine externe Projektkopie als JSON oder SQLite speichern. Nach erneutem Import müssen Journal-Endhash, Ausgangsrevisionen und Werte übereinstimmen. Änderungen bleiben lokale Entwürfe. Review und Freigabe erfolgen weiterhin pro Revision.

### Warum ein statistischer Treffer keine Regel ersetzt

Im Beispiel sind 800 bis 1.150 rpm einschließlich zulässig. Die ersten sieben Varianten haben eigene Revisionen. Die übrigen 193 teilen dieselbe Ausgangsrevision mit 830 rpm. Die acht Messwerte für die Quartile sind 790, 800, 800, 810, 820, 830, 860 und 1.100 rpm. Verschiedene Revisionshashes mit gleichem Wert zählen einzeln. Von einer gemeinsamen Revision geht nur eine Beobachtung in die Stichprobe ein.

| Variante | Ausgangswert | Fachregel | IQR-Hinweis |
| --- | ---: | --- | --- |
| `GT_001` | 790 rpm | Grenze unterschritten | Verstoß übersehen |
| `GT_007` | 1.100 rpm | Zulässig | Fehlalarm |
| Weitere 198 Ziele | 800 bis 860 rpm | Zulässig | Kein Hinweis |

Das Band reicht von 743,75 bis 893,75 rpm. Grundlage sind linear interpolierte Quartile mit 1,5-fachem Quartilsabstand. Die Zähler beziehen sich auf Varianten vor der Buchung. Ohne vier unterschiedliche auswertbare Revisionen gibt es keine statistische Entscheidung. Fehlende, inkompatible und außerhalb der A2L-Grenzen liegende Werte liefern keine Stichprobe. Für die Buchung muss der **neue** Wert die Fachregel und die Zielgrenzen einhalten. Damit kann eine Sammeländerung auch einen vorhandenen Fehler beheben.

## Eigene Serie definieren

1. Unter **Komponenten** eine Version mit den gewünschten Parametern sichern. Die Serie überträgt alle Schlüssel dieser Version. Ein numerischer Schlüssel dient zusätzlich als Prüfgröße der Serie.
2. Als **Prüfstelle** unter **Variantenserien** Regel-ID, verantwortliche Stelle, Komponentenversion, Bereich, Prüfgröße, physikalische Grenzen und letzten gültigen UTC-Tag festlegen. Ausnahmen zeilenweise in der Form `GT_009 = eigener Prüfaufbau` begründen. Mit Kommentar aktivieren. Eine Fortschreibung behält Komponente und xCU und erhöht die Regelversion um eins.
3. **Alle Varianten derselben xCU** schließt auch Zweige ohne frühere Übernahme ein. **Nur abhängige Zweige** folgt protokollierten Komponentenübernahmen, Verzweigungen und beiden Eltern einer Zusammenführung. Spätere Einzeländerungen lösen die Zuordnung nicht. Bei einer Zusammenführung dient die höhere der beiden zuletzt erfassten Versionen als Hinweis. Der Namensanfang wird wörtlich verglichen. Leerer Namensanfang umfasst den ganzen Bereich.
4. In eine berechtigte Schreibrolle wechseln. Die Vorschau nennt Ausschlüsse und zeigt gesperrte Ziele separat. Definition, Skalierung, Einheit, Achsen, Rechte, A2L- und Regelgrenzen prüfen. Die Anzeige nennt bis zu zehn Schlüssel pro Zeile und zwanzig Zeilen pro Seite. Auch weitere Zeilen derselben Variante gehören zur Vorschau.
5. Die Bestätigung gilt für den geprüften Projektstand, die Regelversion, die geordneten Varianten mit ihren Revisionshashes, die Rolle und den UTC-Tag. Bei einer Sperre die Ursache beheben und neu prüfen. Die Werkstatt speichert nur den vollständigen neuen Stand. Eine unveränderte Variante erhält keine neue Revision.

Die fachliche Serienregel gilt für diese Sammelbuchung. Sie ist keine allgemeine Freigaberegel für alle manuellen Änderungen. Eine aktivierte Berichtspflicht gilt dagegen für die gesamte xCU.

## Einen Prüfstandsbericht binden

1. Als **Prüfstelle** unter **Prüfung → Berichtspflicht einrichten** Prüfstand-ID, Messkonfiguration und Grund eintragen. **Prüfvorgabe aktivieren** wirkt sofort auf alle Varianten der xCU. Für Projekte ohne Vorgabe ändert sich der bisherige Ablauf nicht.
2. Am getesteten Stand **Berichtsvorlage speichern** wählen. Das Prüfteam ergänzt die leeren Felder. Für eine andere Revision oder Vorgabe eine neue Vorlage verwenden.
3. Die endgültige Datei als UTF-8-JSON ohne BOM bis 65.536 Byte sichern. Die Prüfstelle erhält den Sollwert aus einem getrennt verwalteten Nachweis. Das Prüfteam kann beispielsweise `sha256sum Lauf42.json` auf die endgültige Datei anwenden. Schon ein zusätzlicher Zeilenumbruch ändert den Hash.
4. Unter **Berichte und Vorgaben verwalten** Datei, Sollprüfsumme und Begründung angeben und **Bericht binden** wählen. Auch fehlgeschlagene Läufe sind dokumentierbar. Der letzte gebundene Bericht zur Revision entscheidet. Ein Widerruf reaktiviert keinen älteren Erfolg.

| Felder des flachen JSON-Objekts | Bedingung |
| --- | --- |
| `format` | `solve-et-calibra/bench/1` |
| `xcu`, `revision`, `policy`, `bench`, `setup` | Aus der Vorlage übernehmen. Die Hashes bezeichnen die gesamte Revision und das Aktivierungsereignis der Vorgabe. |
| `id` | Projektweit eindeutige Lauf-ID, etwa `Lauf42`. Kennungen beginnen mit Buchstabe oder Unterstrich. |
| `date`, `until` | Erster und letzter gültiger Tag im Format `YYYY-MM-DD`, jeweils einschließlich in UTC. Der Buchungstag liegt im Intervall. |
| `result`, `summary` | `pass` oder `fail` und eine kurze Beschreibung mit höchstens 2.000 Zeichen. |

Alle Werte sind Zeichenketten. Zusätzliche und doppelte Felder sind unzulässig. Der Sollwert ist eine Zeichenkette aus 64 kleinen Hexadezimalzeichen und wird separat eingegeben.

## Wann sperrt die Werkstatt?

Bei aktiver Vorgabe zählen allein passende, gültige und bestandene Berichte. Eine neue Revision, ein Wechsel der Vorgabe, Ablauf, ein fehlgeschlagener Lauf oder Widerruf sperren die aktuelle Verwendbarkeit. Das betrifft Freigabe, neue Fahrzeugbündelung, Patch-Kopie und die Projektprüfung per CLI. Zweige mit identischem Revisionshash teilen den Nachweis. Eine Änderung am Zweig erzeugt einen neuen Hash. Ein passender neuer Bericht kann eine frühere Freigabe derselben unveränderten Revision wieder nutzbar machen.

Die damalige Entscheidung eines gespeicherten Fahrzeugstands bleibt überprüfbar. Das Manifest `solve-et-calibra/vehicle/3` hält die beim Bündeln gültigen Berichtsdaten einschließlich Kurztext, Lauf-ID und SHA-256 für Fahrzeug und gegebenenfalls Basis fest. Die Prüfung dieses historischen Manifests beantwortet eine andere Frage als die aktuelle Projektprüfung. Ohne solche Belege bleiben die früheren Manifestformate erhalten.

**Vertrauensgrenze.** Der Projektverlauf enthält den Bericht im Klartext. Archiv und Manifest entsprechend schützen. Die Werkstatt prüft Inhalt, Zuordnung und Hash. Sie belegt weder die Identität des Prüfers noch die Herkunft des Sollwerts oder die Messqualität. Rollen und Uhrzeit stammen aus der lokalen Umgebung. Es gibt keine zentrale Prüfstandsanbindung und keine automatische Freigabe für ein Serienfahrzeug.

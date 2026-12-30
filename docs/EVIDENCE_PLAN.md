# E7.2a · Nachweiskette über Projektgrenzen hinweg prüfen

[Ansicht öffnen](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&plan=1&lang=de) · [Beispieldaten](../examples/e7/plans) · [Prüfer](../contracts/e7/evidence-plan.ts) · [Prüfprotokoll](VALIDATION.md)

Ein Prüfbericht namens `BENCH-02` liegt in zwei Projekten vor. Beide Berichte tragen Version 1 und ein positives Ergebnis. Welcher gehört zum Fahrzeug? Die Prüfung verfolgt den Weg vom Auftrag bis zum Fahrzeug und löst die Verweise vom Fahrzeug zurück zum Auftrag auf. Jede Prüfung gilt für genau einen Mandanten, ein Projekt und einen Stichtag.

## In zwei Minuten ausprobieren

1. Im Arbeitsplatz **Pilot & Nachweise → Nachweiskette prüfen** öffnen. Bei **Boreal** das zweite Fahrzeug `V-17B` wählen. **Zurück zum Auftrag** führt über `BENCH-02` und `RB-17` bis `WO-17`. Eine Zeile öffnen, um die zugehörige SHA-256-Prüfsumme zu sehen.
2. **Solstice** öffnen. Der Auftrag `FLOW-8` betrifft `P-08`. Der gleichnamige Bericht gehört zu einer anderen Revision. Für die Pumpe gilt `x² / 100`. So wird aus dem Rohwert 150 ein Durchfluss von 225 l/h.
3. **Bericht vertauscht** wählen. Die Prüfung stoppt bei `CONTEXT · project`. **Gegenimport fehlt** und **Fahrzeug doppelt** führen zu `MISSING` und `DUPLICATE`. Kein vorheriger Prüfpfad bleibt stehen.
4. Über **Originale und Prüfsummen** alle drei Dateien eines Beispiels herunterladen. Unter **Eigene Dateien** in die passenden Felder laden. Der Sprachwechsel behält Dateien und Fahrzeugauswahl. Ein Wechsel des Prüffalls verwirft die Auswahl. Die Seite läuft nach dem ersten vollständigen Laden auch offline.

| Projekt und Prüfplan | Originale und Änderung | Geprüfte Zuordnung |
| --- | --- | --- |
| [North · Boreal](../examples/e7/plans/boreal) · ColdTorque v2 | HEX, Kennfeld mit eingebetteten Achsen, `Torque[4]` bei 1.500 rpm und 30 °C von 280 auf 300 Nm | 11 Zellen, 8 Belege, `WO-17` zu `V-17A` und `V-17B` |
| [South · Solstice](../examples/e7/plans/solstice) · Cooling v4 | S-Record, `FORMULA`, `PumpFlow` von 120 auf 150 roh und 144 auf 225 l/h | 2 Zellen, 7 Belege, `FLOW-8` zu `P-08` |

## Was vor der Prüfung vorliegen muss

| Eingabe | Zweck |
| --- | --- |
| `plan.sha256` | SHA-256 der exakten Bytes von `plan.json`, 64 kleine Hexzeichen mit optionalem abschließendem LF oder CRLF. Vom prüfenden Team getrennt sichern. |
| [plan.json](../contracts/e7/evidence-plan.schema.json) | `solve-et-calibra/evidence-plan/1` legt Mandant, Projekt, Plankennung, positive Planversion, Stichtag, Rückleselauf, Prüfstandsvorgabe und den vollständigen Sollbestand fest. Jede Anforderung enthält Art, ID, Version und Inhaltsprüfsumme. |
| [sources.json](../contracts/e7/evidence-sources.schema.json) | `solve-et-calibra/evidence-sources/1` trägt die gleichen vier Kontextfelder, die tatsächlichen Belege und acht UTF-8-Originale. Die Reihenfolge der Belege ist frei. |

**Zwei Zeitpunkte.** Vor dem Werkzeugversuch den [Rückleseplan E7.1a](TOOL_READBACK.md) samt Prüfsumme getrennt sichern. Nach Vorliegen der Belege fixiert die prüfende Stelle den erwarteten Bestand für die Stichtagsprüfung E7.2a. Sie gleicht dabei insbesondere den erwarteten Rückleseplan mit der zuvor gesicherten Prüfsumme ab. Wer den Sollbestand ungeprüft aus dem zugelieferten Istbestand ableitet, kann keine unabhängige Zuordnung belegen. Die gemeinsam ausgelieferten Beispieldateien dienen der Wiederholung.

**Eingabegrenzen.** Jede Datei umfasst höchstens 256 KiB. JSON muss gültiges UTF-8 enthalten. Doppelte Felder, unbekannte Eigenschaften, ungültige Versionen und unvollständige Sätze stoppen. `originals` enthält eingebettete Zeichenketten für `software`, `a2l`, `baseline`, `image`, `readbackPlan`, `handoff`, `receipt` und `capture`. Zeilenenden und Leerzeichen der Originale bleiben erhalten. Es gibt keine Pfadauflösung, Netzabfrage oder Ergänzung aus dem Arbeitsplatz.

## Sieben Stationen des Profils E7.2a/1

| Station | Was der Prüfer abgleicht |
| --- | --- |
| 1 · Auftrag | Eigentümer, Begründung, Ausgangs- und Zielstand, erlaubte Schlüssel, Einheit und geschlossene Zielintervalle. |
| 2 · Build | Vorgängerauftrag, Softwareartefakt, xCU, Hardware, Softwarekennung, RXSWIN, Modul und A2L-Prüfsumme. |
| 3 · A2L | Modul und exakte Originalbytes einschließlich Zeilenenden. |
| 4 · Delta | Beide vollständigen Parameterabbilder, alle deklarierten und tatsächlichen Rohwertänderungen, physikalische Zielwerte und sämtliche umgebenden Bytes. Eine ungenannte Änderung stoppt auch bei gültiger Dateiprüfsumme. |
| 5 · Gegenimport | E7.1a rekonstruiert die CDFX-Übergabe, prüft den gesonderten Beleg und vergleicht jede Rücklesezelle samt Adresse, Betriebspunkt, Qualität und Prozessdaten. |
| 6 · Prüfbericht | Bericht nach `solve-et-calibra/bench/1`, Kennung, Aufbau, Richtlinie, xCU, Zielrevision, Ergebnis `pass`. Der Bericht muss ab dem Rücklesetag vorliegen und am Stichtag gültig sein. |
| 7 · Fahrzeug | Ein bis 32 eindeutige Fahrzeuge mit Zielstand, xCU, Hardware, Softwarekennung, RXSWIN und genau der geprüften Revision. |

Die sechs ersten Stationen sind je einmal erforderlich. Jeder Beleg enthält Mandant und Projekt. Ab dem Build verweist `parentSha256` auf den Inhalt des unmittelbaren Vorgängers. Die [formale Spezifikation](FORMAL_SPECIFICATION.md) beschreibt Kanonisierung, Revisionsbindung und Pfadprüfung. Das Profil beschränkt Änderungen auf numerische Größen bei gleichbleibendem Speicherlayout. Teilabbilder, Firmwarebereiche, Layoutwechsel und geänderte verbale Codes bleiben außerhalb des Profils.

## Lokale Wiederholung

```sh
mkdir -p /tmp/solve-evidence
for name in boreal solstice
do
  d="examples/e7/plans/$name"
  npm run --silent check:evidence-plan -- "$d/plan.sha256" "$d/plan.json" "$d/sources.json" > "/tmp/solve-evidence/$name.json" || exit 1
done
python3 scripts/check-evidence-plan.py /tmp/solve-evidence
```

Browser und [CLI](../scripts/check-evidence-plan.mjs) erzeugen denselben Bericht. Exitcode `0` bestätigt den technischen Vergleich, `1` kennzeichnet Eingabe- und Dateifehler, `2` eine fachliche Abweichung einschließlich falscher Planprüfsumme. `checked` zählt die bereits inhaltlich zugeordneten Belege. Erst bei `ok: true` enthält `routes` für jedes Fahrzeug in Planreihenfolge sieben Inhaltsprüfsummen vom Auftrag zum Fahrzeug. Die Berichte enthalten keine Originaltexte, Dateipfade oder Fahrzeugkennungen. Auch Prüfsummen können zuordenbar sein.

Der [Python-Leser](../scripts/check-evidence-plan.py) berechnet für die zwei öffentlichen Beispiele die Verweise rückwärts, die Revisionsbindungen, geänderten Bytes und sichtbaren XML-Werte mit einem zweiten Verfahren. Ohne Verzeichnisargument prüft er nur die Beispiele. Diese Kontrolle ersetzt keine Rücklesung in einer benannten Version von INCA oder CANape.

**Grenze der Aussage.** `fieldAcceptance` bleibt `open`. Die Beispiele enthalten synthetische Build-Texte und Laborwerte. Herkunft, Identität, Vollständigkeit des vereinbarten Plans und Fahrzeugfreigabe erfordern getrennte Nachweise. [CR-291](CHANGE_TRACE.md) bleibt der feste Kontrollfall für die historische Entscheidung und den Widerruf. [E7.2b](EVIDENCE_PACKAGE.md) ergänzt das portable Paket und die projektabhängige Widerrufsauswertung für einen vereinbarten Satz von Planständen.

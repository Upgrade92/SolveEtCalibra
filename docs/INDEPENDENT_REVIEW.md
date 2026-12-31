# E7.2c · Unabhängige Gegenprüfung

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&review=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&review=1&lang=en) · [Beispieldaten](../examples/e7/review/boreal) · [Prüfprotokoll](VALIDATION.md)

**300 Nm am falschen Ort.** In **Pilot & Nachweise → Unabhängige Gegenprüfung** den Fall **Adresse verschoben** wählen. Die Anzeige für `ColdTorque@2 / Torque[4]` bleibt bei 300 Nm. Das Soll und die Werkstatt nennen `0x10008`. Der veränderte Zweitbefund nennt `0x1000A`. Der Abgleich stoppt mit `MISMATCH`. **Prüfbericht speichern** liefert JSON, **Befund als Text** die Gegenüberstellung in der gewählten Sprache.

## Referenzlauf

Im **Referenzlauf** lässt sich jede der elf Zellen in beiden Planständen aufrufen. Bei `Torque[4]` gehören 1.500 rpm zur X-Achse und 30 °C zur Y-Achse. Das erste Abbild ändert 260 auf 280 Nm, das zweite 280 auf 300 Nm. Bei **Betriebspunkt vertauscht** stimmt der Wert noch, die Achsenfolge weicht ab. Bei **Fahrzeug fehlt** unterschlägt der Zweitbefund ein Fahrzeug. **Gleiche Prüfstelle** setzt die Kennung einer bereits beteiligten Stelle ein. Die vier negativen Beispiele simulieren abweichende Eingaben im Browser.

Jede der beiden Mitteilungen stellt einen eigenen Versuch mit denselben drei historischen Freigaben dar. Beide gemeinsam als wirksame Widerrufe auszulegen würde den Versuch verändern.

| Mitteilung | Bericht | Erneut prüfen | Ausgenommen | Betroffene Belege |
| --- | --- | --- | --- | --- |
| RV-17 | BENCH-02 | V-17A, V-17B | V-16 | WO-17, QA-17, REL-17A, REL-17B |
| RV-16 | BENCH-01 | V-16 | V-17A, V-17B | WO-16, QA-16, REL-16 |

Die Details unter jeder Mitteilung zeigen auch die ausgenommenen Aufträge, Prüfungen und Freigaben. Der historische SHA-256-Wert bleibt in beiden Läufen gleich. Der Status „ausgenommen“ bezieht sich ausschließlich auf die jeweilige Mitteilung.

## Getrennte Durchführung beim Betreiber

1. **Umfang festlegen.** Die Fachstelle bestätigt die [Vereinbarung und Originale](EVIDENCE_PACKAGE.md), die beiden getrennten Prüfszenarien und die Zuordnung zur prüfenden Stelle. Sie erstellt den [Sollbefund](../contracts/e7/review-reference.schema.json) aus den fachlichen Vorgaben vor dem Vergleich. Das Soll umfasst auch alle unveränderten Achsen und Nachbarzellen, historische Entscheidungen und beide Seiten jeder Auswirkungsmenge. Prüfsumme vorab getrennt verwahren. Das Beispiel enthält eine [feste Referenz](../examples/e7/review/boreal/reference.json).
2. **Blind lesen.** Die Gegenstelle erhält ausschließlich das Paket und die zwei Mitteilungen in vereinbarter Reihenfolge. Den freigegebenen [Python-Leser](../scripts/read-independent.py) in einer getrennten Umgebung ausführen. Identifikator und tatsächliche UTC-Zeit des Laufs angeben. Der Leser benötigt weder Sollbefund noch TypeScript-Bericht, Projektbestand oder Netzwerk. Den [Zweitbefund](../contracts/e7/review-reading.schema.json) und seinen SHA-256-Wert auf getrennten Wegen übergeben.
3. **Vergleichen.** Unter **Eigene Dateien prüfen** die acht Eingaben in der nachstehenden Reihenfolge zuordnen. Der Vergleich wiederholt den historischen Lauf und beide Widerrufe mit dem Werkstattverfahren. Ein Gegenfall liefert die widersprechenden Felder mit Sollwert und beiden Istwerten. Bei einem Stopp wird kein vollständiger Ergebnissatz bestätigt. Geänderte Dateien entwerten die vorherige Anzeige.
4. **Fachlich entscheiden.** Vor Ort die Herkunft der Originale, die Trennung der Personen und ihrer Berechtigungen, den Zeitpunkt der Sollfestlegung und die tatsächliche Durchführung belegen. Bei offenen Widersprüchen stoppen, Ursache festhalten und einen neuen versionierten Lauf anlegen. Den vereinbarten Sollbefund des bisherigen Laufs unverändert aufbewahren.

Die öffentlichen Rollen und Zeitpunkte sind synthetisch. Die Prüfsummen im Beispiel werden gemeinsam veröffentlicht, damit jeder den Dateivergleich wiederholen kann. Sie belegen weder eine getrennte Verwahrung noch die Identität einer Person. Der Browser führt kein Python aus. Die Referenzansicht verwendet den aufgezeichneten Zweitbefund. Die Tests erzeugen ihn in einem separaten Python-Prozess neu.

## Reproduzierbarer Lauf

Aus dem Repository mit installierten Abhängigkeiten, Node.js 24 und Python 3.9 oder neuer. Der Aufruf unten verwendet ausschließlich die synthetischen Testzeiten und Dateien. `cmp` kontrolliert die bytegenaue Wiederholung des Zweitbefunds.

```sh
set -e
p=examples/e7/packages/boreal
n=examples/e7/plans/boreal
d=examples/e7/review/boreal
out=$(mktemp -d)
npm run --silent export:evidence-package -- "$p/agreement.json" \
  "$p/previous.plan.json" "$p/previous.sources.json" \
  "$n/plan.json" "$n/sources.json" "$p/decisions.json" > "$out/package.json"
python3 -I -O scripts/read-independent.py LAB-D 2026-12-30T16:00:00Z \
  "$out/package.json" "$p/revocation.json" "$d/previous.revocation.json" > "$out/reading.json"
cmp "$out/reading.json" "$d/reading.json"
npm run --silent check:independent-review -- \
  "$d/reference.sha256" "$d/reference.json" "$p/agreement.json" "$out/package.json" \
  "$p/revocation.json" "$d/previous.revocation.json" \
  "$d/reading.sha256" "$out/reading.json" > "$out/report.json"
cat "$out/report.json"
```

| Position | Eingabe im Beispiel | Bedeutung |
| --- | --- | --- |
| 1 und 2 | [reference.sha256](../examples/e7/review/boreal/reference.sha256) und [reference.json](../examples/e7/review/boreal/reference.json) | Vorab gesicherter Prüfwert und Sollbefund |
| 3 und 4 | [agreement.json](../examples/e7/packages/boreal/agreement.json) und erzeugtes Paket | Abgemachter Umfang und originale Übergabe. Das Paket auch über [Paket speichern](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&package=1&lang=de) beziehen. |
| 5 und 6 | [revocation.json](../examples/e7/packages/boreal/revocation.json) und [previous.revocation.json](../examples/e7/review/boreal/previous.revocation.json) | Zwei verschiedene Berichte, jeweils eigene Mitteilung. Die Referenz und der Zweitbefund binden beide Dateiprüfsummen in derselben Reihenfolge. |
| 7 und 8 | [reading.sha256](../examples/e7/review/boreal/reading.sha256) und [reading.json](../examples/e7/review/boreal/reading.json) | Getrennt erhaltener Prüfwert und Rückgabe der Gegenstelle |

## Ergebnisse und Grenzen von E7.2c/1

| Exitcode des Vergleichs | Befund |
| --- | --- |
| 0 | Alle drei Sätze stimmen vollständig überein. `findings` enthält die geprüften Zellen, die Entscheidungen und beide Auswirkungsmengen. `fieldAcceptance` bleibt `open`. |
| 1 | Unzulässiger Aufruf, nicht lesbare oder zu große Datei, ungültiges UTF-8 oder unvollständiges Datenformat. |
| 2 | Widerspruch oder nicht belegte Voraussetzung. `issue.code` und `issue.field` grenzen den Stopp ein. Bei `MISMATCH` enthält `differences` die betroffenen Schlüssel und Felder mit `expected`, `primary` und `independent`. Fehlende Datensätze erscheinen als `presence`. |

- Browser und Node teilen den [Vergleich](../contracts/e7/independent-review.ts). Sie zählen als ein Verfahren. Der separate Python-Leser nutzt die Standardbibliothek und prüft das vereinbarte Teilprofil. Bei unlesbaren Originalen oder einem Widerspruch innerhalb der Quellen bricht er mit einer Fehlerkennung ohne Zweitbefund ab. In diesem Fall gibt es keinen Dreiwegevergleich.
- Das Profil umfasst zwei bis acht Planstände, je eine direkte, zeilenweise gespeicherte MAP mit X und Y als feste `STD_AXIS`, `MSB_FIRST`, X als `UWORD`, Y als `SBYTE`, Werte als `UWORD`, ganzzahlige lineare Achsenumrechnung und unskalierte Kennfeldwerte. Der Leser akzeptiert die im Beispiel deklarierte A2L-Grammatik, Intel HEX mit linearer Adresserweiterung und sichtbare CDFX-Werte. Er ignoriert die private `sec-data`-Anweisung. Zusätzliche Bytes, Lücken oder Überschneidungen sind im Parameterabbild unzulässig. Höchstens 512 Zellen je Plan, höchstens 256 KiB pro Eingabedatei. Keine allgemeine A2L- oder CDFX-Validierung.
- Rollenkennungen werden ohne Beachtung der Großschreibung auf Überschneidungen geprüft. Die Leserversion wird anhand der SHA-256-Summe der Skriptdatei verglichen. Identitätsnachweis, vertrauenswürdige Zeitstempel und der tatsächliche Lauf sind außerhalb der Anwendung zu sichern. Die Prüfung erteilt keine Fahrzeugfreigabe.
- Originale, Kennungen, Adressen und Werte sind vertraulich zu behandeln. Die Prüfung liest nur die ausgewählten Dateien. Eigene Daten und Berichte bleiben im vereinbarten Betreiberumfeld. Keine Kundendaten in dieses öffentliche Repository übernehmen.

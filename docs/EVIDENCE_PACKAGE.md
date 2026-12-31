# E7.2b · Portables Nachweispaket und Widerruf

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&package=1&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&package=1&lang=en) · [Prüfsätze](../examples/e7/packages/boreal) · [Prüfprotokoll](VALIDATION.md)

Ein zweites Team kann die damaligen Entscheidungen mit dem Paket und der separat verwahrten Vereinbarung wiederholen. Ein späterer Widerruf ist eine zusätzliche Eingabe. Er verändert weder die Originale noch die historischen Freigaben.

## In der Werkstatt ausprobieren

1. **Pilot & Nachweise → Nachweispaket & Widerruf** öffnen. Unter **Ursprüngliche Freigaben** stehen die drei historischen Entscheidungen. Die Zeile eines Fahrzeugs zeigt Prüfung, Freigabe, Zeitpunkt und Revision.
2. **Widerruf anwenden** wählen. `RV-17` betrifft `BENCH-02`. Die Anwendung ermittelt die Folgen aus den geprüften Verweisen. Die Mitteilung enthält keine Fahrzeugliste.
3. **Historie wiederholen** wählen. Die Prüfsumme der Historie unter **Inhaltsverzeichnis** bleibt identisch. **Zusatzdatei** und **Pflichtquelle fehlt** stoppen ohne Anzeige einer freigegebenen Teilmenge.
4. **Paket speichern** und unter **Beispieldateien** die Vereinbarung, die Mitteilung und deren Prüfsumme herunterladen. Eine getrennte Browsersitzung öffnen. Unter **Paket öffnen** die Vereinbarung und das Paket auswählen. Anschließend beide optionalen Eingaben ergänzen. Die heruntergeladenen Dateien stammen im Beispiel aus einer gemeinsamen Quelle. Für einen unabhängigen Nachweis muss das empfangende Team die Referenzen getrennt erhalten.

| Nachweis im synthetischen Boreal-Paket | Erneut prüfen | Vom Widerruf ausgenommen |
| --- | --- | --- |
| Fahrzeuge | V-17A, V-17B | V-16 |
| Auftrag | WO-17 | WO-16 |
| Prüfung | QA-17 | QA-16 |
| Historische Freigaben | REL-17A, REL-17B | REL-16 |
| Prüfbericht | BENCH-02 | BENCH-01 |
| Änderung an `Torque[4]` | 280 → 300 Nm | 260 → 280 Nm |

Die erste Freigabe stammt vom 28.12.2026, die zweite Gruppe vom 30.12.2026. Das Paket wurde um 12 Uhr UTC geschlossen. Um 14 Uhr UTC wurde eine Abweichung am Prüfstand gemeldet. Die Anzeige „Vom Widerruf ausgenommen“ gilt ausschließlich für diese Mitteilung. Sie bestätigt keine aktuelle Einsatzfreigabe.

## Eigene Übergabe

**Vor der Erstellung.** Empfangendes Team, Mandant, Projekt, Paketkennung, Version, Prüfzweck und Schlusszeitpunkt vereinbaren. Die prüfende Stelle bestätigt die Versionen und die exakten SHA-256-Werte der [Prüfpläne und Quellensätze](EVIDENCE_PLAN.md) sowie der Entscheidungsdatei. Sie verwahrt die [Vereinbarung](../contracts/e7/evidence-agreement.schema.json) getrennt vom Paket. Niemals den Sollbestand ungeprüft aus einem eingegangenen Archiv übernehmen.

**Versand.** Unter **Paket erstellen** die Vereinbarung laden. Die zugehörigen Pläne, Quellen und die [Entscheidungsdatei](../contracts/e7/evidence-decisions.schema.json) gemeinsam auswählen. Der Browser ordnet sie anhand der vereinbarten Inhaltsprüfsummen zu. Der Export erfordert alle Prüfungen. Bei der CLI die Reihenfolge der Vereinbarung einhalten. Das [Paket](../contracts/e7/evidence-package.schema.json) ist eine lesbare UTF-8-JSON-Datei. Der Export liest keine Projektdatenbank.

**Empfang.** Die archivierte Vereinbarung und das Paket genügen für die historische Wiederholung. Eine [Widerrufsmitteilung](../contracts/e7/evidence-revocation.schema.json) erfordert zusätzlich ihren unabhängig erhaltenen SHA-256-Wert. Eine unvollständige Eingabe unterbricht die Auswertung. Eine später ausgestellte Mitteilung gehört getrennt übermittelt. Ein erneut heruntergeladenes historisches Paket enthält sie weiterhin nicht.

**Vertraulichkeit.** Die Vereinbarung erlaubt ausschließlich die konkreten Dateibytes. Datei- und Datenbankpfade werden nicht übernommen. Vollständige Projektdateien, Journalexporte, freie Anhänge und zusätzliche Felder sind ausgeschlossen. Vor der Bestätigung auch Kommentare, A2L-Inhalte, Kennungen und Freitexte auf Vertraulichkeit prüfen. Das Paket enthält Originale im Klartext. Der Ergebnisbericht enthält zuordenbare Kennungen und Prüfsummen. Beides bleibt im vereinbarten Empfängerkreis. Die Anwendung prüft keine Berechtigung am Empfangsort und führt keine automatische Schwärzung durch.

## Wiederholung mit der Kommandozeile

Im Repository mit installierten Abhängigkeiten ausführen. `out` verweist auf ein neues temporäres Verzeichnis. Die Programme lesen nur die expliziten Eingaben.

```sh
p=examples/e7/packages/boreal
n=examples/e7/plans/boreal
out=$(mktemp -d)
npm run --silent export:evidence-package -- "$p/agreement.json" \
  "$p/previous.plan.json" "$p/previous.sources.json" \
  "$n/plan.json" "$n/sources.json" "$p/decisions.json" > "$out/package.json" || exit 1
npm run --silent check:evidence-package -- "$p/agreement.json" \
  "$out/package.json" > "$out/history.json" || exit 1
status=0
npm run --silent check:evidence-package -- "$p/agreement.json" \
  "$out/package.json" "$p/revocation.sha256" "$p/revocation.json" > "$out/impact.json" || status=$?
test "$status" = 2 || exit 1
python3 scripts/check-evidence-package.py "$out/package.json" "$out/history.json" "$out/impact.json"
```

| Ergebnis | Bedeutung |
| --- | --- |
| `0` | Export erstellt oder historische Entscheidungen vollständig reproduziert. Die spätere Gültigkeit ist offen. |
| `1` | Aufruf, Dateizugriff, Größenlimit oder Eingabeformat ungültig. |
| `2` und `REVOKED` | Die Prüfung hat einen passenden Widerruf bestätigt. `ok` ist `false`. `history` bleibt erhalten. `impact.affected` und `impact.excluded` nennen die beiden Mengen. |
| `2` mit anderem Code | Abweichung in Vereinbarung, Umfang, Bestand, Prüfsummen, Nachweiskette, Entscheidung oder Mitteilung. Der Prüfer gibt weder Historie noch Betroffenenliste aus. |

Das [zweite Verfahren in Python](../scripts/check-evidence-package.py) ist auf den öffentlichen Beispielsatz begrenzt. Es vergleicht den Paketinhalt, prüft beide Änderungen in den HEX-Bytes und verfolgt die Freigaben rückwärts bis zum Auftrag. Die weiterführende [Gegenprüfung E7.2c](INDEPENDENT_REVIEW.md) liest A2L, beide HEX-Stände, sichtbare CDFX-Werte und die Rücklesung ohne Sollzugriff. Sie vergleicht beide Widerrufsrichtungen. Die fachliche Abnahme beim Betreiber bleibt offen.

## Profil E7.2b/1

- Pro Projekt und Paket sind ein bis acht Planstände mit je einem Quellensatz und zusammen einer Entscheidungsdatei zulässig. Jede Eingabe und das fertige Paket sind auf 256 KiB begrenzt. Pro Plan gelten die Grenzen von E7.2a.
- Die internen Namen folgen der Reihenfolge `01.plan.json`, `01.sources.json` bis maximal `08.sources.json`, danach `decisions.json`. Das Inhaltsverzeichnis führt Namen, Version, UTF-8-Bytezahl und SHA-256. Der Prüfer vergleicht alle Originale mit den getrennt vereinbarten Werten und wiederholt E7.2a vollständig.
- Je Plan ist eine bestandene Prüfung erforderlich. Je Fahrzeug ist genau eine positive historische Entscheidung mit eigener Kennung erforderlich. Prüfung und Freigabe müssen am Stichtag in der richtigen Reihenfolge liegen. Die prüfende und die freigebende Stelle führen unterschiedliche Kennungen.
- Eine Mitteilung betrifft genau eine Berichtsversion und Revision im selben Projekt. Zulässige Gründe sind `bench-drift`, `wrong-setup`, `invalid-data` und `withdrawn`. Das Profil prüft eine Mitteilung je Lauf. Es gibt keine automatische Abfrage späterer Ereignisse.
- Jede Prüfung bleibt bei `fieldAcceptance: open`. Eine SHA-256-Datei belegt für sich weder Absenderidentität noch Vollständigkeit des vereinbarten Umfangs. Der Betreiber muss Identitäten, Freigabeprozess und Aktualität getrennt belegen.

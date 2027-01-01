# E7.1c · Rücklesungen je Werkzeugversion bündeln

[Prüfansicht DE](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&corpus=1&lang=de) · [English quick start](#english-quick-start) · [Prüfplan](../examples/e7/readback-corpus/files/corpus.json) · [JSON-Schema](../contracts/e7/readback-corpus.schema.json)

**Was passiert, wenn ein einziger Betriebspunkt nicht stimmt?** Öffne **Integration & API → Rücklesungen bündeln** oder suche nach `RC-31`. Wähle **Achse verschoben**. Die ersten beiden Läufe bestehen. Das Vollabbild liefert weiterhin 300 Nm bei 30 °C, aber die Rücklesung nennt 2.000 statt 1.500 rpm. Damit stimmen 30 von 31 Zellen überein. Lauf 03 und der gesamte Korpus fallen durch.

## Referenzfall nachstellen

Der synthetische Versuch verwendet `LAB 2.0.0` mit der Konfiguration `Unified-1`. Für diesen Versuch wurden die Einzelpläne und die Beobachtungen neu zusammengestellt. Die früheren Einzelbeispiele behalten ihre eigenen Werkzeugstände.

| Position | Profil und Quelle | Einzelprüfung | Treffer |
| --- | --- | --- | --- |
| 01 | [E7.1a](TOOL_READBACK.md) · RB-17 | Eingebettetes Kennfeld in Intel HEX, Achsen und CDFX | 11 / 11 |
| 02 | [E7.1a](TOOL_READBACK.md) · RB-18 | Indirekte Kennlinie in S-Record, zwei Zeiger und CDFX | 6 / 6 |
| 03 | [E7.1b](IMAGE_READBACK.md) · IR-42 | Vollständiges BIN, Segmentkarte und Betriebspunkte | 14 / 14 |

| Gegenprobe | Erwarteter Befund | Passende Zellen |
| --- | --- | --- |
| Achse verschoben | `READBACK · DIFFERENCE · axes` in Lauf 03 | 30 / 31 |
| Pflichtlauf fehlt | `MISSING` in Lauf 02, Nenner unverändert | 25 / 31 |
| Umbenannte Kopie | `SOURCE` in Lauf 02, A2L aus Lauf 01 | 25 / 31 |
| Andere Version | `TOOL` in Lauf 02, unabhängig von gültigen Einzelbelegen | 25 / 31 |
| Falsche Zähler | `COUNT` in 01 und 02 trotz 12 + 5 + 14 = 31 | 14 / 31 |

Bei fehlenden oder ungültigen Unterlagen werden für den betroffenen Lauf keine Treffer angerechnet. Das bedeutet nicht, dass die einzelnen Messwerte falsch sind. Der Befund trennt die Zahl der **bestandenen Läufe** von der Zahl der **übereinstimmenden Zellen**.

## Einen eigenen Versuch vorbereiten

1. **Vor der Rücklesung** je Werkzeug, exakter Version und Konfiguration drei bis 32 freigegebene A2L-Quellen bestimmen. Für jede Quelle einen [Parameterplan](TOOL_READBACK.md) oder einen [Vollabbildplan](IMAGE_READBACK.md) mit 1 bis 512 Zellen festlegen. Jede Quelle erhält einen eigenen Pflichtlauf.
2. In `corpus.json` das Format `solve-et-calibra/readback-corpus/1`, `tool`, `frozenAt`, `total` und die geordnete Liste `runs` festhalten. Je Position sind `run`, `profile`, `planSha256`, `a2lSha256` und `cells` erforderlich. Die Prüfsummen beziehen sich auf die exakten Dateibytes einschließlich Zeilenenden. Zeitstempel in UTC mit Sekundengenauigkeit verwenden. Die Einzelpläne müssen spätestens zum Zeitpunkt der Festlegung des Korpus vorliegen. Jede Rücklesung muss später stattfinden.
3. Die SHA-256-Prüfsumme der fertigen `corpus.json` **getrennt und vor dem Versuch** verwahren. Die Referenzdatei enthält 64 kleine Hexzeichen, optional mit LF oder CRLF. Wer nachträglich eine neue Referenz aus den gelieferten Dateien bildet, verliert den unabhängigen Bezug. Änderungen am Umfang erfordern einen neuen Plan.
4. Eine andere Person liest die Originale in der vereinbarten Werkzeugkonfiguration zurück und dokumentiert die Beobachtungen. Dateien pro Position zweistellig nummerieren. Die Reihenfolge bei der Auswahl ist beliebig.
5. Unter **Eigene Dateien prüfen** zuerst die separat gesicherte Prüfsumme, dann `corpus.json` mit allen sechs Dateien je Lauf auswählen. Bei drei Läufen sind das 19 Dateien in der zweiten Auswahl. Für einen erneuten Versuch die Originale und den früheren Befund aufbewahren.

| Dateigruppe | Namen am Beispiel von Position 01 |
| --- | --- |
| Für beide Profile | `01.plan.json`, `01.a2l`, `01.receipt.json`, `01.capture.json` |
| Zusätzlich für E7.1a/1 | `01.hex` oder `01.s19` und `01.cdfx` |
| Zusätzlich für E7.1b/1 | Ein Abbild mit Endung `.bin`, `.hex`, `.s19`, `.s28`, `.s37`, `.mot` oder `.srec` sowie `01.map.json` |

Dateinamen werden ohne Unterscheidung der Groß- und Kleinschreibung zugeordnet. Zusätzliche Dateien, doppelte Rollen und Lücken stoppen den positiven Befund. Das Verzeichnis für die CLI enthält ausschließlich die Eingabedateien, keine Unterordner, Referenzdateien oder früheren Ergebnisberichte. Für JSON und die Eingaben von E7.1a gelten jeweils 256 KiB. Für E7.1b bleiben die [Größengrenzen des Einzelprofils](IMAGE_READBACK.md) erhalten.

## Prüfung und Weitergabe

```sh
npm run --silent check:readback-corpus -- examples/e7/readback-corpus/corpus.sha256 examples/e7/readback-corpus/files
python3 scripts/check-readback-corpus.py
```

Der [CLI-Prüfer](../scripts/check-readback-corpus.mjs) schreibt eine JSON-Zeile. Exit 0 bedeutet vollständige Übereinstimmung. Exit 1 kennzeichnet einen Aufruf-, Datei- oder Eingabefehler, Exit 2 einen negativen Vergleich einschließlich abweichender Prüfsumme oder fehlender Pflichtdatei. Für die Gegenprobe eine **Kopie** von [files](../examples/e7/readback-corpus/files) anlegen und darin die beiden Dateien aus [shift](../examples/e7/readback-corpus/shift) ersetzen. Die separat verwahrte [Prüfsumme](../examples/e7/readback-corpus/corpus.sha256) bleibt gleich.

Browser und CLI verwenden [denselben Prüfkern](../contracts/e7/readback-corpus.ts). Der [Python-Leser](../scripts/check-readback-corpus.py) prüft ausschließlich die öffentlichen Beispieldaten mit einem zweiten Verfahren. Er liest unter anderem die S1-Sätze der Kennlinie, folgt beiden Zeigern und vergleicht die Werte mit dem XML. Die lokale Prüfung arbeitet auch nach einem Offline-Neustart der geladenen Anwendung. Bei geänderter Dateiauswahl entfällt der alte Befund.

Der Bericht `E7.1c/1` enthält Positionen, Profile, Treffer, Sollzahlen und kontrollierte Fehlercodes. `issue` benennt den ersten Fehler, `runs` zeigt nach gültiger Zuordnung alle Einzelergebnisse. Bei einem Fehler vor der Zuordnung fehlen die Einzelbefunde. Unbestätigte Summen dürfen nicht als Abdeckung interpretiert werden. Dateinamen, Kennungen der Beteiligten, Originalwerte, Prüfsummen und Werkzeugdaten bleiben aus dem Bericht heraus. Zuordnung zum extern verwahrten Prüfplan und Herkunftsnachweise bleiben beim Betreiber.

**Grenze der Aussage.** Identische A2L-Bytes zählen auch unter einem anderen Namen nur einmal. Inhaltlich gleichwertige Dateien mit anderen Bytes, die Unabhängigkeit der Personen, reale Ausführungszeit und tatsächliche Werkzeugnutzung lassen sich so nicht belegen. Der Betriebsnachweis erfordert freigegebene Quellen und eine dokumentierte unabhängige Rücklesung je benannter INCA- oder CANape-Version. `fieldAcceptance` bleibt immer `open`. Es gibt keinen Schreibzugriff auf Projekte oder Steuergeräte.

## English quick start

Open [Check readback corpus](https://upgrade92.github.io/SolveEtCalibra/?contract=e7&corpus=1&lang=en) under **Integration & API**. The synthetic **Three sources** case passes all three runs and all 31 cells. Choose **Shifted axis**. The same 300 Nm at 2,000 instead of 1,500 rpm fails the full image comparison and the whole corpus, even though 30 cells still match.

Before the trial, freeze one ordered manifest per tool, exact version and configuration. Use three to 32 distinct A2L sources, one mandatory run per source. Hash the original A2L and individual plan bytes. Store the SHA-256 digest of the final manifest separately before any observations. Under **Check local files**, select this digest, then the manifest and six numbered originals per run together. See the [example folder](../examples/e7/readback-corpus/files). The CLI accepts the separate digest path and that flat folder. Exits are 0 for agreement, 1 for input errors and 2 for a failed comparison.

The JSON report omits identities, digests and raw readings. Keep provenance and the original plan separately. Different bytes alone cannot prove independent sources. Actual INCA or CANape readback and field acceptance remain open.

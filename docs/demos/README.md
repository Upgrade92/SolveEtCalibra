# Aufnahmen für das Lernzentrum und die vier Kurzvideos

## Lernzentrum · Englische Oberfläche

[Schrittanleitung und Offline-Nutzung](../LEARNING_CENTRE.md) · [Deutsch](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=de) · [English](https://upgrade92.github.io/SolveEtCalibra/?learn=01&lang=en)

| Aufnahme | Dauer | Kapitel |
| --- | ---: | ---: |
| [Getting Started](learn-01-getting-started.webm) | 1:30 | 9 |
| [Calibration & Variants](learn-02-calibration-variants.webm) | 2:00 | 12 |
| [Vehicle Integration](learn-03-vehicle-integration.webm) | 1:30 | 9 |
| [Review & Release](learn-04-review-release.webm) | 2:00 | 12 |
| [End-to-End Traceability](learn-05-traceability.webm) | 2:30 | 15 |
| [Pilot & Evidence](learn-06-pilot-evidence.webm) | 2:00 | 12 |

Die WebM-Dateien enthalten das englische Bild mit Lesetext. Die [Zeitachse](../../src/learning/episodes.ts) liefert zusätzlich zwei WebVTT-Spuren für den Player und den separaten Download. Die [Szenen](../../scripts/learning-scenes.mjs) prüfen die fachlichen Ergebnisse mit Playwright. Pro Kapitel bleiben zehn Sekunden für Aktion und Ergebnis.

## Vier Kurzvideos · Deutsche Oberfläche

[Interaktive Anleitung](https://upgrade92.github.io/SolveEtCalibra/?film=01) · [Ablauf und Direktlinks](../../README.md#vier-kurzvideos-mit-interaktiver-schrittfolge) · [Prüfbericht](../VALIDATION.md)

| Film | Dauer | Geprüftes Ergebnis |
| --- | --- | --- |
| [Winterversuch](demo-01-winterversuch.webm) | 51 s | Fehlende Thermik sperrt den Nachweis. ECM_01 und TCM_01 ändern sich. Die von Node berechnete SHA-256-Prüfsumme des Downloads stimmt mit der Anzeige überein. Das Original besteht die Eingangsprüfung. |
| [Delta und Merge](demo-02-delta-merge.webm) | 55 s | Die gemeinsame Ausgangsdrehzahl beträgt 780 rpm. Der Pilot wählt bei 820 gegen 900 rpm begründet den Winterwert. Basis enthält danach 900 rpm. |
| [Prüfung und SUMS-Audit](demo-03-sums-freigabe.webm) | 56 s | Der Engineer kann weder bestätigen noch freigeben. Getrennte Einträge belegen die simulierten Entscheidungen von Prüfstelle und Pilot. |
| [Projektkopie und Wiederherstellung](demo-04-multi-projekt-recovery.webm) | 55 s | Zwei Tabs zeigen 819 und 824 rpm. Nach simuliertem Schaden erhält die Sicherung einen neuen Speicherort. Der erneute Export ist bytegleich, die defekte Stammdatei unverändert. |

Alle zehn Aufnahmen zeigen die aktualisierte Werkstatt vom 29.12.2026. **Calibration & Variants** führt über die Gruppe **Variants** in den Vergleich. In **Review & Release** sind die beiden Entscheidungen der Prüfstelle sichtbar. Die Aufnahme folgt der Bestätigung. Der [Ablehnungsfall](../WORKSPACE.md#ein-review-ablehnen) kann separat im eigenen Orion-GT-Beispiel ausprobiert werden.

## Aufnahme

Node.js 24 und npm wie für die Anwendung. Zusätzlich werden Chromium über Playwright, FFmpeg mit libass und libvpx-vp9, ffprobe und die Schrift DejaVu Sans benötigt. Beispiel für Debian oder Ubuntu aus dem Stammverzeichnis des Repositorys mit vorhandenen Systemabhängigkeiten oder mit Installationsrechten.

```sh
sudo apt-get install ffmpeg fonts-dejavu-core
npm ci --ignore-scripts
npx playwright install --with-deps chromium
npm run record:learning
npm run check:learning
npm run record:demos
npm run build
npm run e2e
```

Für eine einzelne geänderte Folge genügt etwa `npm run record:learning -- --episode=01`. Die übrigen fünf Aufnahmen müssen weiterhin zu ihren Beispielen passen. Nach jeder Aufnahme `npm run build` ausführen. `npm run check:learning` wiederholt alle sechs Abläufe ohne neue Videos zu schreiben. Für die vier deutschen Filme leistet `node scripts/record-demos.mjs --check` dieselbe Ablaufprüfung.

Alternativ kann `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` auf ein vorhandenes kompatibles Chromium zeigen. Für den vierten Film muss OPFS verfügbar sein. Der normale Build und das Abspielen der eingecheckten Filme benötigen kein FFmpeg.

Der [Recorder](../../scripts/record-demos.mjs) baut zunächst eine temporäre Produktionsfassung und startet einen lokalen Server an der Loopback-Adresse. Jeder Film verwendet einen frischen Browserkontext ohne Service Worker. Die [Playwright-Abläufe](../../scripts/demo-scenes.mjs) bedienen die Anwendung mit synthetischen Beispielen und prüfen die Ergebnisse. Ausschließlich im temporären Aufnahmeprofil des vierten Films wird eine Testdatei absichtlich beschädigt. Keine Kundenprofile, externen Dienste oder Zugangsdaten einrichten.

Die Aufnahme erfasst die echten Browserbilder vor und nach den Aktionen. Der [Videoschnitt](../../scripts/demo-video.mjs) setzt diese auf die feste Zeitachse der [Kapitel](../../src/demos.json), animiert den Zeiger zwischen gemessenen Bedienpositionen und markiert das Klickziel. Ein eigener Bildstreifen enthält Schritt und Lesetext. Dadurch bleiben die Pausen unabhängig von den Antwortzeiten des Rechners. Kein Ton. Die Inhalte sind reproduzierbar, während z. B. Zeitstempel, Projekt-IDs, Hashes, Schriftrasterung oder Encoder-Versionen die Dateibytes ändern können.

## Veröffentlichung

Der Recorder schreibt erst nach allen gewählten Szenarien und Medienprüfungen in `docs/demos/`. Bei den vier Kurzvideos aktualisiert er zusätzlich ein vorhandenes `dist/demos/`. Die sechs Folgen erhalten im [Aufnahmeverzeichnis](../../src/learning/recordings.json) jeweils Dateigröße, SHA-256 und den [Prüfwert von Zeitachse, Szenen, Schnitt und ausgewählten Quellen](../../scripts/learning-proof.ts). Der Build prüft diese Angaben vor der Übernahme in `dist/demos/`. Bei einem Konflikt zuerst den abweichenden Schritt und das Beispiel abgleichen, dann neu aufnehmen. Eine manuelle Änderung des Prüfwerts ersetzt keine Aufnahme. Änderungen an Szenen, Zeitachse und Videos zusammen prüfen und versionieren. Vor Freigabe jede Einblendung, jeden Zielsprung und jede Schlussanzeige sichten. GitHub Actions prüft die eingecheckten Filme im Browser und veröffentlicht sie mit dem statischen Build. Die Videos werden aus dem Offline-Installationscache ausgenommen.

Die Kapitel sind auch lesbar, wenn der Browser WebM/VP9 nicht unterstützt. Der Rollenwechsel demonstriert einen Ablauf mit Bezug zu UN ECE R156. Er liefert keine unabhängige Bestätigung der Identität oder der Konformität eines SUMS.

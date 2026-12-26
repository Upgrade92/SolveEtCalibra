# Die vier Kurzvideos neu aufnehmen

[Interaktive Anleitung](https://upgrade92.github.io/SolveEtCalibra/?film=01) · [Ablauf und Direktlinks](../../README.md#vier-kurzvideos-mit-interaktiver-schrittfolge) · [Prüfbericht](../VALIDATION.md)

| Film | Dauer | Geprüftes Ergebnis |
| --- | --- | --- |
| [Winterversuch](demo-01-winterversuch.webm) | 51 s | Fehlende Thermik sperrt den Nachweis. ECM_01 und TCM_01 ändern sich. Die von Node berechnete SHA-256-Prüfsumme des Downloads stimmt mit der Anzeige überein. Das Original besteht die Eingangsprüfung. |
| [Delta und Merge](demo-02-delta-merge.webm) | 55 s | Die gemeinsame Ausgangsdrehzahl beträgt 780 rpm. Der Pilot wählt bei 820 gegen 900 rpm begründet den Winterwert. Basis enthält danach 900 rpm. |
| [Prüfung und SUMS-Audit](demo-03-sums-freigabe.webm) | 56 s | Der Engineer kann weder bestätigen noch freigeben. Getrennte Einträge belegen die simulierten Entscheidungen von Prüfstelle und Pilot. |
| [Projektkopie und Wiederherstellung](demo-04-multi-projekt-recovery.webm) | 55 s | Zwei Tabs zeigen 819 und 824 rpm. Nach simuliertem Schaden erhält die Sicherung einen neuen Speicherort. Der erneute Export ist bytegleich, die defekte Stammdatei unverändert. |

## Aufnahme

Node.js 24 und npm wie für die Anwendung. Zusätzlich werden Chromium über Playwright, FFmpeg mit libass und libvpx-vp9, ffprobe und die Schrift DejaVu Sans benötigt. Beispiel für Debian oder Ubuntu aus dem Stammverzeichnis des Repositorys mit vorhandenen Systemabhängigkeiten oder mit Installationsrechten.

```sh
sudo apt-get install ffmpeg fonts-dejavu-core
npm ci --ignore-scripts
npx playwright install --with-deps chromium
npm run record:demos
npm run build
npm run e2e
```

Alternativ kann `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` auf ein vorhandenes kompatibles Chromium zeigen. Für den vierten Film muss OPFS verfügbar sein. Der normale Build und das Abspielen der eingecheckten Filme benötigen kein FFmpeg.

Der [Recorder](../../scripts/record-demos.mjs) baut zunächst eine temporäre Produktionsfassung und startet einen lokalen Server an der Loopback-Adresse. Jeder Film verwendet einen frischen Browserkontext ohne Service Worker. Die [Playwright-Abläufe](../../scripts/demo-scenes.mjs) bedienen die Anwendung mit synthetischen Beispielen und prüfen die Ergebnisse. Ausschließlich im temporären Aufnahmeprofil des vierten Films wird eine Testdatei absichtlich beschädigt. Keine Kundenprofile, externen Dienste oder Zugangsdaten einrichten.

Die Aufnahme erfasst die echten Browserbilder vor und nach den Aktionen. Der [Videoschnitt](../../scripts/demo-video.mjs) setzt diese auf die feste Zeitachse der [Kapitel](../../src/demos.json), animiert den Zeiger zwischen gemessenen Bedienpositionen und markiert das Klickziel. Ein eigener Bildstreifen enthält Schritt und Lesetext. Dadurch bleiben die Pausen unabhängig von den Antwortzeiten des Rechners. Kein Ton. Die Inhalte sind reproduzierbar, während z. B. Zeitstempel, Projekt-IDs, Hashes, Schriftrasterung oder Encoder-Versionen die Dateibytes ändern können.

## Veröffentlichung

Erst nach vier erfolgreichen Szenarien und Medienprüfungen schreibt der Recorder die Dateien in `docs/demos/` und bei vorhandenem Build zusätzlich in `dist/demos/`. Änderungen an Szenen, Zeitachse und Videos zusammen prüfen und versionieren. Vor Freigabe jede Einblendung, jeden Zielsprung und jede Schlussanzeige sichten. GitHub Actions prüft die eingecheckten Filme im Browser und veröffentlicht sie mit dem statischen Build. Die Videos werden aus dem Offline-Installationscache ausgenommen.

Die Kapitel sind auch lesbar, wenn der Browser WebM/VP9 nicht unterstützt. Der Rollenwechsel demonstriert einen Ablauf mit Bezug zu UN ECE R156. Er liefert keine unabhängige Bestätigung der Identität oder der Konformität eines SUMS.

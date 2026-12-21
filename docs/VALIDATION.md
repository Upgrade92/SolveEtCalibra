# Prüfbericht · Entwicklungsversion 0.1.0

Datum 21.12.2026 · Lokale Prüfung im Linux-Arbeitsbereich mit Node 24.24.0, npm 11.21.3 und Chromium 158.0.8127.0. Die Prüfungen verwenden ausschließlich synthetische Eingaben. Die lokalen Ergebnisse gelten für den hier dokumentierten Quellstand. Die einzelnen Remote-Läufe sind in [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) unabhängig nachvollziehbar.

## Durchführung

| Schritt | Beobachtung |
| --- | --- |
| Neuinstallation aus Lockdatei | 71 installierte Pakete, lokale Offline-Installation mit deaktivierten Lifecycle-Skripten |
| Vitest | 39 von 39 Tests in vier Dateien bestanden |
| fast-check | acht enthaltene Eigenschaften, je 60 Fälle mit Seed 1562026, insgesamt 480 generierte Beispiele |
| Typprüfung und Produktionsbuild | TypeScript strict und noUncheckedIndexedAccess, Vite, Tailwind und Service Worker erfolgreich |
| SQLite | sql.js 1.17.0 mit SQLite 3.54.1. DDL der Architektur und src/schema.sql identisch |
| CycloneDX | Version 1.5, 135 Komponenten einschließlich Entwicklungsabhängigkeiten und SQLite. Format- und Inhaltsprüfung, keine externe Zertifizierung |
| npm audit | 0 gemeldete Schwachstellen im geprüften Paketbaum zum Prüfzeitpunkt |
| Playwright | 11 von 11 Fällen unter /SolveEtCalibra/ bestanden |
| Sichtprüfung | Desktop mit 1440 × 1000 und Mobilbreite 390 Pixel. Keine horizontale Seitenüberbreite im mobilen Test |

Die übrigen Tests neben den 8 Eigenschaften zählen zu den 39 Vitest-Fällen. Die installierte Paketanzahl und die SBOM unterscheiden sich durch die plattformübergreifende Lockdatei und die hinzugenommene SQLite-Laufzeit. Der SHA-256-Wert des getesteten WASM-Moduls ist `6918fd54c1192011b85af0365a819411285bb5579b9ae6a7308778a1750a2765`.

## Invarianten und Belege

| Vertrag | Ausführung und Regression |
| --- | --- |
| INV-01 | U01 und P01, Manipulation, eingefrorene Objekte, Datenbank-Trigger, deterministische JSON- und SQLite-Rekonstruktion, Offline-Neustart, Bestätigung vor Austausch und Zeitkonflikt zweier Tabs |
| INV-02 | U02 und P02, Prüfsummen beider Formate, Startadressen, verbotene Schlüssel, Ausrichtung, inkompatible Adressen, S2/S3/S6, Big Endian, sichere Zahlendarstellung und gültiger HEX-Import im Browser |
| INV-03 | U03 und P03, gemischte Schreibmenge, Gruppenrechte, Komponentenanwendung und schreibgeschützte Authority |
| INV-04 | U04 und P04, disjunkte Partitionen, Konfliktentscheidung für beide Seiten, interaktive Auflösung und 1.024 Werte in der Worker-Vorschau |
| INV-05 | U05 und P05, Adresswechsel, Entfernung und Wiederkehr, geänderte Umrechnungstabelle und interaktive Migration |
| INV-06 | U06 und P06, Quartile, konstante Stichprobe, Grenzwertverletzung, Metadaten ohne Doppelzählung, Release-Sperre und fehlender Wert im Browser |
| INV-07 | U07 und P07, Wegnahme des Flags, erneute Prüfung von Nachfolgern, Freigabe und Fahrzeug über zwei xCUs |
| INV-08 | U08 und P08, fester Basishash, sparsame Änderungen, verschachtelte Auflösung und Anlage im Browser |

Zusätzliche Browserprüfung mit ausgeblendeter OPFS-Schnittstelle und echtem IndexedDB-Speicher. Der Netzwerktest erfasste beim untersuchten Arbeitsablauf keine Anfragen der Seite an fremde Hosts. Nach Trennung des Netzwerks startete der Build mit lokal geändertem Wert erneut. Der Service Worker beschränkt die Cache-Suche auf den eigenen Pfad und behandelt bei fest gebündelten Dateien abweichende Vary-Header des Vorschauhosts einheitlich.

## Grenzen und Wiederaufnahme

Der erste [GitHub-Prüfjob](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/50860148857/job/156979543231) bestand. Der anschließende [Deploy-Job](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/50860148857/job/156980312101) erhielt HTTP 404 beim Anlegen des Pages-Deployments. Für die Veröffentlichung muss GitHub Pages im Repository die Quelle GitHub Actions verwenden. Der aktuellste veröffentlichte Stand ist über den jeweiligen Workflow-Lauf zu prüfen.

Die Ergebnisse sind Stichproben und keine formalen Beweise für alle Eingaben. Die Statuswerte in AGENT_STATE bezeichnen das Bestehen der zugeordneten Tests. Offen bleiben vollständige ASAM-Konformität mit Referenzkorpus, Zeit- und Speichermessungen auf Zielhardware einschließlich 60-FPS-Ziel, unabhängige Sicherheitsprüfung, zusätzliche Browser, authentisierte Rollen, signierte externe Nachweise und regulatorische Eignungsprüfung. Ein vollständiges Projekt wird beim Speichern als SQLite-Abbild aufgebaut. Sehr große Projekte und lange Historien benötigen zusätzliche Last- und Wiederanlauftests.

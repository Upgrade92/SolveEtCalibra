# Prüfbericht · Entwicklungsversion 0.1.0

Datum 21.12.2026 · Lokale Prüfung im Linux-Arbeitsbereich mit Node 24.24.0, npm 11.21.3 und Chromium 158.0.8127.0. Die Prüfungen verwenden ausschließlich synthetische Eingaben. Die lokalen Ergebnisse gelten für den hier dokumentierten Quellstand. Die einzelnen Remote-Läufe sind in [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) unabhängig nachvollziehbar.

## Durchführung

| Schritt | Beobachtung |
| --- | --- |
| Neuinstallation aus Lockdatei | 71 installierte Pakete, lokale Offline-Installation mit deaktivierten Lifecycle-Skripten |
| Vitest | 42 von 42 Tests in fünf Dateien bestanden |
| fast-check | acht enthaltene Eigenschaften, je 60 Fälle mit Seed 1562026, insgesamt 480 generierte Beispiele |
| Typprüfung und Produktionsbuild | TypeScript strict und noUncheckedIndexedAccess, Vite, Tailwind und Service Worker erfolgreich |
| SQLite | sql.js 1.17.0 mit SQLite 3.54.1. DDL der Architektur und src/schema.sql identisch |
| CycloneDX | Version 1.5, 135 Komponenten einschließlich Entwicklungsabhängigkeiten und SQLite. Format- und Inhaltsprüfung, keine externe Zertifizierung |
| npm audit | 0 gemeldete Schwachstellen im geprüften Paketbaum zum Prüfzeitpunkt |
| Playwright | 13 von 13 Fällen unter /SolveEtCalibra/ bestanden |
| Sichtprüfung | Desktop mit 1440 × 1000 und Mobilbreite 390 Pixel. Keine horizontale Seitenüberbreite im mobilen Test |

Die 42 Vitest-Fälle enthalten die acht generativen Eigenschaften. Die installierte Paketanzahl und die SBOM unterscheiden sich durch die plattformübergreifende Lockdatei und die hinzugenommene SQLite-Laufzeit. Der SHA-256-Wert des getesteten WASM-Moduls ist `6918fd54c1192011b85af0365a819411285bb5579b9ae6a7308778a1750a2765`.

## Invarianten und Belege

| Vertrag | Ausführung und Regression |
| --- | --- |
| INV-01 | U01 und P01, Manipulation, eingefrorene Objekte, Datenbank-Trigger, deterministische JSON- und SQLite-Rekonstruktion, Offline-Neustart, Bestätigung vor Austausch und Zeitkonflikt zweier Tabs |
| INV-02 | U02 und P02, Prüfsummen beider Formate, Startadressen, verbotene Schlüssel, Ausrichtung, inkompatible Adressen, S2/S3/S6, Big Endian, sichere Zahlendarstellung und gültiger HEX-Import im Browser. Modulauswahl bei Adressüberschneidung, MOD_PAR und validierte Serialisierung der fünf Kernblöcke |
| INV-03 | U03 und P03, gemischte Schreibmenge, Gruppenrechte, Komponentenanwendung und schreibgeschützte Authority |
| INV-04 | U04 und P04, disjunkte Partitionen, Konfliktentscheidung für beide Seiten, interaktive Auflösung und 1.024 Werte in der Worker-Vorschau |
| INV-05 | U05 und P05, Adresswechsel, Entfernung und Wiederkehr, geänderte Umrechnungstabelle und interaktive Migration |
| INV-06 | U06 und P06, Quartile, konstante Stichprobe, Grenzwertverletzung, Metadaten ohne Doppelzählung, Release-Sperre und fehlender Wert im Browser |
| INV-07 | U07 und P07, Wegnahme des Flags, erneute Prüfung von Nachfolgern, Freigabe und Fahrzeug über zwei xCUs |
| INV-08 | U08 und P08, fester Basishash, sparsame Änderungen, verschachtelte Auflösung und Anlage im Browser |

Zusätzliche Browserprüfung mit ausgeblendeter OPFS-Schnittstelle und echtem IndexedDB-Speicher. Der Netzwerktest erfasste beim untersuchten Arbeitsablauf keine Anfragen der Seite an fremde Hosts. Nach Trennung des Netzwerks startete der Build mit lokal geändertem Wert erneut. Der Service Worker beschränkt die Cache-Suche auf den eigenen Pfad und behandelt bei fest gebündelten Dateien abweichende Vary-Header des Vorschauhosts einheitlich.

## Bildabstände unter Last

Nach dem Build startet `node scripts/measure.mjs` einen lokalen Vorschauhost und einen frischen Browser. Der Lauf misst Intervalle zwischen requestAnimationFrame-Aufrufen während eines A2L-Imports mit einem festen Werteblock und fünf Suchänderungen. Die Messung läuft in Chromium ohne sichtbares Fenster bei 1440 × 1000 Pixeln im geteilten Linux-Arbeitsbereich. Sie umfasst auch Steuerung durch Playwright und Terminierung durch das Betriebssystem.

| Blockgröße | Intervalle | Median | 95. Perzentil | Maximum | Über 33,4 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.024 | 8 | 15,7 ms | 91,0 ms | 91,0 ms | 3 |
| 10.000 | 17 | 20,2 ms | 64,9 ms | 64,9 ms | 6 |

Die Anwendung hält damit 16,7 ms pro Frame im gemessenen Ablauf nicht durchgehend ein. Die Stichproben sind klein. Sie dienen der Fehlersuche und erlauben keine allgemeine Leistungsprognose. Der Suchindex wird pro Schema zwischengespeichert, die Anzeige bei Eingaben nachrangig aktualisiert. Als Nächstes sollen kleinere Datenübertragungen aus dem Worker, die Kosten der Projektion und das Rendering auf Referenzhardware untersucht werden.

## Grenzen und Wiederaufnahme

Der [zweite GitHub-Lauf](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/50861482794) auf [60756d5](https://github.com/Upgrade92/SolveEtCalibra/commit/60756d528afbe6f3098994133acc3e9076fc9ee7) hat alle 39 Fachtests und 11 Chromium-Tests bestanden. Build, Audit, Archivierung und Pages-Deployment waren erfolgreich. Beide Artefakte, SolveEtCalibra-static und sbom, wurden hochgeladen. Die [veröffentlichte Anwendung](https://upgrade92.github.io/SolveEtCalibra/) lud im Browser Orion GT mit drei Varianten, 14 Parametern in Basis und OPFS als SQLite-Speicher. Der HTTP-404-Fehler im ersten Deploy-Lauf trat beim zweiten Lauf nicht mehr auf.

Die Ergebnisse sind Stichproben und keine formalen Beweise für alle Eingaben. Die Statuswerte in AGENT_STATE bezeichnen das Bestehen der zugeordneten Tests. Offen bleiben vollständige ASAM-Konformität mit Referenzkorpus, Zeit- und Speichermessungen auf Zielhardware einschließlich 60-FPS-Ziel, unabhängige Sicherheitsprüfung, zusätzliche Browser, authentisierte Rollen, signierte externe Nachweise und regulatorische Eignungsprüfung. Ein vollständiges Projekt wird beim Speichern als SQLite-Abbild aufgebaut. Sehr große Projekte und lange Historien benötigen zusätzliche Last- und Wiederanlauftests.

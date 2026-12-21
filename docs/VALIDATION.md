# Prüfbericht · Entwicklungsversion 0.1.0

Datum 21.12.2026 · Lokale Prüfung im Linux-Arbeitsbereich mit Node 24.24.0, npm 11.21.3 und Chromium 158.0.8127.0. Die Prüfungen verwenden ausschließlich synthetische Eingaben. Die lokalen Ergebnisse gelten für den hier dokumentierten Quellstand. Die einzelnen Remote-Läufe sind in [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) unabhängig nachvollziehbar.

## Durchführung

| Schritt | Beobachtung |
| --- | --- |
| Neuinstallation aus Lockdatei | 71 installierte Pakete, lokale Offline-Installation mit deaktivierten Lifecycle-Skripten |
| Vitest | 53 von 53 Tests in sechs Dateien bestanden |
| fast-check | acht enthaltene Eigenschaften, je 60 Fälle mit Seed 1562026, insgesamt 480 generierte Beispiele |
| Typprüfung und Produktionsbuild | TypeScript strict und noUncheckedIndexedAccess, Vite, Tailwind und Service Worker erfolgreich |
| SQLite | sql.js 1.17.0 mit SQLite 3.54.1. DDL der Architektur und src/schema.sql identisch |
| CycloneDX | Version 1.5, 135 Komponenten einschließlich Entwicklungsabhängigkeiten und SQLite. Format- und Inhaltsprüfung, keine externe Zertifizierung |
| npm audit | 0 gemeldete Schwachstellen im geprüften Paketbaum zum Prüfzeitpunkt |
| Playwright | 20 von 20 Fällen unter /SolveEtCalibra/ bestanden |
| Sichtprüfung | Desktop mit 1440 × 1000 und Mobilbreite 390 Pixel. Keine horizontale Seitenüberbreite im mobilen Test |

Die 53 Vitest-Fälle enthalten die acht generativen Eigenschaften. Die installierte Paketanzahl und die SBOM unterscheiden sich durch die plattformübergreifende Lockdatei und die hinzugenommene SQLite-Laufzeit. Der SHA-256-Wert des getesteten WASM-Moduls ist `6918fd54c1192011b85af0365a819411285bb5579b9ae6a7308778a1750a2765`.

## Invarianten und Belege

| Vertrag | Ausführung und Regression |
| --- | --- |
| INV-01 | U01 und P01, Manipulation, eingefrorene Objekte, Datenbank-Trigger, deterministische JSON- und SQLite-Rekonstruktion, Offline-Neustart, Bestätigung vor Austausch und Zeitkonflikt zweier Tabs |
| INV-02 | U02 und P02, Prüfsummen beider Formate, Startadressen, verbotene Schlüssel, Ausrichtung, inkompatible Adressen, S2/S3/S6, Big Endian, sichere Zahlendarstellung und gültiger HEX-Import im Browser. Modulauswahl bei Adressüberschneidung, MOD_PAR und validierte Serialisierung der fünf Kernblöcke |
| INV-03 | U03 und P03, gemischte Schreibmenge, Gruppenrechte, Komponentenanwendung und schreibgeschützte Authority |
| INV-04 | U04 und P04, disjunkte Partitionen, Konfliktentscheidung für beide Seiten, interaktive Auflösung sowie Vorschauen für 1.024 eindeutige Werte und 61 Konflikte auf zwei Seiten |
| INV-05 | U05 und P05, Adresswechsel, Entfernung und Wiederkehr, geänderte Umrechnungstabelle und interaktive Migration |
| INV-06 | U06 und P06, Quartile, konstante Stichprobe, Grenzwertverletzung, Metadaten ohne Doppelzählung, Release-Sperre und fehlender Wert im Browser |
| INV-07 | U07 und P07, Wegnahme des Flags, erneute Prüfung von Nachfolgern, Freigabe und Fahrzeug über zwei xCUs |
| INV-08 | U08 und P08, fester Basishash, sparsame Änderungen, verschachtelte Auflösung und Anlage im Browser |

Zusätzliche Browserprüfung mit ausgeblendeter OPFS-Schnittstelle und echtem IndexedDB-Speicher. Der Netzwerktest erfasste beim untersuchten Arbeitsablauf keine Anfragen der Seite an fremde Hosts. Nach Trennung des Netzwerks startete der Build mit lokal geändertem Wert erneut. Der Service Worker beschränkt die Cache-Suche auf den eigenen Pfad und behandelt bei fest gebündelten Dateien abweichende Vary-Header des Vorschauhosts einheitlich.

## Messung des Worker-Protokolls

**Bei 10.000 Parametern sank die Antwort auf eine Wertänderung von 2.058.112 auf 2.383 Byte.** Die Reduktion beträgt 99,88 %. Die erste Seite enthält höchstens acht Zeilen. Die Anwendung lädt weitere Zeilen, Befunde und Ereignisse bei Bedarf. Der Browserfall prüft außerdem, dass der Test-Quelltext, das vollständige Journal, die Revisionssammlung und der letzte unsichtbare Schlüssel in den untersuchten Antworten fehlen.

Die Tabelle zeigt die Länge der als UTF-8 kodierten JSON-Darstellung von Worker-Antworten einschließlich Nachrichten-ID. Die Browserimplementierung verwendet Structured Clone. Aus den Messwerten lässt sich weder dessen interne Größe noch der RAM-Verbrauch ablesen. Die Summe umfasst alle Antworten eines Ablaufs einschließlich Öffnen, Vorschau, Übernahme, Suche, Änderung und beider Variantenwechsel.

| Stand | Parameter | Importvorschau | Übernahme | Einzeländerung | Zurück zur Testvariante | Summe in Byte |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3a23abb | 1.024 | 9.674 | 226.274 | 227.000 | 227.000 | 916.456 |
| P4.9 | 1.024 | 59 | 2.244 | 2.379 | 2.380 | 14.048 |
| 3a23abb | 10.000 | 99.436 | 2.057.384 | 2.058.112 | 2.058.112 | 8.133.191 |
| P4.9 | 10.000 | 60 | 2.249 | 2.383 | 2.384 | 14.064 |
| P4.9 | 100.000 | 61 | 2.254 | 2.388 | 2.389 | 14.082 |

Der Test variiert die Länge eines synthetischen A2L-Werteblocks. Varianten, Gruppen und Titel bleiben vergleichbar. Die Übersicht enthält weiterhin alle Varianten und Gruppennamen. Große Metadaten, viele Varianten, Komponenten und Berechtigungen können die Antwortgröße ihrer jeweiligen Ansicht erhöhen. Vollständige Exporte und Druckaufträge wurden separat funktional geprüft.

## Bildabstände und Reproduzierbarkeit

Verglichen wurden der [bisherige Build](https://github.com/Upgrade92/SolveEtCalibra/commit/3a23abb046347470fcce3209cebc211fc1071413) und P4.9 auf demselben geteilten Linux-System mit Intel Xeon Platinum 8573C, neun für Node verfügbaren Ausführungseinheiten und Chromium 158 ohne sichtbares Fenster bei 1440 × 1000 Pixeln. Jeder Durchlauf hat einen frischen Browserkontext. Die Messung beginnt im geöffneten Importdialog und endet zwei Animationsframes nach der Rückkehr zur Testvariante. Sie umfasst den Import, fünf Suchänderungen mit Abwarten des jeweiligen Treffers, das Speichern von Rohwert 17 und zwei Variantenwechsel. Der Endwert wird kontrolliert.

| Stand | Parameter | Läufe | Dauer in ms | p50 in ms | p95 in ms | Größter Abstand in ms | Über 33,4 ms / alle Intervalle |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3a23abb | 1.024 | 5 | 600,4 | 16,7 | 73,0 | 148,8 | 26 / 121 |
| P4.9 | 1.024 | 5 | 488,7 | 16,8 | 57,5 | 108,1 | 20 / 110 |
| 3a23abb | 10.000 | 5 | 1.005,4 | 16,7 | 64,0 | 258,2 | 33 / 198 |
| P4.9 | 10.000 | 5 | 560,6 | 16,7 | 65,2 | 134,1 | 21 / 126 |
| P4.9 | 100.000 | 3 | 1.975,2 | 16,7 | 51,6 | 78,2 | 25 / 299 |

Dauer, p50 und p95 sind jeweils die Mediane der pro Durchlauf ermittelten Werte. Die letzten beiden Spalten beziehen sich auf alle Durchläufe der Zeile. Die Bildabstände stammen aus `requestAnimationFrame`. Die Zeitmessung schließt Playwright und die Ablaufplanung des Systems ein. Die Größenmessung wird in einem getrennten Lauf mit der Nummer 0 ausgeführt.

**Das Ziel durchgängiger 60 FPS bleibt offen.** Bei 10.000 Parametern war der gesamte Ablauf kürzer. Der p95 der Bildabstände stieg in der kleinen Stichprobe von 64,0 auf 65,2 ms. Aus dem schnelleren Gesamtablauf folgt keine Garantie für flüssige Einzelbilder. Für die Ursachenanalyse sind getrennte Zeitmessungen von Datenaufbereitung, Speicherung und Darstellung auf Zielhardware erforderlich.

Das [Messskript](../scripts/measure.mjs) verwendet den aktuellen Produktionsbuild. Für die Vergleichsmessung `MEASURE_DIST` auf das separat gebaute Verzeichnis des früheren Stands setzen und dasselbe Messskript verwenden. Eine lokale Chromium-Installation lässt sich über `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` auswählen.

```sh
npm run build
MEASURE_RUNS=5 node scripts/measure.mjs
MEASURE_SIZES=100000 MEASURE_RUNS=3 node scripts/measure.mjs
```

Die Rohdaten liegen als NDJSON für den [Vergleichsstand](measurements/p49-before.ndjson), für [P4.9](measurements/p49-after.ndjson) und für den [100.000er-Block](measurements/p49-max.ndjson) vor.

## Grenzen und Wiederaufnahme

Die Veröffentlichung auf [GitHub Pages](https://upgrade92.github.io/SolveEtCalibra/) erfolgt nach dem erfolgreichen Prüfjob für den jeweiligen Stand von main. [GitHub Actions](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) ordnet Tests, SBOM, statischen Build und Deployment dem Commit zu.

Die Ergebnisse sind Stichproben und keine formalen Beweise für alle Eingaben. Die Statuswerte in AGENT_STATE bezeichnen das Bestehen der zugeordneten Tests. Offen bleiben vollständige ASAM-Konformität mit Referenzkorpus, Zeit- und Speichermessungen auf Zielhardware einschließlich 60-FPS-Ziel, unabhängige Sicherheitsprüfung, zusätzliche Browser, authentisierte Rollen, signierte externe Nachweise und regulatorische Eignungsprüfung. Ein vollständiges Projekt wird beim Speichern als SQLite-Abbild aufgebaut. Sehr große Projekte und lange Historien benötigen zusätzliche Last- und Wiederanlauftests.

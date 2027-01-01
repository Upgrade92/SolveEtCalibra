# SEO.01 · Arbeitsprobe und Veröffentlichung

[Deutsch](https://upgrade92.github.io/SolveEtCalibra/portfolio/) · [English](https://upgrade92.github.io/SolveEtCalibra/portfolio/en/) · [Werkstatt](https://upgrade92.github.io/SolveEtCalibra/) · [Christoph Zach](https://upgrade92.github.io/CV/) · [Upgrade92](https://github.com/Upgrade92)

## Die Arbeitsprobe in einer Minute

1. **2000 rpm** wählen. Der gemeldete Wert von 300 Nm gehört bei 30 °C zu 1500 rpm. An der falschen Stützstelle stimmen 13 von 14 Zellen überein. Das Verfahren stoppt.
2. **1500 rpm** wählen. Jetzt stimmen alle 14 Zellen überein. **Live-Demo starten** öffnet die Werkstatt mit dem jeweils ausgewählten öffentlichen Beispielsatz. Dort lassen sich die Originale und der Befund herunterladen.
3. Unter **Mein Beitrag** die Vorgaben an die KI-Agenten und unter **Nachweise** die Umsetzung nachlesen. Der zweite Fall zeigt, welche Fahrzeuge nach dem Widerruf eines Berichts erneut geprüft werden müssen.

Die Seite stellt die zwei vorab geprüften Zustände als zugängliche Auswahl dar. Der tatsächliche Dateivergleich läuft in der Werkstatt. Die [Tests](../tests/portfolio.test.ts) gleichen beide Beispiele mit dem Prüfmodul ab. Der verlinkte [Referenzlauf 55](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/52963937595) und sein [Quellstand](https://github.com/Upgrade92/SolveEtCalibra/tree/b401b182ab580cdfa4afb7f78d699a62bed4e190) gehören zusammen. Die dort ausgewiesenen Zähler beziehen sich ausdrücklich auf E7.1b. Aktuelle Werte stehen im [Prüfbericht](VALIDATION.md).

## Auslieferung

Die drei öffentlichen Dokumente stehen in der [Sitemap](https://upgrade92.github.io/SolveEtCalibra/sitemap.xml). Die Werkstatt behält ihre direkten Aufrufe über URL-Parameter. Projektkennungen, lokale Dateien, Sprachparameter und Einzelansichten werden nicht in die Sitemap geschrieben. Die beiden Arbeitsproben haben eigene kanonische URLs und verweisen mit ~hreflang~ wechselseitig aufeinander. Die englische Seite ist die internationale Standardvariante der Arbeitsprobe.

Der [Build](../scripts/portfolio.ts) erstellt die Metadaten und den HTML-Inhalt vor der Auslieferung. Die Arbeitsprobe lädt lokale Schriften und Stylesheets. Sie enthält strukturierte Projektangaben in JSON-LD und kommt ohne ausführbares JavaScript oder Tracking aus. Die [Vorschau DE](../public/share/solve-et-calibra-de.png) und [Vorschau EN](../public/share/solve-et-calibra-en.png) entstehen aus den öffentlichen Beispielen mit Chromium. Die öffentlichen Links verwenden immer das Pages-Präfix ~SolveEtCalibra/~. Der Service Worker trennt die Seiten im Offline-Cache.

Bei Änderungen am sichtbaren Einstieg die Grafiken neu erzeugen und mit den Seiten prüfen. Für einen reinen Kontrolllauf genügt es, mit ~npm test~ zu beginnen.

`~sh
npm run record:portfolio
npm test
npm run build
npm run e2e -- e2e/portfolio.spec.ts e2e/workshop.spec.ts e2e/update.spec.ts
`~

## Google Search Console später einrichten

Die Anmeldung ist vorbereitet. Eine Bestätigung der Inhaberschaft, Einreichung und Indexierung werden durch den Build allein nicht nachgewiesen.

1. Im eigenen Google-Konto die [Search Console](https://search.google.com/search-console/) öffnen und eine [URL-Präfix-Property](https://support.google.com/webmasters/answer/34592?hl=de) mit exakt ~https://upgrade92.github.io/SolveEtCalibra/~ anlegen. Das Präfix beschränkt den Umfang auf das Projekt.
2. Bei der [Bestätigung per HTML-Tag](https://support.google.com/webmasters/answer/9008080?hl=de) den Wert des Attributs ~content~ kopieren. Der Tag muss zum eigenen Google-Konto und zur richtigen Property gehören. Keine Zugangsdaten oder Bestätigungswerte Dritter verwenden.
3. Im [GitHub-Repository](https://github.com/Upgrade92/SolveEtCalibra/settings/variables/actions) die Actions-Variable ~GOOGLE_SITE_VERIFICATION~ mit genau diesem Wert anlegen. Den Workflow [Verify and deploy](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) für ~main~ ausführen. Die Variable ist optional. Nur bei gesetztem Wert entsteht der öffentliche Meta-Tag in der Startseite. Er bleibt für spätere Nachprüfungen gesetzt.
4. Nach erfolgreicher Auslieferung den Tag im HTML der Werkstatt prüfen und in der Search Console die Bestätigung abschließen. Unter **Sitemaps** die [sitemap.xml](https://upgrade92.github.io/SolveEtCalibra/sitemap.xml) einreichen. Bei vorangestelltem Projektpräfix genügt ~sitemap.xml~. Anschließend die beiden Portfolio-URLs einzeln in der URL-Prüfung kontrollieren.

Google entscheidet über das [Crawling und die Verwendung der Sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=de). Eine [robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt?hl=de) gilt am Stamm des Hosts. Eine Datei unter ~/SolveEtCalibra/robots.txt~ wäre dafür wirkungslos. Das Projekt ändert keine anderen GitHub-Pages-Websites.

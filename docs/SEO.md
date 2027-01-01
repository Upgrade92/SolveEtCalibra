# SEO.01 · Suchmetadaten für SolveEtCalibra

Die [Werkstatt](https://upgrade92.github.io/SolveEtCalibra/) ist der einzige Eintrag in der [Sitemap](https://upgrade92.github.io/SolveEtCalibra/sitemap.xml). Deutsch und Englisch teilen sich diese Adresse. Direktaufrufe mit Parametern wie `?lang=en` bleiben möglich. Der kanonische Link zeigt immer auf die Startseite ohne Parameter.

Der [Vite-Build](../scripts/seo.ts) schreibt Titel, Beschreibung, Urheber, Open Graph, Twitter Card und JSON-LD für die Webanwendung direkt ins HTML. Auch ohne JavaScript sind der Projektname und eine Kurzbeschreibung lesbar. Die [Linkvorschau](../public/share/solve-et-calibra.png) zeigt den deutschen Arbeitsplatz mit Orion GT. Für eine neue Aufnahme ein leeres Browserprofil und die synthetischen Beispieldaten verwenden. Der sichtbare Ausschnitt misst 1200 × 630 Pixel.

## Auslieferung prüfen

In **Settings → Pages → Build and deployment → Source** muss **GitHub Actions** gewählt sein. Der [Workflow](../.github/workflows/ci.yml) übergibt nur den geprüften Ordner `dist/` an GitHub Pages. Eine zweite Veröffentlichung aus dem Hauptzweig kann die gebaute Anwendung durch die Quellfassung ersetzen. Nach einer Veröffentlichung Startseite, Service Worker und Sitemap prüfen. Die Startseite muss ein gebautes Skript aus `assets/` laden und den Bestätigungs-Tag genau einmal enthalten.

```sh
npm test -- tests/seo.test.ts
npm run build
npm run e2e -- e2e/seo.spec.ts e2e/workshop.spec.ts e2e/update.spec.ts
```

Der Build enthält nur `dist/index.html` als HTML-Dokument. Die kanonische URL, `og:url`, der URL-Eintrag in JSON-LD und die einzige Adresse in `dist/sitemap.xml` müssen übereinstimmen. Der Offline-Cache trennt Anwendung, Sitemap und Vorschaugrafik. Die Prüfungen umfassen auch den Wechsel von einer älteren Version mit inzwischen entfernten Dokumenten.

## Google Search Console

Die Einrichtung ist laut Projektinhaber abgeschlossen. [Auslieferung 58](https://github.com/Upgrade92/SolveEtCalibra/actions/runs/53103290382) hat den Bestätigungs-Tag auf der öffentlichen Startseite bereitgestellt. Verarbeitung der Sitemap, Indexierung und Suchposition sind separat in der Search Console zu prüfen.

Für einen späteren Wechsel der Property oder des Zugangs gilt folgender Ablauf.

1. Im eigenen Google-Konto die [Search Console](https://search.google.com/search-console/) öffnen und eine [URL-Präfix-Property](https://support.google.com/webmasters/answer/34592?hl=de) mit exakt `https://upgrade92.github.io/SolveEtCalibra/` anlegen. Das Präfix beschränkt den Umfang auf das Projekt.
2. Bei der [Bestätigung per HTML-Tag](https://support.google.com/webmasters/answer/9008080?hl=de) den Wert des Attributs `content` kopieren. Der Tag muss zum eigenen Google-Konto und zur richtigen Property gehören. Keine Zugangsdaten oder Bestätigungswerte Dritter verwenden.
3. Im [GitHub-Repository](https://github.com/Upgrade92/SolveEtCalibra/settings/variables/actions) die Actions-Variable `GOOGLE_SITE_VERIFICATION` mit genau diesem Wert anlegen. Den Workflow [Verify and deploy](https://github.com/Upgrade92/SolveEtCalibra/actions/workflows/ci.yml) für `main` ausführen. Die Variable ist optional. Nur bei gesetztem Wert entsteht der öffentliche Meta-Tag in der Startseite. Er bleibt für spätere Nachprüfungen gesetzt.
4. Nach erfolgreicher Auslieferung den Tag im HTML der Werkstatt prüfen und in der Search Console die Bestätigung abschließen. Unter **Sitemaps** die [sitemap.xml](https://upgrade92.github.io/SolveEtCalibra/sitemap.xml) einreichen. Bei vorangestelltem Projektpräfix genügt `sitemap.xml`. Anschließend die [Startseite](https://upgrade92.github.io/SolveEtCalibra/) in der URL-Prüfung kontrollieren.

Google entscheidet über das [Crawling und die Verwendung der Sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=de). Eine [robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt?hl=de) gilt am Stamm des Hosts. Eine Datei unter `/SolveEtCalibra/robots.txt` wäre dafür wirkungslos. Das Projekt ändert keine anderen GitHub-Pages-Websites.

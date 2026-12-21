# Regulatorische Einordnung und Nachweise

Stand 21.12.2026 · Technisches Arbeitsdokument. Die anwendbaren Vorschriften und die jeweilige Änderungsserie sind durch den verantwortlichen Anbieter und den Fahrzeughersteller für den konkreten Einsatz zu bestimmen. Eine Zertifizierung oder Typgenehmigung ist damit nicht verbunden.

## CRA

Der [Cyber Resilience Act](https://eur-lex.europa.eu/eli/reg/2024/2847/oj) ist insbesondere anhand von Art. 2, 3, 13, 14, 32, 71 und Anhang I zu prüfen. Vermarktung, Bereitstellung, Herstellerrolle, Integration und etwaige sektorale Ausnahmen sind zu klären. Der Einsatz in der Kalibrierung allein entscheidet den Geltungsbereich nicht. Allgemeiner Anwendungsbeginn ist der 11.12.2027. Art. 14 gilt seit 11.09.2026. Kapitel IV mit Ausnahme von Art. 40 gilt seit 11.06.2026.

| Risiko | Technische Kontrolle und Beleg | Pflicht vor Produktbetrieb |
| --- | --- | --- |
| manipulierte Eingabe | INV-02, strikt begrenzte Parser, Textausgabe, CSP und Worker | Referenzkorpus, unabhängige Sicherheitsprüfung |
| Veränderung und Rücksetzung | INV-01, INV-08, SHA-256, Replay, getrennte Sicherung | signierte externe Hashanker, sichere Schlüsselverwaltung |
| Rechte und Freigabe | INV-03, INV-07, Variantenbindung | personenbezogene Authentisierung, echte Funktionstrennung und Signaturen |
| Fehlkalibrierung | INV-04, INV-05, INV-06, Mensch prüft Abweichungen | Validierung auf Prüfstand, Prozess- und Fahrzeugsicherheit |
| Abhängigkeiten | Lockdatei, npm audit, CycloneDX als Build-Artefakt | Advisories beobachten, Maßnahmen nachverfolgen, Komponenten inklusive WASM und Build-Werkzeugen inventarisieren |
| Datenverlust und DoS | Eingabegrenzen, Abbruch, Speichertransaktion, lokale Exporte | getestete Wiederherstellung, Lastgrenzen, sichere Aktualisierung und Supportende |

Pro Build erzeugt npm eine maschinenlesbare CycloneDX-Datei aus dem aufgelösten Paketbaum. Die CI prüft die Struktur und archiviert sie. Der Anbieter muss die SBOM mit Release-Hash, Komponentenherkunft, eingebetteter SQLite-Version und Bewertung relevanter Schwachstellen zusammen aufbewahren. Ein Audit-Snapshot erfasst nur bekannte Meldungen. Prozesse für Risikobeurteilung über den Lebenszyklus, technische Unterlagen, Supportzeitraum, Kontakte, Konformitätsbewertung, Kennzeichnung und Sicherheitsaktualisierungen bleiben beim Anbieter. Siehe [Meldeweg](../SECURITY.md).

## Datenschutz und Datenfluss

[DSGVO](https://eur-lex.europa.eu/eli/reg/2016/679), insbesondere Art. 5, 6, 12–22, 25, 30, 32–35. Zweck ist die lokale Nachvollziehbarkeit der Kalibrierung. Eingaben sind Projekte, xCU-Bezeichner, A2L-Quelltext, Pseudonyme, Zeitpunkte, Kommentare und Kalibrierwerte. Freitext kann Personenbezug herstellen. Keine echten Namen, VIN, Geheimnisse oder Kundeninformationen in Beispielen oder Fehlerberichten verwenden. Verantwortliche müssen Rechtsgrundlage, Informationspflichten, Speicherfristen, Empfänger, mögliche Übermittlungen, Auftragsverarbeitung und Erforderlichkeit einer Folgenabschätzung selbst dokumentieren.

| Weg | Ziel und Dauer | Kontrolle |
| --- | --- | --- |
| Laden und Aktualisieren | HTTPS-Host, dortige Logfristen | [GitHub Pages protokolliert IP-Adressen](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Für abgeschottete Nutzung privat hosten |
| Bearbeitung | RAM und lokaler Origin-Speicher bis Löschung oder Verdrängung | keine anwendungsseitigen Cookies, Tracker, Uploads, Analyse- oder KI-Dienste. Netzwerktest im Browser |
| Export | vom Nutzer gewähltes Dateisystem und Druckziel | Schutz, Aufbewahrung, Empfänger und Vernichtung durch Betreiber |
| Bereinigung | Browser-Sitedaten, Downloads, externe Archive und Geräte-Backups | gezielte Sicherung, Löschprotokoll und Kontrolle verbleibender Kopien |

Die Browserdaten liegen ohne anwendungseigene Verschlüsselung vor. Gesperrte Geräteprofile, Laufwerksverschlüsselung und getrennte Origins einsetzen. Auskunft und Übertragung anhand des Exports prüfen. Berichtigungen als Folgeereignisse erfassen. Bei Löschpflicht ist die Aufbewahrungsgrundlage je Kopie zu klären und erforderlichenfalls das gesamte Projekt sicher auszusondern oder bereinigt neu aufzusetzen. Betroffenenrechte bestehen unabhängig von Append-only-Mechanismen. Bei einem Datenschutzvorfall separat Art. 33 und 34 bewerten.

## EU AI Act und SUMS

Die [KI-Verordnung](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) erfordert zuerst eine Einordnung des betriebenen Systems nach Art. 3 und ggf. Art. 6. KI unterstützte die Softwareentwicklung. Die Laufzeit nutzt feste Regeln, Umrechnungen und Statistik ohne trainiertes Modell. Die [Dokumentation](TECHNICAL_DOCUMENTATION_EU.md) folgt freiwillig der Gliederung von Anhang IV. Bei Änderungen des Verwendungszwecks oder Einsatz lernender Verfahren neu bewerten.

[UN-Regelung Nr. 156](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:42021X0388), insbesondere 7.1 und 7.2, betrifft Prozesse und Fahrzeuge. Das Projekt unterstützt die Zuordnung von RXSWIN, Versionsständen, Integritätswerten und Prüfern. Die CB Warning, die ausgewählten Rollen und die Sperre sind interne Kontrollen. Der Hersteller muss u. a. betroffene Fahrzeuge und Genehmigungen, Kompatibilität, sichere Durchführung, Wiederherstellung, Wirksamkeit und Nachweise im eigenen SUMS verwalten. Die Software verteilt keine Fahrzeug-Updates.

# Gate 0 · 21.12.2026

**Entscheidung** Der autonome Ablauf geht zu Phase 1 über.

| Prüfung | Ergebnis |
| --- | --- |
| Mengenvergleich der IDs in Architektur, Spezifikation, technischer Dokumentation und Testplan | je 8 von 8 |
| Eindeutige Spezifikationsabschnitte und Testzeilen mit nummerngleichen U-, P-, I- und E-Familien | 8 von 8 |
| Interne Markdown-Verweise | aufgelöst |
| DDL in leerer SQLite-3.55.0-Datenbank, foreign_key_check | ausführbar, keine Befunde |
| Abgleich der Zustände und Rechte | Approval und Release sind neue Ereignisse. Änderungen an freigegebenen Ständen erzeugen neue Revisionen. Review gilt genau für einen Hash |
| Abgleich Datenflüsse und Rechtstexte | lokal simulierte Rollen, kontrollierte Exporte und externe Nachweise getrennt. Hosting-Metadaten offengelegt |

Diese Konsistenzprüfung bewertet den Entwurf. Die noch ausstehenden Ausführungsprüfungen bleiben im Status zunächst auf false. Die Anlage zum Auftrag endet am Titel der Phase 1. Für die weiteren Phasen gilt die Reihenfolge Tests und CI, Kern, Oberfläche, Härtung.

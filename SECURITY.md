# Sicherheitsmeldungen

Bitte reproduzierbare Hinweise vertraulich über [GitHub Private Vulnerability Reporting](https://github.com/Upgrade92/SolveEtCalibra/security/advisories/new) einreichen, soweit aktiviert. Falls der Kanal fehlt, in einem öffentlichen Issue ausschließlich um einen vertraulichen Kontakt bitten. Keine Schwachstellendetails, Serienkalibrierungen, personenbezogenen Daten oder Zugangsdaten veröffentlichen. Vor Produktivbetrieb muss der Betreiber einen erreichbaren privaten Meldekanal und eine Vertretung bestätigen.

Die Entwicklungsversion auf main ist Prüfgegenstand. Es besteht noch keine Produktionsfreigabe oder zugesicherte Supportfrist. Bitte Commit, Browser, betroffene Funktion, Auswirkungen und ein minimales synthetisches Beispiel angeben. Keine Tests an produktiven Fahrzeugen.

## Triage und Abhilfe

1. Maintainer erfasst Eingangszeit und Auswirkungen, beschränkt Zugriff und bestätigt den Eingang. Internes Ziel sind zwei Arbeitstage. Bei aktiver Ausnutzung oder schwerwiegendem Vorfall sofort eskalieren.
2. Betroffene Stände und SBOM ermitteln. Zuständige Stelle bewertet Ausnutzung, Schwere, Datenabfluss, Lieferkette, betroffene Nutzer und mögliche Meldepflichten unverzüglich.
3. Sofern Art. 14 CRA greift, ab Kenntnis Frühwarnung binnen 24 Stunden und Meldung binnen 72 Stunden über den vorgesehenen Meldeweg an CSIRT-Koordinator und ENISA veranlassen. Bei aktiv ausgenutzten Schwachstellen Abschlussbericht binnen 14 Tagen nach Verfügbarkeit einer Abhilfe, bei schwerwiegenden Vorfällen binnen eines Monats nach der Vorfallmeldung. Nutzer ohne unangemessene Verzögerung informieren, soweit geboten. [Kommissionshinweise](https://digital-strategy.ec.europa.eu/de/policies/cra-reporting). Die private Meldung im Repository ersetzt keine Behördenmeldung.
4. Abhilfe auf isoliertem Branch mit Regressionstest, Review, Audit und aktualisierter SBOM prüfen. Gepatchten Stand, betroffene Versionen, Umgehungsmaßnahmen und Advisory koordiniert veröffentlichen. Betroffene Betreiber über Cache-Aktualisierung und Wiederherstellung informieren. Maßnahmen und Wirksamkeit protokollieren.

## Grenzen

Nur vertrauenswürdige Browserprofile und separat authentisierte Exporte verwenden. Die Webanwendung kann lokale Administratoren, ersetzte Programme und manipulierte vollständige Journale nicht verlässlich erkennen. Bei Integritätsfehlern Projekt isolieren, externen Hash prüfen und eine bekannte Sicherung laden. Bei Produktionsnutzung zusätzliche unabhängige Prüfung und Signaturen vorsehen.

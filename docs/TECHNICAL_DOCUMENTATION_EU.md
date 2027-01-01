# Technische Dokumentation · SolveEtCalibra

Orientierung an [Anhang IV der Verordnung (EU) 2024/1689](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-4). Version und Build ergeben sich aus package.json, Lockdatei und Commit der jeweiligen Auslieferung. Die Zuordnung ist freiwillig. Der Stand ist ein Entwicklungswerkzeug, ohne TÜV-Prüfung oder behördliche Zulassung.

## 1 · Zweck und Schnittstellen

Kalibrierteams bearbeiten offline lokale Parameterstände, vergleichen Varianten und dokumentieren Entscheidungen. Die Software liest Definitionen und Speicherabbilder aus Dateien und stellt Exporte bereit. Keine Verbindung zu einem Bus, keine Fahrzeugsteuerung, kein Flashen. Unterstützte Formate und Betriebsgrenzen sind im README je Stand zu pflegen.

## 2 · Entwicklung und Logik

KI-unterstützte Erstellung von Entwurf, Code und Tests. Die Ausführung verwendet keine lernenden Modelle, Modellgewichte, Trainingsdaten, Inferenzdienste oder automatisierte personenbezogene Bewertung. Die Eingabe besteht aus den ausgewählten Dateien und Nutzerkommandos. Architektur und Datenmodell stehen in [ARCHITECTURE.md](ARCHITECTURE.md). Die normative Spezifikation ist [FORMAL_SPECIFICATION.md](FORMAL_SPECIFICATION.md).

| Kontrolle | Prüfbarkeit | Menschlicher Eingriff |
| --- | --- | --- |
| INV-01 | SHA-256 über kanonische Ereignisse | externen Hash vergleichen |
| INV-02 | Größen, Typen, Prüfsummen, Adressbindung | Schema und Bytefolge abgleichen |
| INV-03 | Parameter oder Gruppe vor dem Commit | Administrator vergibt Rechte |
| INV-04 | punktweiser Dreiwegevergleich | Pilot entscheidet Konflikte |
| INV-05 | Mengenoperationen und Typgleichheit | offene Werte neu kalibrieren |
| INV-06 | Grenze, Z-Score, Quartile | Stichprobe und Messkontext beurteilen |
| INV-07 | CB Warning, Bestätigung oder Ablehnung am Hash | Prüfstelle entscheidet mit Kommentar. Der Pilot darf einen abgelehnten Stand nicht freigeben. |
| INV-08 | Fold über feste Vorgänger | Basis vor Verzweigung wählen |

## 3–5 · Aufsicht, Leistung und Risiken

Statistische Warnungen hängen von der lokalen Historie ab. Wiederholte Werte, geringe Stichproben, Drift, fehlerhafte Umrechnungen oder Grenzen können falsche oder fehlende Warnungen erzeugen. Die UI soll Werte, Grenzen und Gründe vor der Freigabe offenlegen. Fehlende Daten und Ausreißer stoppen den Vorgang. Ein neuer Stand wird erneut geprüft. Bei Zweifeln Export verwerfen und zum bekannten Stand zurückkehren. Einsatz erfordert kundige Prüfer, getrennte Identitäten und unabhängige Validierung. Sicherheits- und Datenschutzmaßnahmen samt Restrisiken stehen in [EU_COMPLIANCE.md](EU_COMPLIANCE.md).

Die ergänzende Variantenprüfung setzt eine fachlich passende Auswahl von Referenzständen voraus. Sie lässt fehlende und inkompatible Werte sowie Überschreitungen der jeweiligen A2L-Grenzen aus der Vergleichsmenge heraus und zeigt die Ausschlussgründe. Gerade bei gemeinsamen Basisständen, kleinen Gruppen und gewollten Variantenunterschieden können Quartilsgrenzen irreführend sein. Die Auswertung löst keine Änderung oder Freigabe aus. Die lokale Kommandozeilenprüfung bewertet das gespeicherte Journal ohne diese frei gewählte Gruppe.

Für Vorlagen bestimmt der Ersteller den Gültigkeitsbereich. Auch eine noch nicht freigegebene Quellrevision kann als Vorlage dienen. Vor der Übernahme sind Herkunft, Reifegrad, fachliche Bedeutung der Kennungen und Eignung für das Ziel zu prüfen. Übereinstimmende Datentypen, Einheiten und Umrechnungen allein belegen keine funktionale Gleichwertigkeit. Eine Genehmigung der Quelle gilt nicht für die neue Zielrevision. Schreibrechte und Prüfpflichten gelten auch bei gefilterter Anzeige.

Der Verwendungsnachweis beruht auf dem lokalen Journal. Er ordnet tatsächlich übernommene Parameter einem dokumentierten Fahrzeugstand zu. Ein Einbau oder eine Programmierung am realen Fahrzeug ist damit nicht nachgewiesen. Vor der Weitergabe des JSON-Berichts Projekt-, Varianten- und Fahrzeugkennungen sowie den Vorlagenkommentar auf Vertraulichkeit prüfen.

Aufgaben beziehen sich auf lokale Rollen und Funktionsgruppen. Die Prüfstelle kann nur den eingereichten Stand abschließen. Ein Rollenwechsel im selben Browser ist möglich. Der Verlauf weist deshalb keine personelle Unabhängigkeit nach. Eskalationen erscheinen in der lokalen Aufgabenansicht ohne externe Benachrichtigung. Prüfer müssen Zuständigkeiten und notwendige Freigaben organisatorisch sicherstellen. Auftragstitel und Kommentare sind Teil des exportierten Journals und sollten keine unnötigen personenbezogenen Daten enthalten.

## 6–9 · Änderungen, Normenbezug und Beobachtung

Git-Änderung, SBOM, Testergebnis und verwendeten Browser je Release zuordnen. Der Testplan in [TEST_STRATEGY.md](TEST_STRATEGY.md) unterscheidet Ziel und Ausführungsbeleg. Änderungen an Parsern, Datenmodell oder Regeln verlangen Wiederholung der betroffenen und übergreifenden Tests. Keine behauptete harmonisierte Norm oder EU-Konformitätserklärung. Ohne Telemetrie erfolgen Beobachtung über freiwillige Fehlermeldungen, Abhängigkeitsprüfung und verantwortlichen Betreiber. Sicherheitsvorfälle nach [SECURITY.md](../SECURITY.md) behandeln.

## 10 · Ausführung

Der [Prüfbericht](VALIDATION.md) ordnet die tatsächlich ausgeführten Unit-, Property-, Integrations- und Browserprüfungen den acht Invarianten zu. Er nennt Umgebung, Grenzen und den Veröffentlichungsstatus. Über den Workflow sind SBOM und statischer Build dem jeweiligen Commit zugeordnet.

## Fahrzeugnachweis und Vorführung

Die [Erweiterung E1](PRODUCT_ROADMAP.md) unterstützt INV-01 und INV-07. Die verantwortliche Person bestimmt bei der Bündelung, ob ein eigenständiges Fahrzeug oder ein Folgestand vorliegt. Eine Referenz verlangt die exakte Menge der damaligen xCUs. Für einen vorgeschriebenen Folgestand muss der nachgelagerte Prüfjob die erwartete Referenz separat vorgeben. Die Zeitstempel und Rollen sind lokale Angaben. Die technische Zuordnung ersetzt keine Prüfung von Hardware, tatsächlichem Einbau, sicherem Fahrverhalten oder Rechtskonformität.

Das Beispiel wird isoliert aus synthetischen Befehlen erzeugt. Die Dateiprüfung liest nur lokal. Der vollständige Projektexport enthält das Journal. Der kleinere Fahrzeugnachweis kann ebenfalls vertrauliche Informationen enthalten, darunter Projekt- und Zweignamen sowie frei erfasste Prüfattribute. Beide unterliegen den Schutz- und Löschvorgaben des Betreibers.

## Integrationsnachweise

Die [E3-Prüfung](INTEGRATION_RULES.md) bindet Ziel, Sollmodell, deklarierte Artefaktprüfsummen und RXSWIN an freigegebene Revisionen. Historische Nachweise können die jeweilige Modellversion der Referenz und des neuen Stands ausweisen. Das Fahrzeugmanifest der Version 2 enthält damit zusätzlich Hardware- und Softwarekennungen sowie die Prüfentscheidungen. Die Projektdatei enthält auch die Regeln und das Zuordnungsregister. Beides kann vertrauliche Produktdaten enthalten.

Das mitgelieferte Orion-Modell ist synthetisch. Modellfreigabe, Herkunft der Messdaten und die Festlegung der erwarteten Modellprüfsumme für einen externen Prüfauftrag liegen bei den fachlich Verantwortlichen. Eine lokale Prüfsumme kann weder die Identität der Person noch die Installation auf einem bestimmten Gerät bestätigen.

## Lokale Arbeitsprojekte

E2 trennt die Speicheradressen mehrerer Projekte innerhalb eines Browserprofils. Die bisherige Ablage wird als Stammprojekt weiterverwendet. Eine lokale Kopie kann identische Ereignisse und Prüfsummen haben. Für die Zuordnung vor einer Änderung sind der angezeigte lokale Name und die ID im Projektmenü maßgeblich. Eine Wiederherstellung mit neuer ID verändert das ursprüngliche Projekt nicht. Die Funktion zum ausdrücklichen Ersetzen wirkt auf das aktive Projekt samt Verlauf.

Alle Projekte teilen die Speicherquote und die Zugriffsgrenze der Origin. Das Löschen der Websitedaten kann sämtliche lokalen Stände entfernen. Sicherungsdateien und getrennt verwahrte Prüfsummen je Projekt sind erforderlich, wenn die Daten erhalten bleiben sollen. Die lokale ID kann in Verlauf und Lesezeichen des Browsers stehen. Der Praxisbetrieb erfordert separate Vorgaben für die Aufbewahrung, Zugriffskontrolle und Wiederherstellung. [Abnahme und offene Grenzen](VALIDATION.md).

## A2L.01 · Verantwortlicher Umgang mit Dateisätzen

Nur freigegebene Quellen in einem eigenen Ordner verwenden. Die [lokale Auflösung](A2L_INCLUDES.md) folgt ausschließlich Verweisen innerhalb der Auswahl. Relative Pfade, Kommentare, Originaltexte und weitere Module des verwendeten Satzes werden bei Bestätigung Teil des Projektverlaufs. Projektkopien, JSON- und SQLite-Sicherungen sowie vollständige Audit-JSON-Dateien sind entsprechend zu behandeln. Vor einer Weitergabe Umfang und Empfängerkreis prüfen. Auch ein späterer Schemawechsel entfernt den früheren Eintrag nicht.

Die Vorschau benennt das aktive Modul und die lokalen Prüfsummen. Eine unabhängige Referenz zur Herkunft und der Abgleich der Adressen im Zielwerkzeug bleiben Aufgabe des Betreibers. Für die Wiederherstellung ist eine Version mit Unterstützung für A2L.01 erforderlich. Die vorliegenden synthetischen Fälle belegen keine allgemeine ASAM-Konformität.

## A2L.02 · Betriebspunkt und Aussagegrenze

Bei einer Änderung der eingebetteten Drehzahl- oder Temperaturachse kann derselbe Rohwert einen anderen Betriebspunkt betreffen. Prüfer müssen die Koordinaten und sämtliche betroffenen Zellen zusammen beurteilen. Die Werkstatt prüft die [direkten Speicherfelder](A2L_STD_AXIS.md), Reihenfolge und Übereinstimmung der eingebetteten Achsen einer Patch-Kopie. Sie bewertet weder die physikalische Eignung des Kennfelds noch die tatsächliche Identität einer ECU. Der Bediener muss Originalabbild, Schema, Hardwarebezug und Freigabe unabhängig zuordnen. Das lokale Prüfbeispiel verwendet ausschließlich künstliche Daten.

## A2L.03 · Unbelegte Bits

Bei [gemeinsam belegten Wörtern](A2L_BIT_MASK.md) sind die vollständigen Vorher- und Nachherbytes sowie die tatsächlich gewählten Feldmasken zu prüfen. Das erste bestätigte Parameterabbild liefert auch Bits, deren fachliche Bedeutung die A2L offenlässt. Sie sind Bestandteil jeder vollständigen Projektsicherung und vor der Weitergabe in die Datenprüfung einzubeziehen. Beim Patch bestimmt ausschließlich die Zieldatei diese Bits. Eine unveränderte Bitfolge ist kein Nachweis für die Kompatibilität der Hardware, die Funktion der Steuerung oder die Authentizität des Originals.

## A2L.04 · Zuordnung zum tatsächlichen Speicherstand

Bei [bildabhängigen Layouts](A2L_DYNAMIC_LAYOUT.md) reicht die A2L allein nicht aus, um die Adresse einer Änderung zu belegen. Die Prüfung umfasst das konkrete Parameterabbild, Anzahl und Kapazität je Achse, Zeigerposition und Ziel, Bytefolge sowie den vollständigen Vorher-Nachher-Vergleich. Das Projektjournal enthält den Bildtext. Für Archivierung und Weitergabe gelten damit auch die Vertraulichkeitsanforderungen der Bilddaten.

Das lokale Profil behandelt einen Wechsel der Belegung oder der Zeigerziele als erneute Strukturprüfung. Eine Patch-Kopie stoppt bei abweichenden Steuerfeldern. Für den Einsatznachweis sind die Rücklesung mit dem benannten Zielwerkzeug und die unabhängige Kontrolle aller nicht gewählten Bytes noch offen.

## A2L.05 · Aussagekraft der Umrechnung

Ein vertauschtes Vorzeichen oder eine falsche Einheit kann zu einer rechnerisch umkehrbaren, fachlich falschen Kalibrierung führen. Bei [Formelwerten](A2L_FORMULA.md) deshalb Quellversion, Einheit, Betriebsgrenzen, Vorwärts- und Rückformel mit den zuständigen Fachleuten festlegen. Unabhängige Sollwerte vor dem Vergleich erfassen. Der Operator sieht vor dem Speichern den vorgeschlagenen Rohcode. Der Worker prüft die Umkehrbarkeit im unterstützten diskreten Bereich erneut beim Einlesen der Quelle.

Ein fehlender Rückweg oder ein zu großer Codebereich lässt nur eine lokale Vorschau zu. Ungültige Rechenschritte stoppen die Verarbeitung. Eine synthetische Stichprobe belegt keine Eignung für ein Zielsteuergerät. Der Freigabeverantwortliche benötigt die [Gegenprüfung in der vereinbarten Werkzeugversion](OEM_PILOT.md).

## A2L.06 · Umgang mit Diagnoseberichten

Der [Kompatibilitätsbericht](A2L_COMPATIBILITY.md) nennt technische Kennungen, Dateipfade, Adressen, Quellpositionen und Prüfsummen. Diese Angaben können vertraulich sein. Originale, Referenz und Bericht bleiben bis zu einer ausdrücklich zugelassenen Weitergabe in der Arbeitsumgebung. Die Werkstatt kann weder die organisatorische Unabhängigkeit einer Referenz feststellen noch aus einem lokal übereinstimmenden Bestand eine Freigabe für ein Zielsystem ableiten.

Vor der Feldabnahme legt eine zweite Stelle den Sollbestand fest. Bei einem Abbruch dürfen die verbliebenen Deklarationen nicht als vollständiger Umfang gewertet werden. Der Fachbereich prüft Originale, Zielversion und Rücklesung gesondert.

## A2L.07 · Vertraulichkeit von Vollabbildern

Die [Leseprüfung](PARTIAL_IMAGE.md) verarbeitet die ausgewählten Dateien im lokalen Worker. Der Bericht enthält Kennungen, Adressen, Kalibrierwerte und Angaben zur Belegung fremder Bereiche. Auch ohne den Programmcode können diese Informationen vertraulich sein. Originale, Segmentkarte und Bericht verbleiben im vereinbarten Arbeitsbereich.

Für BIN erfasst die Karte alle gelieferten Dateibereiche mit Prüfsummen. Auch kurze Blöcke und ihre Prüfsummen können Inhalte erkennbar machen. Der exportierte Bericht enthält die Dateipositionen und die Prüfsumme der Karte. Die einzelnen Blockprüfsummen verbleiben in der Karte. Die Prüfung umfasst nur die zugeordneten Bytes und macht keine Aussage zu unbelegten Adressen.

Die zuständige Stelle bestätigt vorab Zielkennung, Basis und Kartenprüfsumme. Eine passende Kennung kann in unterschiedlichen Dateien vorkommen. Für Aussagen über den vollständigen Firmwarestand sind zusätzliche, unabhängige Herkunfts- und Integritätsnachweise erforderlich.

## E7.2c · Grenzen der Gegenprüfung

Die [Gegenprüfung](INDEPENDENT_REVIEW.md) dient dem technischen Vergleich eines begrenzten Dateiprofils. Der Zweitbefund enthält Zelladressen, physikalische Werte, Rollenkennungen, Zeitangaben, Revisionen und Fahrzeugbezüge. Auch ein Abweichungsbericht kann vertrauliche Messwerte offenlegen. Eingaben und unverschlüsselte Berichte nur im genehmigten Empfängerkreis verwenden.

Die getrennte Implementierung ist am synthetischen Beispiel nachprüfbar. Ein passender Skriptprüfwert bescheinigt weder die tatsächliche Ausführung noch die Unabhängigkeit der Beteiligten. Die verantwortliche Fachstelle muss beides und die Herkunft der Referenz außerhalb der Anwendung absichern. Eine Übereinstimmung erteilt keine Freigabe und schließt keine Werkzeugqualifizierung ab.

## E7.2b · Weitergabe und zeitliche Gültigkeit

Ein [portables Paket](EVIDENCE_PACKAGE.md) enthält nur zugelassene Belege und Originale im Klartext. Vor dem Versand müssen die Verantwortlichen den tatsächlichen Inhalt einschließlich eingebetteter Kommentare und die Empfänger prüfen. Die getrennt gehaltene Vereinbarung bestimmt den Sollbestand. Der Empfängername ist eine Zuordnung und erzwingt keine Zugriffskontrolle.

Die historische Wiederholung belegt eine Entscheidung zum damaligen Stichtag. Eine spätere Mitteilung sperrt die Wiederverwendung des benannten Berichts im geprüften Umfang. Der Betreiber muss die Aktualität der Mitteilungen, die Herkunft der Referenzen und die Identitäten der Beteiligten eigenständig bestätigen. Die Software erteilt keine Fahrzeugfreigabe.

## E7.2a · Falsche Zuordnung gleichnamiger Berichte

Zwei gültige Prüfberichte mit demselben Namen können unterschiedliche Fahrzeuge betreffen. Der [projektübergreifende Prüfplan](EVIDENCE_PLAN.md) bindet jede Quelle an Projekt, Inhalt, Version und unmittelbaren Vorgänger. Bei einem Widerspruch unterbleibt die Anzeige der gesamten Kette. Der Export enthält zuordenbare Prüfsummen und ist entsprechend zu behandeln.

Das Ergebnis gilt für den vereinbarten Bestand und den angegebenen Stichtag. Wer die Zuordnung prüft, muss Herkunft und Vollständigkeit des Plans sowie die Gültigkeit der Freigaben separat bestätigen. Spätere Widerrufe und Identitäten werden in diesem Profil nicht abgefragt. Für die feste Widerrufsprobe bleibt [CR-291](CHANGE_TRACE.md) verfügbar.

## E7.1c · Grenzen des Gesamtbefunds

Der [Korpusvergleich](READBACK_CORPUS.md) liest Einzelpläne und Originale lokal. Im Bericht stehen nur Profil, Positionen, Status, Fehlerfelder und Zähler. Die Zuordnung zu den Versuchsunterlagen sowie die getrennte Verwahrung der Prüfsumme liegen beim Betreiber. Unterschiedliche Dateibytes belegen weder eine unabhängige Herkunft noch die Identität der prüfenden Personen. Ein positives Ergebnis erteilt keine Freigabe und bestätigt keine Werkzeugqualifizierung.

## E7.1b · Vertraulichkeit und Herkunft der Rücklesung

Der [Abgleich](IMAGE_READBACK.md) verarbeitet die ausgewählten Originale lokal. Die auszugebenden Befunde beschränken sich auf Schema, Status, fest definierte Feldnamen, Fehlercodes und Zählwerte. Der detaillierte Vollabbildbericht, die Eingabedateien, Pfade, Kennungen und Prüfsummen verbleiben beim Betreiber. Nur für den veröffentlichten Beispielsatz zeigt die Oberfläche Vergleichswerte.

Der Betreiber muss die separat verwahrte Vorgabe, die Identität und Unabhängigkeit der lesenden Stelle sowie den tatsächlichen Werkzeuglauf belegen. Ein umetikettierter Werkstattbericht wird abgewiesen. Plausible neu erstellte Dokumente allein beweisen die Herkunft nicht. Der Befund erteilt keine Fahrzeugfreigabe.

## E7.1a · Aussagekraft einer Rücklesung

Ein korrekter Anzeigewert kann am falschen Betriebspunkt stehen. Die [lokale Vorprüfung](TOOL_READBACK.md) verbindet deshalb Rohwerte, Adressen, Achsen und Prozessdaten mit einem vor dem Versuch festgelegten Prüfplan. Ein unvollständiges Belegpaar oder ein abweichender Vergleich stoppt die technische Prüfung. Der Bericht kann keine Änderung oder Freigabe auslösen.

Der Betreiber muss die Herkunft der Eingaben, die Trennung der beteiligten Personen und den Originalexport aus dem vereinbarten Werkzeug belegen. Die Prüfung von Kennungen und Prüfsummen allein weist diese Sachverhalte nicht nach. Auch ein widerspruchsfreier Dateisatz lässt die Feldabnahme offen.

## E4 · Verantwortung beim Dateiaustausch

Das [lokale Austauschprofil](EXCHANGE_PROFILE.md) umfasst synthetisch geprüfte Achsen, tabellarische Texte, SEC-CDFX/1 und Arbeitskopien für Intel HEX und S-Record. Die Eingabe von Texten darf einen numerischen Code nur bei eindeutiger Zuordnung setzen. Gemeinsame Achsen mit nicht steigenden Stützstellen sperren die Freigabe. Die empfangende Stelle muss die konkrete Quelle, das Ziel und die Bedeutung aller Metadaten unabhängig prüfen.

CDFX enthält Werte und potenziell vertrauliche Attribute. Die Anwendung lädt die Dateien nicht zu einem Dienst hoch. Arbeitskopien enthalten auch die fremden Firmwarebytes des Originals. Ihr Schutzbedarf entspricht mindestens dem des Originals. Der Pilot muss die Abdeckung durch zusätzliche Integritätsprüfungen außerhalb der Anwendung klären und bei Unsicherheit abbrechen. Die lokale Bestätigung ist keine technische Signaturprüfung und keine Identitätsbestätigung.

## E4.5 · Schulungsmaterial und Auslieferung

Die [Videoanleitung](demos/README.md) verwendet synthetische Beispiele. Der Produktionsbuild enthält vier optionale WebM-Dateien. Die browserseitige Anleitung liest den lokalen Kapiteldatensatz ohne Projektsitzung. FFmpeg und ffprobe sind externe Werkzeuge zur Neuerstellung der Filme und gehören nicht zur Laufzeit des Produkts oder zur npm-SBOM. Ein erneuter Schnitt kann andere Zeitstempel, UUIDs und Prüfsummen enthalten.

Die [Community-Lizenz](../LICENSE) und [kommerziellen Voraussetzungen](../COMMERCIAL.md) gelten im jeweils beschriebenen Umfang. Die proprietären Dienste E6–E8 sind geplant und fehlen in der öffentlichen Fassung. Die Schulung illustriert lokal simulierte Rollen. Die Erprobung mit Fachanwendern sowie die projektbezogene Bewertung der Werkzeugeignung bleiben offen.

## E5 · Aufsicht über Serienänderungen

Die Prüfstelle legt Zuständigkeit, physikalische Grenzen, Geltungsbereich, Ausnahmen und Gültigkeit fest. Vor einer Sammeländerung prüft die schreibberechtigte Person alle Seiten, bestätigt die Ziele und begründet den Schritt. Der Abruf der Seiten belegt keine inhaltliche Prüfung. Eine einzelne Sperre stoppt die Buchung. Die statistischen Hinweise im [Beispiel mit 200 Varianten](VARIANT_SERIES.md) zeigen absichtlich einen Fehlalarm und einen übersehenen Verstoß. Das Quartilsverfahren lernt kein Modell und erteilt keine Freigabe.

Bei aktivierter Berichtspflicht ist ein passender bestandener Lauf nötig. Die lokale Uhr, die Auswahl einer Rolle und eine separat eingegebene Prüfsumme sind keine unabhängig belegte Identität oder Zeitquelle. Das Projekt enthält den vollständigen Bericht, das Fahrzeugmanifest unter anderem die Zusammenfassung. Vor Weitergabe sind Inhalt, Zugriffsrechte und Aufbewahrung zu prüfen. Die lokale Erprobung deckt weder die Qualifikation des Prüfstands noch die fachliche Zulassung einer Fahrzeugserie ab.

## E6 · Beispielnachrichten und Betreiberverantwortung

Die [zweisprachige Referenz](ENTERPRISE_CONTRACT.md) stellt festgelegte synthetische Nachrichten dar. Sie nimmt keine Zugangsdaten entgegen und greift auf keine Arbeitsprojekte zu. Die Einstellung der Oberflächensprache wird wie in der Werkstatt im Browser gespeichert. Für den Download steht das öffentliche OpenAPI-Dokument ohne Kundendaten bereit.

Die erfolgreiche Beispielantwort setzt ein positives externes Prüfergebnis voraus. In der öffentlichen Anwendung existiert keine verifizierte Identität und keine Signaturausstellung. Im Betreiberumfeld sind Zuständigkeit für Originalbelege, Zugriff, Widerruf, Aufbewahrung, Löschung und Wiederherstellung festzulegen. Auch Prüfprotokolle mit Identitäts-, Projekt- oder Build-Kennungen bleiben in diesem geschützten Bereich.

Für [Antwortfolgen](ENTERPRISE_CONFORMANCE.md) stehen ein Referenzlauf und sechs veränderte Fälle bereit. Der Browser verarbeitet nur die eingebauten Beispiele und erlaubt deren Download. Der lokale Dateiprüfer gibt bei Abweichungen die Position und feste Fehlerbezeichnungen aus. In der öffentlichen Umgebung dürfen ausschließlich synthetische Testdaten verwendet werden. Die Aussage beschränkt sich auf die Vereinbarkeit der Antworten mit dem vorgegebenen Ablauf. Betreiberprotokoll, tatsächlicher Datenbankzustand und Signaturprüfung erfordern eigene Gegenproben.

Die [Wiederanlaufprüfung](ENTERPRISE_RECOVERY.md) arbeitet mit getrennten synthetischen Antworten und Zustandsauszügen. Die beiden Downloads enthalten die ausgewählten Beispiele. Weder Produktionsdaten noch lokale Projektsicherungen sind als Eingabe dieses Profils vorgesehen. Die Prüfung umfasst vier festgelegte Zeitpunkte. Sie erlaubt keine Aussage über den Zeitraum zwischen den Aufnahmen, die Herkunft eines Auszugs oder die erreichbare Wiederherstellungszeit. Für die operative Abnahme sind ein unabhängiges Betreiberjournal und ein dokumentierter Rücksicherungsversuch erforderlich.

## E7 · Prüfen von ALM-Meldungen

Der [Ereignisvertrag](ALM_EVENTS.md) dient der lokalen Erprobung von Wiederholungen, Quellversionen und Rückverweisen mit synthetischen Vorgängen. Browser und CLI unterscheiden die ursprüngliche Bestätigung vom aktuellen Bearbeitungsstand. Die Beispielentscheidung bleibt an den historischen Import gebunden. Der Status „Geprüft“ bezeichnet nur den ALM-Vorgang. Kein Benutzer erhält durch die Ansicht Rechte in einem Projekt oder Zielsystem.

Der Browser bietet den gewählten Verlauf und sein Schema zum Download an. Die CLI liest eine lokale Beispieldatei und meldet Zähler, erste Fehlerposition und festgelegte Diagnosefelder. Die Herkunft der Ereignisse, ihre Speicherung über Systemausfälle hinweg und die Eignung realer Adapter erfordern eigene Nachweise im Betreiberumfeld. Zugangsdaten und Produktionsereignisse gehören nicht in die öffentliche Prüfung.

## E7 · Austausch von Kalibrierdaten

Die [zweisprachige Kennfeldansicht](EXCHANGE_ROUNDTRIP.md) stellt eine CDFX-Übergabe einem separat beschriebenen synthetischen Rückimport gegenüber. Fachanwender können elf Zellen mit ihrem Rohwert, ihrer Skalierung und der zugehörigen Bedeutung vergleichen. Zuordnung, CDFX und Rückmeldung lassen sich getrennt speichern. Die beiden angezeigten SHA-256-Werte dienen dem späteren Abgleich der übergebenen und zurückgemeldeten Dateien.

Die lokalen Gegenproben behandeln unter anderem vertauschte Achsen, geänderte Texttabellen und einen geänderten Code bei gleichem Anzeigetext. Die Dateiprüfung bestätigt weder die Herkunft einer Beobachtung noch den Betrieb in einem konkreten Zielsystem. Die produktive Übernahme erfordert eine freigegebene Werkzeug- und Versionszuordnung, eine unabhängige Erfassung der Rückwerte und die Bewertung festgestellter Abweichungen. Die Beispiele enthalten keine Betreiber- oder Fahrzeugdaten.

## E7 · Prüfung eines synthetischen Nachweisindex

Der [Index](QUALIFICATION_EVIDENCE.md) bindet im Profil `orion-evidence/1` einen Werkzeugtest und vier fahrzeugbezogene Nachweise. Die Ansicht zeigt die Folgen eines nachträglichen Widerrufs bei unveränderten Indexbytes. Sie prüft keine externen Signaturen und fragt keinen Widerrufsdienst ab. Das Ergebnis bewertet weder einen realen Fahrzeugeinsatz noch die Eignung des Werkzeugs für einen sicherheitsrelevanten Prozess.

Für den [Pilotversuch](OEM_PILOT.md) sind Originale, freigegebene Konfiguration, projektspezifische Fehlerwirkungsanalyse und die unabhängige Bewertung getrennt zu dokumentieren. Eine vollständige Zuordnung im Beispiel ersetzt diese Schritte nicht.

## E7 · Änderungsauftrag und Fahrzeugstände

Der [Referenzfall OrionCold](CHANGE_TRACE.md) verbindet einen synthetischen Auftrag mit zwei Kalibrierständen und drei Fahrzeugzuordnungen. Die Auswertung zeigt die auftragsgebundene Differenz, die historische Prüfentscheidung und den Umfang einer erneuten Prüfung nach Widerruf eines Berichts. Die getrennte Vorgabe legt den Widerruf fest. Es gibt keine laufende Überwachung externer Belege.

Der Build verweist auf ein nicht ausführbares Textbeispiel. Werkzeugaustausch, Prüfstand, Personen und Entscheidung sind synthetisch. Die gemeinsame Datenbasis gestattet eine fachliche Gegenprobe der Zuordnung. Herkunft, Berechtigung und tatsächliche Ausführung im Zielsystem sind durch den Betreiber gesondert nachzuweisen. Das Beispiel berechtigt zu keiner Fahrzeugaktion.

## E7 · Übungsprotokoll für zwei Teams

Die [zwölf Kurzfälle](PILOT_CASES.md) sind synthetisches Schulungsmaterial. Nur einen frei gewählten Versuchscode ohne Personen- oder Kundenbezug verwenden. Der Browser speichert Team, Versuchscode, Fallbeginn und abgeschlossene Einträge im Tab. Nach dem Download löscht **Zur Startseite** den Zwischenstand. Heruntergeladene Teamdateien und Berichte bleiben bis zur gesonderten Löschung auf dem Gerät. Sie enthalten Antworten, Bearbeitungsdauer, Aufwand und gegebenenfalls Abbruchgründe. Die Anwendung überträgt diese Angaben an keinen Auswertungsdienst.

Die Prüfung erkennt widersprüchliche Dateien. Sie verifiziert weder die Identität des Teams noch die Herkunft oder Unveränderlichkeit der Zeitangaben. Der Bericht mit `purpose: training-only` begründet keine Eignungsbewertung von Personen, Werkzeugqualifikation oder Serienfreigabe. Unabhängige Messungen und die Aufbewahrung echter Nachweise sind im [Betreiberpilot](OEM_PILOT.md) zu vereinbaren.

## E7 · Unterlagen für die Werkzeugbewertung

Die [Qualifizierungsvorlagen](QUALIFICATION_KIT.md) beschränken sich auf einen lesenden, synthetischen Einsatz. Sie verbinden Einsatzgrenze, Fehlerwirkungen, Prüfvorgaben und Ergebnisse für `CR-291`. Die Anwendung vergleicht Einträge und Wiederholung und kontrolliert, ob Erläuterungen vorhanden sind. Die inhaltliche Bewertung der Erläuterungen und die unabhängige Qualifizierungsentscheidung sind offene Aufgaben beim Betreiber.

Freitexte, auch die jeweils andere Sprachfassung, sind Teil der heruntergeladenen Paketdatei. Nur synthetische Einträge verwenden. Die Seite legt keine Projektkopie an. Der Entwurf endet mit dem Schließen oder Neuladen des Tabs. Gespeicherte Pakete und Berichte bleiben auf dem Gerät. Wer sie weitergibt, prüft vorab die Inhalte beider Sprachen. Die Prüfsummen erlauben einen Vergleich gegen bekannte Daten. Sie bestätigen keine Identität oder Unterschrift.

## E8 · Abnahmebogen für die Pilotübergabe

Die [lokale Übung](PILOT_HANDOFF.md) verwendet synthetische Zuständigkeiten und einen festen Belegkatalog. Die abgebildeten Zeitspannen, Rechte und Rückgabevorgänge gelten nur innerhalb der Übung. Die Oberfläche erfasst keine Unterschriften und führt keine Rücksicherung, Lizenzvergabe, Übertragung an einen Betreiber oder Löschung von Systemdaten aus.

Nur Beispieldaten verwenden. Geöffnete JSON-Dateien können eigene Bezeichner enthalten. Die Prüfung erfolgt lokal und ein gespeicherter Bogen enthält die Eingabedaten. Bereits heruntergeladene Dateien bleiben außerhalb des Tabs. Entwurf vor dem Neuladen sichern. Die Prüfung im konkreten Betreiberumfeld mit Datenrechten, Zeitvorgaben, Originalbelegen und unabhängiger Entscheidung ist weiterhin ausstehend.

## E8 · Rückgabe und erneute Prüfung

Das [Pilotarchiv](PILOT_ARCHIVE.md) enthält zwölf lesbare Texte einschließlich des ausgewählten Bogens und seiner Auswertung. Nur synthetische Eingaben verwenden. Die Dateien werden lokal verglichen. Das Speichern erzeugt unverschlüsselte Kopien außerhalb der Anwendung. Die Anwendung versendet die Rückgabe nicht und löscht keine Kopien.

Ein zweites Browserprofil kann den Befund wiederholen. Beide Sitzungen verwenden dieselbe fachliche Implementierung. Der separate Prüfwert ermöglicht einen Vergleich mit einer zuvor festgelegten Datei. Die Herkunft dieses Werts, die Identität des Absenders und eine tatsächliche Empfangsbestätigung sind außerhalb der Übung zu prüfen. Für eine gesperrte Übergabe bleibt der Grund im rekonstruierten Bericht erhalten.

## E8 · Synthetische Betriebsprobe

Die [Rücknahmeübung](PILOT_RUNBOOK.md) liest sechs vorgegebene Ereignisse und ein eingebettetes Archiv. Der Browser akzeptiert ausschließlich die reproduzierbaren Beispieldateien dieser Version. Der Regler verändert eine synthetische Zeitangabe. Die Anzeige veranlasst keine Änderung an der installierten Anwendung, dem Projektspeicher oder einem Steuergerät.

Eine Wiederholung bestätigt nur die Konsistenz des Beispiels. Die angegebenen Rollen sind Funktionsbezeichnungen. Authentisierte Entscheidungen, vertragliche Fristen, Überwachung und Messwerte einer Betreiberumgebung erfordern gesonderte Nachweise.

## UX.01 · Orientierung in der lokalen Werkstatt

Der [Arbeitsplatz](WORKSPACE.md) zeigt Projekt, Variante und Steuergerät an. Statuszahlen und Aufgaben beziehen sich auf das aktive Projekt. Demonstrationen und Vertragsprüfungen öffnen im selben Tab. Die Werkstatt bleibt währenddessen ausgeblendet. Der Winterversuch verwendet einen separaten Worker. Ein Beispielbefund erteilt keine fachliche Freigabe. Die lokale Rollenwahl und die Verantwortung für eine externe Sicherung bleiben unverändert.

Der Browser kann unter `SolveEtCalibra.lastArea.v1.<Projektkennung>` den Namen des zuletzt gewählten Bereichs speichern. Eingaben im Editor sind davon ausgenommen. Ungespeicherte Eingaben können beim Neuladen, Schließen oder Kontextwechsel verloren gehen. Die [lokalen Prüfungen](VALIDATION.md) decken ausgewählte Tastaturwege und Bildschirmbreiten ab. Eine vollständige Bewertung der Barrierefreiheit und eine unabhängige Abnahme durch Fachanwender stehen aus.

## UX.02 · Grenzen der Suche

Die [Suche](WORKSPACE.md#werkstatt-durchsuchen) arbeitet im lokalen Browser. Parameter stammen aus der aktiven Variante. Aufträge und Journalbelege können sich auf andere Varianten desselben Projekts beziehen. Weitere Projekte erscheinen mit ihren Katalogdaten. Ein Treffer bestätigt weder die Verfügbarkeit einer Projektdatei noch die Gültigkeit einer Freigabe. Ein historischer Bericht und sein späterer Widerruf sind getrennte Ereignisse.

Die Anwendung schreibt Suchtext und Suchverlauf weder in die Projektdatei noch in die URL oder einen dauerhaften Suchindex. Das Öffnen eines anderen Projekts erfolgt in einem separaten Tab unter der lokalen Projektadresse. Suchergebnisse können vertrauliche Kennungen enthalten. Bei einer Vorführung sind die sichtbaren Projektdaten entsprechend zu berücksichtigen. Aus einem erfolgreichen Tastaturtest folgt keine Bewertung der gesamten Anwendung nach WCAG.

## UX.03 · Zugänglichkeit im lokalen Betrieb

Die Bedienung von Arbeitsplatz, Suche, ausgewähltem Parameter und Werkstattdialogen wurde mit synthetischen Daten in Chromium geprüft. Die Anwendung berücksichtigt reduzierte Bewegung und erzwungene Systemfarben. Bereichsverletzungen werden als Text und am Feld kenntlich. Fokus und Statusansagen verändern weder die Kalibrierung noch die fachlichen Freigabekriterien.

Das [Prüfprotokoll](ACCESSIBILITY.md) unterscheidet automatisierte Regelprüfungen, Tastatur- und Sichtkontrolle, manuell ausgewertete virtuelle Sprachausgabe und die noch ausstehende native Prüfung. WCAG 2.2 AA bleibt ein Entwicklungsziel. Für Aussagen über eine bestimmte Arbeitsumgebung sind reale Hilfstechnologien, Browserzoom und die dort genutzten Abläufe gesondert zu prüfen.

## UX.04 · Geltungsbereich der geführten Übung

Die [Übung zu CR-291](GUIDED_TRACE.md) verarbeitet ausschließlich mitgelieferte Beispieldaten. Die Übung liest keine Datenbank eines lokalen Projekts. Ihre Adresse kann Sprache, Schritt, Fahrzeug, Belegwahl und Rücksprungziel enthalten. Die Werkstatt speichert die Sprache wie bei den übrigen Ansichten. Ein ausdrücklich angeforderter Download enthält die ausgewählte synthetische Originaldatei.

Archiv und Prüfwert werden zusammen ausgeliefert. Die Prüfung belegt Konsistenz und Wiederholbarkeit für diese Auslieferung. Sie bestätigt weder eine unabhängige Herkunft noch eine Identität. Die Anzeige trennt die frühere Entscheidung vom späteren Widerruf und lässt den Prüfbedarf von B und C offen. Der Ablauf erteilt keine Betriebsfreigabe. Die Grenzen der [Zugänglichkeitsprüfung](ACCESSIBILITY.md) gelten auch hier.

## UX.05 · Schulungsmedien und lokale Kopien

Das [Lernzentrum](LEARNING_CENTRE.md) zeigt sechs synthetische Übungen mit englischer und vier Kurzvideos mit deutscher Oberfläche. Kapitel und Untertitel sind auf Deutsch und Englisch verfügbar. Für die Aufnahmen verwendet der Recorder frische Browserkontexte. Der Aufruf der Lernseite liest keine lokalen Kalibrierdaten. Die Adresse kann Sprache, Folge und Kapitel enthalten. Die Sprachwahl folgt der vorhandenen lokalen Einstellung.

Beim bewussten Abruf eines Videos kann der ausliefernde Host die angeforderte Datei erkennen. Es gibt keinen externen Videoplayer und keine Lernstandsübermittlung. **Offline speichern** nutzt den Speicher des Browsers. **Offline-Kopie löschen** entfernt dort nur die ausgewählte Folge. Exportierte WebM- und VTT-Dateien müssen separat verwaltet werden. Auf gemeinsam genutzten Geräten können andere Personen im selben Browserprofil die Kopien sehen.

Die gemeinsam ausgelieferten Prüfwerte erkennen Abweichungen zur jeweiligen Aufnahme. Sie beglaubigen weder die Herkunft der Beispieldaten noch den Abschluss einer Schulung. Das Beobachtungsprotokoll der Erstnutzung und eine unabhängige fachliche oder betriebliche Freigabe bleiben getrennte Aufgaben.

## Werkstatt · Begründete Entscheidungen und Vorführdaten

Die lokale Prüfstelle kann eine offene Reviewpflicht für den aktuellen Revisionshash bestätigen oder die Revision mit Begründung ablehnen. Der zweite Weg sperrt alle gleichlautenden Hashes. Erst eine Änderung mit neuer Prüfung eröffnet eine Freigabemöglichkeit. Ein Abschluss auf der Aufgabenliste ist eine eigene Entscheidung. Die lokale Rollenwahl belegt keine Identität. Kommentare sind Teil des Journals und exportierter Berichte. Vor dem Teilen sind sie auf vertrauliche Angaben zu prüfen.

Das erweiterte synthetische Orion GT wird bei einer neuen Installation angelegt oder als eigenes Projekt gespeichert. Eigene Daten bleiben getrennt. Für die neuen Revisionshashes gelten separate [Beispielbelege](INTEGRATION_RULES.md). Projekte mit Ablehnungen benötigen einen Leser mit Unterstützung für das erweiterte Journal und beim SQLite-Import für Formatversion 2.

## UX.06 · Zweck und Grenzen der Erstnutzung

Der [Beobachtungsablauf](FIRST_USE.md) untersucht, ob neue Fachanwender den Widerruf eines synthetischen Prüfstandsberichts verstehen. Die Moderation trägt ihre Beobachtungen selbst ein. Die App erfasst weder Bild noch Ton oder einen Klickverlauf der Testperson. Die Sprachwahl kann im Browser gespeichert werden. Das lokale JSON enthält die freiwillig heruntergeladenen Angaben einschließlich Freitext und Zeitmarken im Klartext. Keine Namen oder Kundeninformationen eintragen. Der Betreiber legt Zugriff, Aufbewahrung und Löschung außerhalb dieses Repositorys fest.

Eine gültige Datei bestätigt die rechnerische Auswertung der angegebenen Sitzungen. Herkunft, Unabhängigkeit der Personen, Wahrheitsgehalt und fachliche Bewertung muss die Moderation separat prüfen. Die fünf Erstnutzungen stehen aus. Das interne Ziel erlaubt keine Aussage zur Serienfreigabe, Werkzeugqualifizierung, Barrierefreiheitskonformität oder Eignung einer Person.

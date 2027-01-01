# Architektur und Vertrauensgrenzen

## Repository- und Lizenzgrenze

| Grenze | Code und Artefakte | Verantwortung |
| --- | --- | --- |
| Öffentlich · Community Edition | `Upgrade92/SolveEtCalibra` unter [AGPL-3.0-only](../LICENSE). E1–E4.5 einschließlich Browser, lokaler Worker, CLI, Tests, Formatprofile, Tour und Recorder. E5 bleibt für rein lokale Serienoperationen hier. | Ein Browserprofil, expliziter Dateiaustausch, synthetische Beispiele. Der statische Build läuft ohne Enterprise-Zugang, Kundendaten oder Servergeheimnisse. |
| Privat · Enterprise | E6–E8 in separaten proprietären Repositories mit eigener CI, Artefaktablage und Zugriffsverwaltung. Multi-User-Dienst, Mandanten-Datenbank, SSO/OIDC, WebAuthn-Prüfung, HSM, Adapter, Betrieb und Pilotlizenzen. | Der Betreiber verantwortet Identitäten, Autorisierung, Schlüssel und unabhängige Freigaben. Auch eine zentrale Ausführung von E5 gehört auf diese Seite. |

Geplanter Übergang sind versionierte Datenverträge und eine dokumentierte REST-API. Öffentlich prüfbar bleiben Schema, synthetische Vertragstests und lokale Exporte. Keine privaten Module, proprietären SDKs, dynamisch nachgeladenen Enterprise-Bundles oder Betreiberzugänge im öffentlichen Abhängigkeitsbaum, in Pages oder den Aufnahmeprofilen. Der Dienst muss jede Berechtigung und jeden Stand selbst prüfen. Lokale Rollen sind keine Identitätsnachweise.

Vor Integration prüfen die Verantwortlichen die Rechte an der konkreten Kombination und die Herkunft aller Beiträge. Bei ungeklärten Rechten bleibt die geschlossene Auslieferung gesperrt. [Lizenzmodell](../COMMERCIAL.md) · [Abnahmebedingungen](PRODUCT_ROADMAP.md)

### Geplante Grenzen für den OEM-Piloten

Der [erste Versuch](OEM_PILOT.md) verarbeitet lesend bereitgestellte Exporte in der Betreiberumgebung. Auftragssystem, PLM, Build-System, Applikationswerkzeug und Prüfstand bleiben für ihre Originale verantwortlich. Der Index referenziert deren konkrete Versionen. Eine separat festgelegte Sollmenge und eine unabhängige Prüfung der Originale begrenzen die Aussage des Index. Echte Belege bleiben privat.

Für den späteren Mehrpersonenbetrieb entscheidet der private Dienst über Berechtigungen und Buchungen. Der Browser hält Entwürfe. Die private Freigabestelle bestätigt den fachlichen Stand, das getrennt verwaltete Archiv belegt die Entscheidung. Der OEM-Signaturdienst verarbeitet nur autorisierte Abbilder. Ein lokal gekoppelter Prüfstandsdienst bekommt eigene Rechte je Gerät und Funktion. Keine dieser Befugnisse folgt aus einem Ticketstatus, einer lokalen Rolle oder einem bestandenen Dateivergleich.

## C4 · Systemkontext

```mermaid
flowchart TB
  people["Pilot · Engineer · Prüfstelle · Administration"]
  app["SolveEtCalibra im lokalen Browser"]
  files["Arbeitsplatz mit A2L, HEX und S-Record"]
  evidence["Extern verwaltetes Nachweisarchiv"]
  host["GitHub Pages oder statischer HTTPS-Host"]
  people -->|bedienen| app
  files -->|explizite Auswahl| app
  app -->|Export mit SHA-256| files
  files -->|kontrollierte Übergabe| evidence
  host -->|nur Programmdateien| app
```

Jeder Werkstatt-Tab bindet genau ein lokales Projekt mit mehreren xCUs. Mehrere Projekte können im selben Profil gleichzeitig geöffnet sein. Eine Projektkopie lässt sich als Snapshot austauschen. Der Empfänger prüft die Herkunft separat. Es gibt keine zentrale Identität, Synchronisation oder Verbindung zum Fahrzeug. Die vier lokalen Rollen sind Prozesssimulationen innerhalb eines vertrauenswürdigen Browserprofils. Eine unabhängige Freigabe erfordert einen externen Identitäts- und Signaturnachweis.

## C4 · Container und Komponenten

```mermaid
flowchart TD
  shell["React 19 · TypeScript · Tailwind"] -->|Commands und Abfragen| engine["Modul-Worker · Domäne und Replay"]
  engine -->|Parsen und Prüfen| format["A2L · HEX · S19 · Statistik"]
  engine -->|Teilbereiche| pool["Merge-Worker"]
  engine -->|gebundene Parameter| db["SQLite WASM · sql.js"]
  db -->|konsistentes Abbild| files["OPFS"]
  db -->|Fallback| idb["IndexedDB"]
  sw["Service Worker · versionierte statische Dateien"] --> shell
```

Vite baut mit relativen Asset-URLs. HTTPS oder localhost für Web Crypto, persistente Dateien, Worker und Cache. Beim Erststart lädt der Browser das Programm. Ein Service Worker hält den gebauten Stand unter dem Projektpfad offline bereit. Keine Projektdaten im HTTP-Cache. Andere Anwendungen derselben Origin können grundsätzlich auf Origin-Speicher zugreifen. Für vertrauliche Daten eigene isolierte Origin verwenden.

## Persistenzvertrag

Die DDL unten entspricht [Version 2](../src/schema.sql). Ohne Ablehnung verwenden Lesen und Schreiben weiterhin die [kanonische Version 1](../src/schema-v1.sql). Erst die erste Ablehnung benötigt Version 2 und den um `reject` erweiterten Index `decision`. Beim Einlesen muss die DDL zur Versionsnummer passen. Danach rekonstruiert der Worker das Projekt aus dem Journal und verlangt ein bytegleiches SQLite-Abbild. Eine manipulierte Tabellenzeile, ein unpassender Versionswechsel oder eine unzulässige Entscheidung führen zum Abbruch. Ältere Clients können Projekte mit Ablehnungen nicht lesen.

`approve` und `reject` sind Entscheidungen der Prüfstelle für eine offene, bislang unentschiedene Revision. Der physische Stand bleibt gleich. Die Projektion `rejections` verweist je Revisionshash auf das Ereignis mit Zeitpunkt und Begründung. Ein abgelehnter Hash ist für alle Varianten gesperrt. Folgerevisionen erben die Pflicht zur erneuten Prüfung. Die CLI kennzeichnet die Sperre mit `rejected: true` und gibt den Kommentar nicht aus.

Jeder Snapshot bildet ein Projekt ab. Ein nummeriertes Journal enthält vollständige, typgeprüfte Kommandos, Benutzerkennung, Zeitpunkt, Begründung, Warnung und Vorgänger. Die Projektionen dienen Abfragen und sind aus dem Journal reproduzierbar. Die Hashfolge ordnet auch Operationen über xCU-Grenzen hinweg. Ein fachlicher Vorgänger verweist zusätzlich auf die konkrete Basisrevision. Das Schema steht nur beim Anlegen oder Wechsel im Kommando. Eine Delta-Revision persistiert nur die veränderten Rohwerte. Der effektive Stand wird für die Anzeige aufgelöst.

```mermaid
erDiagram
  actor ||--o{ journal : initiates
  journal ||--o| revision : creates
  variant ||--o{ revision : owns
  revision o|--o{ revision : parent
  revision ||--o{ patch : changes
  revision ||--o{ decision : reviewed
  journal ||--o| decision : records
  vehicle ||--|{ member : contains
  revision ||--o{ member : pins
```

```sql
PRAGMA foreign_keys=ON;
PRAGMA user_version=2;
CREATE TABLE actor(id TEXT PRIMARY KEY, role TEXT NOT NULL) STRICT;
CREATE TABLE journal(seq INTEGER PRIMARY KEY, hash TEXT UNIQUE NOT NULL, actor TEXT NOT NULL REFERENCES actor(id), body TEXT NOT NULL, warning INTEGER NOT NULL CHECK(warning IN (0,1))) STRICT;
CREATE TABLE variant(id TEXT PRIMARY KEY, xcu TEXT NOT NULL, base TEXT REFERENCES revision(hash)) STRICT;
CREATE TABLE revision(hash TEXT PRIMARY KEY REFERENCES journal(hash), variant TEXT NOT NULL REFERENCES variant(id), parent TEXT REFERENCES revision(hash), schema_id TEXT NOT NULL REFERENCES journal(hash)) STRICT;
CREATE TABLE patch(rev TEXT REFERENCES revision(hash), parameter TEXT, raw REAL NOT NULL, PRIMARY KEY(rev,parameter)) STRICT;
CREATE TABLE decision(id TEXT PRIMARY KEY REFERENCES journal(hash), rev TEXT NOT NULL REFERENCES revision(hash), kind TEXT NOT NULL CHECK(kind IN ('approve','reject','release'))) STRICT;
CREATE TABLE vehicle(id TEXT PRIMARY KEY, event TEXT NOT NULL REFERENCES journal(hash)) STRICT;
CREATE TABLE member(vehicle TEXT REFERENCES vehicle(id), xcu TEXT, rev TEXT NOT NULL REFERENCES revision(hash), PRIMARY KEY(vehicle,xcu)) STRICT;
CREATE TRIGGER immutable_update BEFORE UPDATE ON journal BEGIN SELECT RAISE(ABORT,'IMMUTABLE'); END;
CREATE TRIGGER immutable_delete BEFORE DELETE ON journal BEGIN SELECT RAISE(ABORT,'IMMUTABLE'); END;
```

Bei Rekonstruktion Projektionen in topologischer Reihenfolge oder mit aufgeschobener FK-Prüfung innerhalb einer Transaktion einfügen. SQL-Aktionen ausschließlich über eigene Statements. Fremde SQLite-Dateien im Worker auf Format, Größe, feste Tabellen und Integrität prüfen, Journal extrahieren, in frischer Datenbank erneut ausführen und Projektionen verifizieren. JSON ist das kanonische Austauschformat. SQLite ist bei gepinnter Engine und identischer Einfügereihenfolge reproduzierbar. Fehler lassen das vorherige Projekt aktiv.

OPFS nutzt vollständige SQLite-Abbilder über austauschbare Dateischreiber. Falls OPFS beim ersten Zugriff fehlt, speichert IndexedDB das Abbild in einer Transaktion. Speicherauswahl persistent festhalten. Speicherfehler melden, keine automatische Rücksetzung bei Korruption. Die Speicherwahl, das Lesen und die Erstanlage liegen unter derselben Web-Lock-Sperre wie spätere Schreibvorgänge. Gleichzeitig startende Tabs lesen dadurch dieselbe Erstanlage. Jeder spätere Schreibvorgang vergleicht den erwarteten Hash mit dem aktuell gespeicherten Abbild. Nach Browserbereinigung ist nur ein gesicherter Export wiederherstellbar.

### Aktualisierung der statischen Anwendung

Der [Build des Service Workers](../scripts/offline.mjs) erzeugt aus Pfaden und Inhalten einen Cache-Namen für den jeweiligen Anwendungspfad. Der Worker fordert alle für die Offline-Installation vorgesehenen Dateien unter Umgehung des lokalen HTTP-Caches an und aktiviert die Ausgabe erst nach erfolgreichem Befüllen des Anwendungscaches. Offene Tabs werden übernommen und bei einem Wechsel der Steuerung benachrichtigt. Sie laden ihre Formulare nicht automatisch neu. Navigationen zur App verwenden das aktuelle HTML. Direkte Abrufe der Lizenztexte erhalten die Textdateien. Für bereits laufende Anwendungen kann der Worker Dateien im Verzeichnis `assets/` zusätzlich in den beiden zuletzt angelegten älteren Caches desselben Geltungsbereichs nachschlagen. Weitere Caches dieses Pfades entfernt er bei der Aktivierung. Diese Ablage enthält nur statische Ressourcen. Projektstände verbleiben im lokalen Projektspeicher. Ein über mehrere Ausgaben offener Tab sollte rechtzeitig gespeichert und neu geladen werden.

### Sprache und Anzeigedaten

Der [Sprachkontext](../src/i18n/index.tsx) umschließt den gesamten React-Baum, auch den isolierten Winterversuch und den Videoplayer. Er wechselt die Anzeigetexte ohne neuen Worker, Projektwechsel oder erneutes Laden. `?lang=de` und `?lang=en` haben Vorrang. Die Werkstatt merkt sich die Wahl unter `SolveEtCalibra.language` in `localStorage`. Bei blockiertem Speicher gilt die Wahl im offenen Tab. Ohne gültige Vorgabe gilt Deutsch. Der Schalter aktualisiert eine vorhandene Sprachangabe und erhält die übrigen URL-Parameter und das Projektfragment.

Der [Textkatalog](../src/i18n/messages.ts) verwendet deutsche Originaltexte als typisierte Schlüssel. Fehlercodes, Menüzustände, Berechtigungen und Rohwerte bleiben bis zur Ausgabe unabhängig von der Sprache. [Auditaktionen](../src/i18n/actions.ts) sind in beiden Sprachen durchsuchbar. Druck und Ansicht verwenden dieselbe Trefferliste. [Beispielnamen](../src/i18n/samples.ts) werden für die mitgelieferten A2L-Quelltexte und im isolierten Versuch angezeigt. Die englischen Lesefassungen der 15 Orion-GT-Notizen sind über den vollständigen Ereignishash zugeordnet. Ein eigener Kommentar mit gleichem Wortlaut bleibt im Original.

Der Sprachkontext ist kein Bestandteil der Worker-Kommandos, der SQLite-Abbilder oder des Journals. Die Exportformate, SHA-256-Eingaben, Parameterkennungen, CLI-Optionen und Exitcodes bleiben gleich. Die [englischen Schritte](../src/i18n/demos.ts) teilen sich Film-ID und Startsekunde mit dem [deutschen Katalog](../src/demos.json). Die WebM-Dateien bleiben unverändert.

### Videoanleitungen und Quellcode

Die [gemeinsame Videoanleitung](../src/learning/LearningCentre.tsx) unterstützt die bisherigen Adressen `?film=01` bis `?film=04` sowie `?learn=01` bis `?learn=06`. Beim Direkteinstieg benötigt sie weder Projektverzeichnis noch SQLite. Die Anleitungen bleiben über das App-Bündel offline lesbar. Erst Wiedergabe oder Speichern fordert die gewählte Aufzeichnung an. [Aufnahme und Prüfung](demos/README.md)

Im Pages-Build verweist **Quellcode** über `GITHUB_SHA` auf die ausgelieferte Revision einschließlich Build-Skripten. Lokale Builds verlinken standardmäßig den öffentlichen Hauptzweig. Für eigene Fassungen vor dem Build `VITE_SOURCE_URL` auf die vollständigen Quellen des konkreten Stands setzen. Die Ausgabe enthält `LICENSE.txt` und `THIRD_PARTY_NOTICES.txt`.

## Lokale Projekte und Wiederanlauf

[projects.ts](../src/projects.ts) trennt die Adresse eines Projekts von den Journalinhalten. Ein Worker bleibt ab der ersten Nachricht an eine Adresse gebunden. Der feste Eintrag `default` bezeichnet das bestehende Stammprojekt. [storage.ts](../src/storage.ts) öffnet weiter `SolveEtCalibra-v1` mit Store `state` und dem bisherigen Schlüssel `mode`. Das Stammprojekt nutzt je nach bisherigem Modus `solve-et-calibra-v1.sqlite` im OPFS oder den IndexedDB-Schlüssel `project`. Die Übernahme liest das Abbild am bisherigen Ort, ohne es neu zu schreiben. Die Web-Lock-Sperre behält ihren Namen für gleichzeitig offene frühere Ausgaben.

Weitere Projekte erhalten eine UUID v4. Die Schlüssel `entry:<id>` und `project:<id>` enthalten den lokalen Verzeichniseintrag und die eigenen SQLite-Bytes. Beide werden in einer IndexedDB-Transaktion per `add` angelegt. Eine solche Transaktion kann Verzeichnis und Abbild gemeinsam zurückrollen, auch wenn das Stammprojekt OPFS verwendet. Die Namensprüfung trimmt und normalisiert nach NFC. Leere Namen, mehr als 80 UTF-16-Codeeinheiten, Steuerzeichen und bei Kleinschreibung schon belegte Namen werden abgewiesen. Die Namensprüfung erfolgt unter derselben Sperre wie die Buchung. Eine Sicherung enthält weiterhin ausschließlich das fachliche Projekt im bestehenden Format. Ein neuer lokaler Name einer Kopie ändert keinen früheren Hash.

[ProjectPanel.tsx](../src/ProjectPanel.tsx) zeigt den gebundenen Eintrag. Neue Tabs erhalten die ID im Fragment `#project=<id>`. Sie gelangt beim Seitenabruf nicht in die HTTP-Anfrage. Ein bestätigter Wechsel ersetzt die Adresse und lädt den Tab neu. Ein isolierter Wechsel des Fragments im laufenden Tab wird zurückgenommen. Auf diese Weise können auch bei identischen Varianten und Endhashes weder Vorschauen noch Entwürfe oder Rollen zwischen Projekten wandern. Ein ungültiges Ziel, eine fehlende Datei bei gesetztem Modus oder ein fehlgeschlagenes Replay führen zum Fehlerbildschirm. Kann der Worker das Verzeichnis noch lesen, bietet er die übrigen Ziele zur expliziten Auswahl an. Die Vorführung öffnet auch im Fehlerfall kein Verzeichnis.

## Worker-Protokoll

Der Client vergibt eine fortlaufende ID. Der Worker verarbeitet die Anfragen nacheinander und antwortet pro ID mit einem Ergebnis oder einem Fehler. Die Nachrichtentypen stehen in [protocol.ts](../src/protocol.ts). [engine.worker.ts](../src/engine.worker.ts) bindet SQLite, Speicher und Merge-Worker an. [session.ts](../src/session.ts) verwaltet die aktive Variante, [projection.ts](../src/projection.ts) liefert die angeforderten Ausschnitte.

| Operation | Eingabe | Ergebnis für die Oberfläche |
| --- | --- | --- |
| `recoverExample` | Nur nach fehlgeschlagenem Start der Werkstatt, lesbarem Verzeichnis und ausdrücklicher Auswahl eines freien lokalen Namens | Neues synthetisches Projekt unter eigener ID, ohne Zugriff zum Schreiben auf die ursprüngliche Datei |
| `recoverProject` | Nach Fehler beim Öffnen des Arbeitsprojekts und lesbarem Verzeichnis, freier lokaler Name und JSON- oder SQLite-Datei | Prüfung und Neuanlage mit eigener ID ohne Überschreiben des beschädigten Standes. Im Beispiel und bei intakter Sitzung gesperrt |
| `projects` | Aktive Variante und erwarteter Endhash | Lokale Adressen und Namen, ohne Projektinhalte |
| `createProject` | Name, erwarteter Stand und Kopie, neues Beispiel oder gültige Importvorschau, bei A2L zusätzlich Administrator, Kommentar, Variante und xCU | Neue Adresse erst nach erfolgreicher Speicherung. Aktive Sitzung bleibt unverändert |
| `open`, `select` | Start mit optionaler Projekt-ID oder Varianten-ID | Lokaler Eintrag, Speicherart, Projektname, Variantenübersicht, Softwarestand, Hashes, Freigabestatus, Zähler, Gruppen und erste Seite |
| `apply` | Akteur, Begründung, typisiertes Kommando und erwarteter Endhash | Aktualisierte Übersicht nach erfolgreichem Speichern |
| `overview` | xCU, Status, Suchbegriff, Position | Zähler der gefilterten Grundmenge und bis zu zwölf Varianten mit Prüfstatus |
| `peers` | Auswahl der Referenzvarianten, Filter, Suchtext und Position | Zahl unterschiedlicher Revisionshashes, Zähler und bis zu zwölf Parameter mit Zielwert, Quartilen, Bereich und Wertung |
| `peerValues` | Referenzvarianten, Parameter und Position | Bis zu zwölf Referenzen mit Revisionshash und Wert oder Ausschlussgrund |
| `revisions` | Variante und Position | Bis zu 30 Revisionen der Vorgängerkette einschließlich der übernommenen Basis |
| `compare` | Zwei Varianten mit optionalen Revisionshashes, Filter, Suchtext und Position | Betroffene Parameter je Kategorie und bis zu 20 Zeilen mit beiden Werten, physikalischer Differenz und Änderungsdetails |
| `compareExport` | Dieselben Vergleichsangaben ohne Position | Alle Treffer als CSV mit Revisionshashes, Dateiname und Prüfsumme |
| `catalogue`, `convert` | Suche, Filter, Sortierung, Position und Auswahl oder ein Rohwert zu einer Kennung | Bis zu acht Zeilen und die Details einer Auswahl oder ein Umrechnungswert. Fehlende Tabellenzuordnung ergibt `null` |
| `history`, `audit`, `warnings` | Position und ggf. Kennung oder Suchtext | Bis zu 40 Einträge pro Abruf |
| `evidence`, `print` | Ereignishash oder Suchtext | Einzelbeleg oder alle gefilterten Belege für den Druck, jeweils ohne A2L-Quelltext |
| `review`, `changes` | Position, bei Migration zusätzlich die Vorschau-ID | Bis zu 50 Befunde oder klassifizierte Schemaänderungen |
| `keys` | Auswahlbereich, Suche und Position | Bis zu 100 Kennungen |
| `components`, `vehicles`, `permissions` | Zugehörige Ansicht | Komponenten mit Kennungen, Fahrzeugzuordnungen oder aktuelle Rechte |
| `tasks` | Rolle, Bereich, Zuständigkeitsfilter, Suchbegriff, Status, Position und optional fokussierte ID | Zähler je Status und bis zu zwölf Aufgaben. Eine im Filter enthaltene ID bestimmt die Ergebnisseite |
| `taskOptions` | Funktionsgruppe der aktiven Variante | Parameterzahl, vollständige Engineer-Berechtigung und nächste freie Aufgaben-ID |
| `taskDetail` | ID, Rolle und Position | Auftrag, Zuständigkeit, aktueller und ggf. eingereichter Stand, mögliche Schritte und bis zu zwölf Verlaufseinträge |
| `templates` | Suche und Position | Bis zu zwölf Vorlagenversionen in umgekehrter Journalreihenfolge mit Quellrevision, Umfang und Gültigkeitsbereich |
| `reviseTemplate` | Name, Version, Vorlagenhash, Gültigkeitsbereich, Akteur und Begründung | Neue Version mit denselben Schlüsseln und den aktuellen Werten der gewählten Quelle |
| `templatePreview` | Name, Version, Rolle, Suche, Filter und Position | Gesamtzähler, Bereichsfehler, Prüfpflicht, Vorschau-ID und bis zu zwölf Wertepaare |
| `confirmTemplate` | Vorschau-ID, Vorlagenhash, Akteur, Begründung, Ziel und erwarteter Endhash | Aktualisierte Übersicht nach erneuter Prüfung und atomarer Speicherung |
| `templateUsage` | Name, Version, Kategorie und Position | Zähler, bis zu zwölf Übernahmen, aktuelle Varianten oder Fahrzeugstände mit je bis zu drei Beispielschlüsseln |
| `templateReport` | Name und Version | Vollständige Zuordnungen für alle drei Kategorien als JSON mit separater Prüfsumme |
| `import` | Lokale Datei und ggf. Modul | Modulauswahl oder Vorschau-ID, Art, Anzahl und ggf. Projektname |
| `importSet` | Hauptpfad, Liste aus relativem Pfad und File, ggf. Modul | Modulauswahl oder Schemavorschau mit ID, Anzahl, Dateihashes, Quellorten und Einbindungsfolge |
| `original` | Index im Dateisatz des aktiven Schemas | Originalbytes, Dateiname ohne Verzeichnisse und geprüfte SHA-256 |
| `confirm`, `discard` | Vorschau-ID und für die Übernahme Aktion und Ziel | Gespeicherte Übersicht oder Bestätigung des Verwerfens |
| `merge` | Quellvariante und Position | Anzahl eindeutiger Werte, Konfliktzahl und bis zu 40 Konflikte. Das Kommando prüft die Entscheidungen erneut |
| `export` | Format | Dateiname, SHA-256 und übertragener ArrayBuffer |

Der Worker prüft bei Leseabfragen den Journal-Endhash und die aktive Variante. Die Oberfläche ordnet jede Antwort der zugehörigen Suche und Auswahl zu. Während einer neuen Abfrage bleiben alte Treffer gesperrt oder werden ausgeblendet. Die Analyse gehört zum aktuellen Stand. Suchindex und Sortierung lassen sich pro unveränderlichem Schema wiederverwenden.

Beim Wechsel innerhalb desselben Projekts hält die Sitzung die Auswertungen der aktiven und der direkt zuvor besuchten Variante. Ein dritter Zweig verdrängt die ältere Auswertung. Nach erfolgreicher Speicherung steht ausschließlich die neu erstellte Auswertung zur Verfügung. Dies gilt auch für Rollenänderungen und Prüfentscheidungen mit unverändertem Revisionshash sowie für das Einlesen eines anderen Projekts. Ein abgelehnter Speichervorgang lässt die bisherige Auswahl und beide Auswertungen unberührt. Die zusätzliche Auswertung benötigt Speicher für die aufgelösten Werte, Historien und Befunde. Sie verweist auf dasselbe unveränderliche Projekt.

Die Projektübersicht berechnet mit [overview.ts](../src/overview.ts) die Sperrgründe aller Varianten. Für gemeinsam genutzte Revisionshashes genügt eine Prüfung. Jede Variante zählt getrennt. Zurückgehalten werden die Zusammenfassungen und der zuletzt angeforderte Vergleich. Das erfolgreiche Speichern verwirft beides. Die aktive Variante wird durch den Vergleich nicht gewechselt.

[differences.ts](../src/differences.ts) prüft pro Seite die Zugehörigkeit eines historischen Standes zur gewählten Abstammungskette. Beide Seiten müssen zur selben xCU gehören. Verglichen wird die sortierte Vereinigung der Parameterschlüssel. Einheiten, Datentyp und Umrechnung müssen kompatibel und beide Werte vorhanden sein, damit B minus A ausgewiesen wird. Änderungen an Adresse, Grenzen, Gruppen, Schutz, Byteordnung und Beschreibung werden gesondert sichtbar. Der Vergleich erfasst die ausgewerteten Parameterdefinitionen und ihre Metadaten. Er ist kein textueller A2L-Diff. Änderungsfilter können sich überschneiden.

[peers.ts](../src/peers.ts) vergleicht jeden Parameter der aktiven Variante mit der expliziten Referenzgruppe. Die Berechnung verwendet pro Durchlauf einen Zahlenpuffer von höchstens 32 MiB und löst die Referenzvarianten der Reihe nach auf. Für größere Datenmengen werden die Zielparameter in mehreren Durchläufen ausgewertet. Das ist eine Grenze für den Zahlenpuffer allein. Der Worker hält die letzte Auswertung der Gruppe für Filter und Seitenwechsel vor und verwirft sie bei erfolgreicher Speicherung. Die Einzelwerte liest er bei Bedarf erneut aus den unveränderlichen Revisionen. Weder Gruppenwahl noch Befunde gehen ins Journal ein.

[taskPolicy.ts](../src/taskPolicy.ts) definiert die zulässigen Aktionen und Zustandsübergänge. Die Projektion im Worker und die Befehlsprüfung verwenden dieselbe Aktionsauswahl. Die Befehle `createTask`, `assignTask` und `taskAction` laufen über `apply`. Sie binden jede Entscheidung an die aktive Variante und schreiben ausschließlich ins Journal. Die Aufgaben entstehen aus dem Replay. Projektstand und Hash des letzten Aufgabenereignisses verhindern die Übernahme veralteter Eingaben. Aufgaben haben einen eigenen Status und ändern keine Berechtigungen oder Freigaben.

[tasks.ts](../src/tasks.ts) sortiert Eskalationen und offene Prüfungen zuerst. „Bei mir“ bezieht sich auf den nächsten Arbeitsschritt der gewählten Rolle. Eine fremde Variante ist im Projektüberblick nur lesbar. Die Oberfläche kann ihre Aktivierung auslösen. Der Wechsel zu den Kalibrierdaten übernimmt die Funktionsgruppe als Filter. Die Rückkehr fokussiert die Aufgabe anhand ihrer ID. Eine nach der Einreichung geänderte Revision sperrt den Abschluss.

Die Projektion der Vorlagen entsteht ausschließlich aus den Ereignissen `template` und den zugehörigen Quellrevisionen. Das erste Anlegen und eine freie Neuauswahl laufen über `apply`. Bei `reviseTemplate` holt der Worker die bestehende Auswahl anhand des Vorlagenhashes. Die Schlüsselliste bleibt dabei im Worker. Das SQL-Schema und das Format der Projektsicherung bleiben auf Version 1. Ein alter Stand ohne Vorlagen ergibt beim Replay eine leere Bibliothek. Für die neuen Ereignisarten ist ein aktualisierter Lesekern erforderlich.

[templates.ts](../src/templates.ts) wertet alle Schlüssel aus und hält nur die zuletzt angeforderte Vorschau für Ziel, Rolle und Vorlagenversion vor. Suche, Filter und Seitengröße beeinflussen die Freigabe zur Übernahme nicht. Eine andere Vorschau, die Variantenwahl oder erfolgreiches Speichern entwerten die Vorschau-ID. Die Oberfläche übergibt bei der Bestätigung weder Rohwerte noch Prüfergebnisse. Die Sitzung blockiert den direkten Aufruf von `applyTemplate` über `apply`. Die Domäne prüft bei Bestätigung und Replay dieselben fachlichen Voraussetzungen.

[templateTrace.ts](../src/templateTrace.ts) verfolgt die tatsächlich geschriebenen Schlüssel in Journalreihenfolge. Verzweigungen teilen die Herkunft bis zur ersten Änderung. Für Fahrzeuge gilt der damalige Variantenname zusammen mit dem gebündelten Revisionshash, auch bei gemeinsamem Datenstand. Die Sitzung speichert die letzte Auswertung bis zur nächsten erfolgreichen Speicherung. Der vollständige Bericht wird bei Bedarf neu berechnet. Die JSON-Datei ist auf 64 MiB begrenzt. Sie enthält Schlüssel und Verweise auf Ereignisse, aber keinen A2L-Quelltext.

Das eigenständige [Prüfkommando](../scripts/check-project.mjs) liest höchstens 64 MiB JSON und prüft das Journal mit derselben Replay-Funktion wie der Browser. Es lädt den Prüfkern aus dem Repository mit deaktivierter Vite-Projektkonfiguration. Lokal verarbeitete Projektdateien sind ausschließlich Eingabedaten. Die Statusberechnung ist mit der Projektübersicht geteilt. Die [Aufruf- und Rückgabekonventionen](../README.md) unterscheiden ungültige Daten von einem fehlgeschlagenen fachlichen Prüfkriterium.

Eine Sitzung hält höchstens eine offene Importvorschau. Ein neuer Importversuch, ein Variantenwechsel oder das erfolgreiche Speichern verwerfen sie. Eine verspätete Abbruchnachricht kann nur die passende Vorschau entfernen. Bei A2L-Vorschauen bindet die Domäne die ausgewählte Quelle und das daraus erzeugte Schema an dieselbe Vorschau. Die Bestätigung übergibt Aktion und Ziel. Nur der Worker hat Zugriff auf die vorbereitete Datenstruktur. Dieselbe Befehlsprüfung gilt für die direkte Anwendung und die Übernahme einer Vorschau. Bei einer Migration entsteht der Schemavergleich erst auf Anforderung oder bei der Übernahme. Das Ergebnis wird für dieselbe unveränderliche Ausgangsstruktur wiederverwendet. Im Journal steht weiterhin die Quelle, aus der das Schema beim Replay neu aufgebaut wird.

Die Oberfläche legt neue A2L-Projekte separat an. Eine Sicherung wird standardmäßig unter einer neuen ID wiederhergestellt. Nur eine ausdrücklich gewählte und bestätigte Ersetzung darf das aktive Journal austauschen. Bei einem Speicherfehler bleibt der vorherige Stand aktiv. Nach einem Worker-Abbruch lädt ein Neustart den letzten persistenten Stand.

Der Domänen-Worker führt auch die Statistik aus. Für große Merges gehen disjunkte lexikografisch sortierte Schlüsselbereiche an bis zu vier Worker. Die Zusammensetzung folgt der Bereichsfolge. Keine Zeit- oder Zufallsdaten als implizite Eingaben der Domäne. Eine Grenze für Bytes, Blocktiefe und Anzahl Parameter schützt den Speicher. 16,7 ms pro Frame sind ein Messziel auf definierter Referenzhardware.

## Reifegrad und Freigabe

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> COMMITTED: gültige Änderung und Kommentar
  COMMITTED --> REVIEW_REQUIRED: offener CB-Hinweis
  REVIEW_REQUIRED --> APPROVED: Prüfstelle bestätigt
  REVIEW_REQUIRED --> REJECTED: Prüfstelle lehnt mit Begründung ab
  REJECTED --> [*]
  COMMITTED --> RELEASED: Pilot und Prüfung bestanden
  APPROVED --> RELEASED: Pilot und Prüfung bestanden
  RELEASED --> [*]
```

Die Zustände beziehen sich auf einen einzelnen Hash. Von einem abgelehnten Stand aus erzeugt eine Korrektur einen neuen Hash mit eigener Prüfpflicht. DRAFT ist ein flüchtiger Vorschlag. Die Statusanzeige entsteht aus unveränderlichen Ereignissen. Eine weitere Bearbeitung beginnt einen neuen Entwurf mit Verweis auf den Vorgänger. Unvollständige Werte und Prüfbefunde sperren die Freigabe. Ein Fahrzeug referenziert feste freigegebene Hashes je xCU.

## Merge

```mermaid
stateDiagram-v2
  [*] --> Compare
  Compare --> Rejected: Basis oder Schema fehlt
  Compare --> Conflicts: verschiedene Änderungen
  Conflicts --> Ready: Pilot löst alle Schlüssel
  Compare --> Ready: konfliktfrei
  Ready --> Rejected: Stand veraltet oder Rechte fehlen
  Ready --> Committed: erneute Prüfung und Kommentar
  Rejected --> [*]
  Committed --> [*]
```

## Entscheidungsregister

| Vertrag | Verantwortliche Komponente | Zustandsbezug |
| --- | --- | --- |
| INV-01 | Journal und Replay | Kette und Revisionseltern |
| INV-02 | Formatadapter | Schema der Zielrevision |
| INV-03 | Domänenkommando | Projektrollen und Zuweisungen |
| INV-04 | Merge und Worker | gemeinsame Basis und beide Heads |
| INV-05 | Schemawechsel | neuer Schemaverweis und Differenz |
| INV-06 | Statistik | Rohwerte, Umrechnung und Historie |
| INV-07 | Freigabe | Warnung, Entscheidung und Hash |
| INV-08 | Resolver | feste Basis und partielle Patches |

## Fahrzeugvorprüfung und historischer Nachweis

[vehicles.ts](../src/vehicles.ts) kombiniert die Namen aus dem Fahrzeugkommando mit den damaligen xCU-Hashes. Das optionale Feld `baseline` liegt im hashgebundenen Kommando. Eine eigene SQL-Spalte ist entbehrlich, da der Ereigniskörper erhalten bleibt. Das Sicherungsformat bleibt Version 1. Ältere Projekte bleiben lesbar. Für neue Befehle mit Referenz ist der aktualisierte Leser erforderlich.

| Worker-Aufruf | Ergebnis und Begrenzung |
| --- | --- |
| `vehicles` und `vehiclePlan` | Historische Auswahl und aktuelle Vorprüfung. Die Suche begrenzt nur die Anzeige. `composition` prüft dieselbe Menge bei Schreiben und Replay. Bei aktivem Modell kommt die Auswertung von `observed` hinzu. |
| `integrationPolicy` | Aktuelle, geprüfte Sollkonfiguration oder `null`. Eigener Leseaufruf, damit die normalen Parameterseiten keine Modelle mitführen. |
| `vehicleEvidence` | Vorher und nachher pro xCU, höchstens sechs Prüfattribute je Seite eines Mitglieds. Weitere Angaben im vollständigen Export. |
| `compare` | Beim Öffnen einer Änderung zwei fest gebundene Revisionen. Je Seite bis zu 20 Parameter. Die Datenquelle gehört zum Cache-Schlüssel. |
| `vehicleFile` und `verifyVehicle` | Kanonisches Manifest und exakter Vergleich gegen die ausgewählte lokale Datei, maximal 64 MiB je Datei. |
| `exampleProject` | Nur der synthetische Winterversuch. Das normale Projekt bleibt im bestehenden Speicher. |

[vehicleEvidence.ts](../src/vehicleEvidence.ts) verwendet den damaligen Projektnamen, das Fahrzeugereignis, gegebenenfalls das Referenzereignis und nach xCU geordnete Mitglieder. Die Ausgabe `solve-et-calibra/vehicle/1` enthält die Zweignamen, vollständige Ereignis- und Revisionshashes, Schemaereignis, Modulname, A2L-Version des Moduls, Prüfsummen über den importierten A2L-Quelltext und die kanonische effektive Rohwertabbildung, Datum, Rollen und die nicht leeren Attribute RXSWIN, Regulation Number und Homologation. Die Auflösung folgt der Journalreihenfolge. Für jede Revision ist eine Freigabe und bei Prüfpflicht auch ein Review erforderlich. Das JSON enthält weder Rohwertlisten noch Kommentare. Parameter mit mehreren Änderungsarten zählen einmal in der Gesamtsumme und je einmal pro zutreffender Kategorie.

Die App und [der Prüfjob](../src/checkProject.ts) verwenden dieselbe Logik. Der Job lädt das JSON neu und validiert das gesamte Journal. Das ist eine getrennte Ausführung mit gemeinsamer Implementierung. Eine unabhängige fachliche Referenzprüfung bleibt erforderlich.

Beim direkten Einstieg über `?demo=winter` setzt die erste Nachricht `open` den Worker für seine gesamte Lebensdauer auf das synthetische Projekt. Die Initialisierung verzweigt vor SQLite, OPFS und IndexedDB. Schreiben, Laden und Kodieren eines Arbeitsprojekts sind in diesem Modus gesperrt. Die simulierende Ansicht innerhalb einer regulär geöffneten Werkstatt verwendet einen separaten Projektzustand für Leseabfragen und behält den Arbeitsbereich im Hintergrund.

## E3 · Gebundene Integrationsregeln

Der [Datenvertrag](INTEGRATION_RULES.md) trennt Sollmodell, Istbeleg und Projektjournal. Die [Oberfläche](../src/IntegrationPanel.tsx) zeigt vor der Aktivierung Hardware, Software, Zuordnung und Regeln an. Der [Domänenpfad](../src/core.ts) prüft die Rolle, das strikte Schema, die Inhaltsprüfsumme und die Version auch bei direktem Aufruf. Er protokolliert das Modell als `integration`-Ereignis. Die Rollensimulation und die lokale Uhr sind keine extern bestätigte Identität oder Zeitquelle.

[Integrationsregeln](../src/integrationRules.ts) prüfen die Erreichbarkeit aller eingetragenen Alternativen bei Aktivierung. Die Laufzeitentscheidung bindet `vehicle.observed` an den aktuellen Modellhash und an die ausgewählten Revisionen. Sie entsteht jeweils aus der Vorprüfung oder dem validierten Befehl. Die UI kann keine Entscheidung vorgeben. Die Speicherseite verwendet den Ereignistag. Bei einem Wechsel des UTC-Tages entscheidet daher die erneute Prüfung im Schreibpfad.

`Project.integration` und `Project.vehicleIntegrations` sind abgeleitete, unveränderliche Projektionen. JSON und SQLite behalten den vollständigen Befehl im Journal. Beim Wiederaufbau wird jede Aktivierung neu validiert, jede Entscheidung an der historischen Position berechnet und der damaligen Fahrzeug-ID zugeordnet. Tabellen und Sicherungsformat bleiben erhalten. Nur modellgebundene Nachweise verwenden `solve-et-calibra/vehicle/2`. Der Prüfjob kann die zulässige Modellprüfsumme zusätzlich vorgeben. Er protokolliert Regelbefunde und Revisionen ohne die Messwerte des Istbelegs.

## E4 · Austauschprofil 1

Die [A2L-Auflösung](../src/formats.ts) liest gemeinsame Achsen vor ihren Verbrauchern und stellt für die Anzeige die Deklarationsreihenfolge wieder her. Zellen eines Blocks teilen einen Deskriptor mit Achsen, Abmessungen und Speicherreihenfolge. Der Schlüssel bleibt eine Position im Speicher. Die Projektion berechnet die Koordinaten nur für den ausgewählten Parameter. Der Leseauftrag `verbal` liefert genau ein Paar aus Rohwert und Text oder kein eindeutiges Ergebnis. Tabellen und vollständige Wertelisten bleiben im Worker.

[SEC-CDFX/1](../src/cdf.ts) verwendet den identischen Mechanismus zur Kanonisierung und SHA-256-Bildung wie das Journal. Die [gemeinsamen Funktionen](../src/digest.ts) haben keine Abhängigkeit vom Projektzustand. Beim Import prüft der Worker das XML gegen die aktive Definition und hält die geprüfte Eingabe hinter einer Vorschau-ID. `confirm` erzeugt genau ein `cdf`-Ereignis. Ein direkter UI-Befehl über `apply` ist ausgeschlossen. Der Kern erstellt den kanonischen Dateistand beim Replay erneut und vergleicht seine Prüfsumme. Die Ereignisdaten enthalten Werte und annotierte Schlüssel, keine redundante Kopie der XML-Datei. SQLite benötigt keine neue Tabelle.

[Patch-Kopien](../src/patch.ts) verwenden denselben flüchtigen Vorschauplatz. `preparePatch` prüft Pilotrolle, freigegebenen Kopf, bestätigte Abdeckung, Dateigrenzen und Parameterliste. Die UI erhält die SHA-256-Werte beider Dateien und Änderungszahlen. `patchFile` verlangt den aktuellen Projektstand, dieselbe Variante, die Vorschau-ID, Pilotrolle und den Hash des Originals. Erst dann überträgt der Worker einmalig die Kopie. Alternativ verwirft `discard` den Auftrag. Eine neue Vorschau, ein Variantenwechsel oder ein gespeicherter Projektstand entwertet die vorherige Vorschau. Die Bilder sind kein Teil des Journals oder Offline-Caches der Benutzerprojekte. Die vier öffentlichen Beispieldateien gehören zum statischen Build.

[Profil, Bedienung und fachliche Grenzen](EXCHANGE_PROFILE.md)

## A2L.01 · Dateisatz und Herkunft

[Bedienung und Grenzen](A2L_INCLUDES.md) · [Auflösung](../src/a2l-includes.ts) · [Worker-Sitzung](../src/session.ts)

Die UI liefert ausschließlich explizit ausgewählte Dateien. Der Worker verwirft die letzte Vorschau vor der Auflösung. Der Scanner in `formats.ts` erkennt Anweisungen außerhalb von Kommentaren und Zeichenketten und validiert die Blockgrenzen jedes Fragments. Er liest keinen Pfad vom Betriebssystem. Der Resolver folgt relativen Pfaden in Quellreihenfolge und führt eine Tabelle der Originale, einen aktiven Pfadstapel und eine Liste aller Verweise. Beide Größenbudgets gelten auch bei mehrfach verwendeten Bibliotheken.

Zu jedem eingesetzten Textabschnitt bleibt während des Imports ein Verweis auf den ursprünglichen Zeilen- und Spaltenanfang erhalten. Die Positionen von Modul, `CHARACTERISTIC` und `AXIS_PTS` werden vor dem Entfernen anderer Module bestimmt. Die Vorschau enthält Metadaten. Die Originaltexte verbleiben bis zur Bestätigung im Worker.

Im Journal akzeptieren `create` und `migrate` weiterhin den einzelnen Quelltext. Alternativ tragen sie das Profil `A2L.01`, das ausgewählte Modul und die Originale samt Pfad und SHA-256 in der Reihenfolge des ersten Besuchs. Die Hauptdatei steht zuerst. Replay rekonstruiert Einbindungen, aktive Parameter und Quellorte aus den Originalen und prüft Reihenfolge und Hashes. Eine Änderung der Herkunft kann auch bei identischem expandiertem Text eine neue Schemarevision begründen. Projektion, A2L-Ausgabe und CDFX verwenden das ausgewählte Modul. Der Download eines Originals folgt der Schemarevision der aktiven Variante.

## A2L.02 · Datensatz mit eigenen Stützstellen

Der [Layoutleser](../src/direct-layout.ts) trennt Speicherpositionen von Stützstellenzahlen. Für `CURVE` und `MAP` mit `STD_AXIS` wird der Datensatz einmal in direkt adressierte Felder zerlegt. Das Feld `FNC_VALUES` liefert den Start der Nutzwerte. Die Achsen erhalten je einen Deskriptor mit Besitzer, Eingangsgröße, Richtung, Skalierung, Byteordnung und relativem Offset. Die Typbreiten verwenden dieselbe Tabelle wie der Einzelwertparser. Jeder aufgelöste Punkt unterliegt der allgemeinen Intervall- und Größenprüfung.

Die [Projektion](../src/projection.ts) ordnet die Punkte demselben Funktionsbereich zu und kann sie im Katalog einzeln anzeigen. Der Schlüssel folgt der Speicherposition. Beim Lesen eines Betriebspunkts werden Zellindex und Stützstellenrichtung getrennt aufgelöst. Die Tabellenansicht nutzt die Einheit des Kennfelds, auch wenn gerade ein Achsenwert ausgewählt ist. Ein geänderter Achsendeskriptor macht die betroffenen Kennfeldzellen bei einer Migration inkompatibel.

Der [CDFX-Export](../src/cdf.ts) schreibt eingebettete Achsen in logischer Reihenfolge am zugehörigen Objekt. Rohwerte und Adressen verbleiben in der Prüfstruktur. Die [Patch-Funktion](../src/patch.ts) vergleicht vor dem Umschreiben die zukünftigen Achsenbytes jedes betroffenen Datensatzes mit den gepackten Stützstellen des gewählten Stands. Die vollständige Gegenprüfung des fertigen Abbilds folgt wie bisher. [Speicherplan und Grenzen](A2L_STD_AXIS.md)

## A2L.03 · Gemeinsame Speicherwörter

[formats.ts](../src/formats.ts) legt für direkte skalare Bitfelder die Maske in Wortbreite als Hex-String ab. [bit-mask.ts](../src/bit-mask.ts) ordnet die Felder ihren Speicherwörtern zu, prüft die Vereinigungsmaske und die Segmentgrenzen und arbeitet bei der Bitrechnung bis zur Wortbreite von 64 Bit mit `bigint`. In Katalog, Journal und Nachrichten bleiben die logischen Rohwerte exakt darstellbare Zahlen. Die Werkstatt kann nach Maske suchen. Der Eingabedialog prüft die Rohwertmaske, und der Worker prüft sie vor jeder Übernahme erneut.

`readImage` liefert wie bisher logische Werte. Der [Worker](../src/session.ts) ruft für die Buchung `readParameterImage` auf. Dieser getrennte Pfad liefert zusätzlich `reserved` für Wörter mit Lücken. Schlüssel ist der erste Feldname des Worts in Quellreihenfolge. Der Wert ist die normierte Hexdarstellung der unbelegten Bits bei gelöschten Feldbits. Die Vorschau zeigt nur die Anzahl betroffener Wörter. Eine allgemeine Bearbeitungsanfrage darf `reserved` nicht vorgeben.

Das bestätigte `write` enthält bei einem solchen Import die zusammengehörigen Werte und Restbits, die Revision weiterhin nur das Wertedelta und einen Verweis auf den aktuellen Bestand an Restbits. [core.ts](../src/core.ts) validiert alle Rechte und die vollständige Zuordnung vor der Buchung. Replay rekonstruiert den Bestand aus den gehashten Befehlen. Es gibt keine zusätzliche SQLite-Tabelle. Weitere Änderungen und Merges verwenden den Bestand des Zielzweigs. Eine neue A2L setzt ihn zurück. CDFX bindet die logischen Werte an Feldname und Schemahash. Ohne belegte Restbits ist der normale Bildexport bei Lücken gesperrt.

[patch.ts](../src/patch.ts) entnimmt die übrigen Bits ausschließlich der übergebenen Zieldatei. Für jedes Byte werden die bereits gewählten Bits vereinigt und die Werte eingesetzt. Nach dem erneuten Dekodieren vergleicht der Worker jedes Byte mit der Vorgabe und prüft, dass alle Änderungen innerhalb der gewählten Bitmenge liegen. [Speicherplan](A2L_BIT_MASK.md)

## A2L.04 · Auflösung am Parameterabbild

[direct-layout.ts](../src/direct-layout.ts) prüft Positionen, Feldtypen, Kapazitäten und Ausrichtungsangaben gemeinsam für die festen und bildabhängigen Profile. [dynamic-layout.ts](../src/dynamic-layout.ts) liest die Zähler und Zeigerslots am dekodierten Abbild, prüft die Segmentgrenzen und belegt jedes verwendete Byte genau einmal. Auch die zwischen aktiven Zellen liegenden Bereiche bleiben für andere Parameter gesperrt. Die logischen Indizes sind dicht. Bei statischer Ablage übersetzt der Leser sie in physische Adressen mit dem Abstand der maximalen Belegung.

Der aufgelöste Plan wird von allen Zellen eines Datensatzes geteilt. Er enthält Basis, Kapazitäten, aktuelle Längen, Zählerpositionen und Feldadressen einschließlich der indirekten Ziele. Der Vergleich und die CDFX-Bindung berücksichtigen den Plan. Die separat gespeicherten Steuer-, Füll- und Restbytes gehören zum Originalabbild. In der Vorschau gehen nur die Pläne der ersten acht Datensätze und die Anzahl geschützter Bytes an die Oberfläche.

Für `create` oder `migrate` prüft [core.ts](../src/core.ts) die vollständige Kombination vor der Bestätigung. Das Journal enthält die A2L-Quellen sowie `layoutImage` mit Format und unverändertem Bildtext. Eine Einzelquelle ist in einem Dateisatz nur mit diesem Abbild zulässig. Der Worker bindet das Ergebnis an die aktuelle Vorschau. Ein direkt eingereichter Änderungsbefehl darf kein `layoutImage` mitgeben. Replay erstellt das Schema und die Werte aus den gespeicherten Eingaben erneut. Eine fehlgeschlagene Übernahme hinterlässt keine Teilrevision.

Vor einem Patch verlangt [patch.ts](../src/patch.ts) ein vollständiges Ziel mit denselben Zählern und Zeigern. Nur die aktive Auswahl ist schreibbar. Die nachgelagerte Prüfung der eingebetteten Achsen, des Ausgabebilds und der fremden Bits bleibt erhalten. [Beispiele und Grenzen](A2L_DYNAMIC_LAYOUT.md).

## A2L.05 · Formelprüfung im Worker

[`formats.ts`](../src/formats.ts) bindet im gewählten Modul genau einen verschachtelten `FORMULA`-Block an eine `FORM`-Methode. [`formula.ts`](../src/formula.ts) zerlegt die Ausdrücke in Literale, ein Argument und feste Rechenoperationen. Der Interpreter hat keinen Zugriff auf Variablennamen der Anwendung. Die Grenzen für Länge, Tiefe, Operationszahl und Prüfaufwand gelten vor der jeweiligen Ausführung. Die Vollprüfung wird nur innerhalb eines Parserlaufs pro Methode und Speichertyp wiederverwendet.

Die A2L kann zusammen mit einem vollständigen Parameterabbild in die vorhandene Vorschau gelangen. Ein gesperrter Formelwert macht die ganze Vorschau schreibgeschützt. Der Worker verwirft den vorherigen Bestätigungszustand. Projektbefehle und Exportfunktionen prüfen die Sperre zusätzlich. Die UI erhält höchstens acht Formelzeilen und fragt den Rohwert eines Sollwerts im Worker ab. Der Vorschlag bleibt ein Entwurf, bis der Anwender ihn übernimmt und mit Kommentar speichert.

Journal, SQLite und JSON halten an den ursprünglichen Quellen und Rohwerten fest. Beim Wiederaufbau prüft der Parser die Formeln erneut. Der Schemavergleich berücksichtigt beide Ausdrücke. Für einen geänderten Formeltext gilt `TYPE_CHANGED`, auch wenn ein einzelner Messpunkt gleich bleibt. [Profil und Ablauf](A2L_FORMULA.md)

## A2L.06 · Diagnose ohne Projektänderung

Die Operation `compatibility` prüft Variante und Journalstand und verwirft eine zuvor vorbereitete Übernahme. [Quelldateien und Parameterabbild](../src/a2l-includes.ts) werden mit denselben Pfad-, Größen- und Zuordnungsprüfungen wie beim Import aufgelöst. Die Zuordnung zum Original erfolgt vor der Modulauswertung. Einbettungen behalten die Position ihrer eigenen Achsenbeschreibung. Der reguläre Import verwendet weiterhin den strengen Parser.

Der [Diagnosepfad](../src/formats.ts) sammelt lokale Fehler der Rückprobe pro Methode und Typ. Aus diesem Pfad verlassen nur Zellbeschreibungen die Auswertung. Ein struktureller Abbruch verwirft die Zellliste. Der [Abgleich](../src/a2l-compatibility.ts) vergleicht den erwarteten Bestand einzeln mit allen Dateien, Objekten und zugeordneten Zellen. Erst danach erhält der Dialog den vollständigen Bericht. Suche und seitenweise Anzeige ändern die Zähler und den [JSON-Export](A2L_COMPATIBILITY.md) nicht. Die Antwort enthält weder einen Bestätigungsschlüssel noch ein verwendbares Projektschema.

## A2L.07 · Lesender Zugriff auf vollständige Abbilder

Die [Ansicht](../src/PartialImagePanel.tsx) übergibt drei lokale Dateien und drei getrennte Vorgaben an `partialImage`. Die [Sitzung](../src/session.ts) prüft Variante und Journalstand und verwirft die vorherige Importvorbereitung. Es gibt keinen Aufruf von `save`, keine Projektquelle und kein Ticket zur Bestätigung. Neue Eingaben verwerfen auch verspätete Ergebnisse.

Der [Satzleser](../src/image.ts) ist für beide Pfade identisch. Beim normalen Import sammelt `decode` alle Bytes mit den bisherigen Grenzen. Bei der [Vollabbildprüfung](../src/partial-image.ts) hält der Worker nur Zeilenblöcke, ein Belegungskennzeichen je kartierter Adresse und eine begrenzte Menge Daten aus Kalibriersegmenten. Er vergleicht die Zielkennung im Firmwaresegment während des Lesens. Die Lücken zwischen Segmenten kosten keinen Adressspeicher.

Für BIN verlangt derselbe Worker die eigene Karte `A2L.07b/1`. Vor dem ersten Dateizugriff auf das Abbild prüft er alle Dateigrenzen und Zielintervalle in einem Durchlauf über die geordneten Bereiche und Segmente. Er liest je Block bis 1 MiB, vergleicht SHA-256 und verarbeitet genau die geprüften Bytes über dieselbe Belegungsfunktion wie für HEX und S19. Die Antwort ergänzt Dateipositionen, Längen und Zieladressen. Der Dialog berechnet daraus die Lage jeder angezeigten Zelle. Der Satzleser und die Schreibpfade bleiben auf ihre bisherigen Formate begrenzt.

Nach dem Abgleich von A2L, Karte, Kennung und sämtlichen Zelladressen erhält `readImage` eine lokale Auswahl der vollständigen Speicherwörter und erforderlichen Layoutfelder. Erst nach gültigen Achsen und Grenzwerten gehen Werte, Quellprüfsummen und Bereichsbilanz an den Dialog. Fremde Byteinhalte, Reserven, Header und Einsprungadresse gelangen weder in die Antwort noch ins Journal. [Profil und Grenzen](PARTIAL_IMAGE.md).

## E5 · Lokale Serien und Prüfstandsberichte

Die [Serienansicht](../src/SeriesDesk.tsx) fragt den [Worker](../src/session.ts) nach einer gespeicherten [Regelversion](../src/seriesPolicy.ts). [Die Planung](../src/variantSeries.ts) rekonstruiert Verwendungen und Verzweigungen aus dem Journal. Der Worker hält Vorschau, gelesene Seiten und Bestätigungsticket im Speicher. Zur UI gelangen die Summen und je Seite höchstens 20 Zeilen mit jeweils bis zu zehn Schlüsseln. Der Beispiel-Download entsteht in einem eigenen, leeren Projekt.

`confirmSeries` verlangt das aktuelle Ticket, dieselbe Rolle, denselben UTC-Tag und alle Seiten. Der allgemeine Schreibpfad akzeptiert keine direkte Serienbuchung. [Der Kern](../src/core.ts) berechnet die Zielmenge erneut. Ein `series`-Ereignis bindet den Regelhash, den Journal-Endhash und die geordneten Paare aus Variante und Ausgangshash. Nur geänderte Ziele erhalten ein `use`-Ereignis mit dem Hash des Serienkopfs. Die vorhandenen Einzelprüfungen einschließlich INV-03 und INV-07 bleiben aktiv. Es erfolgt ein Speicherversuch für das gesamte Ergebnis. Scheitert er, wechselt die Sitzung nicht zum Folgestand.

Beim Replay rekonstruiert der Kern nach dem Serienkopf die gesamte Folge und vergleicht jedes Mitglied mit dem Journal. Eine gekürzte Gruppe oder ein einzelnes vorgebliches Mitglied scheitert. Das bestehende JSON- und SQLite-Journal trägt die neuen Kommandos ohne zusätzliche Tabellen. Ältere Anwendungen kennen diese Kommandos noch nicht.

[Die Berichtsvorgabe](../src/bench.ts) gilt je xCU. Aktivierung, Dateitext mit Sollhash und Widerruf sind Ereignisse. Eine abgeleitete Zuordnung führt von Revisionshash zu letzter Lauf-ID. Freigabe und Fahrzeugbuchung verwenden beim Replay den UTC-Tag des Ereignisses. Für neue Entscheidungen zählt der aktuelle Tag. Serienzweige erben keinen Bericht für eine geänderte Revision. [Manifestformat 3](../src/vehicleEvidence.ts) enthält die historischen Belege für Fahrzeug und Basis. Ohne Belege bleiben die Formate 1 und 2 unverändert.

[Bedienung, Datenprofil und Vertrauensgrenzen](VARIANT_SERIES.md)

## E6 · Öffentlicher API-Vertrag und statische Ansicht

[OpenAPI 3.1](../contracts/e6/openapi.json) ist die gemeinsame Quelle für Nachrichten, Pfade, Rechte und Beispielwerte. Die [synthetischen Tests](../tests/enterprise-contract.test.ts) lösen ausschließlich lokale Referenzen auf. Sie prüfen das Dokument mit Zod und erzeugen die Orion-Prüfsummen aus einem wieder eingelesenen E3-Projekt. Die Simulation einzelner Dienstentscheidungen liegt im Testverzeichnis. Die öffentliche Anwendung kann die Konsistenz synthetischer Antworten überprüfen. Sie stellt keine Entscheidungen aus.

[Die Ansicht](../src/ContractGuide.tsx) wird erst unter `?contract=e6` geladen. Die Werkstatt öffnet sie im selben Tab. Die Sprachwahl übersetzt die Erläuterungen und erhält den ausgewählten Schritt. Die Ansicht sendet keine Beispielanfragen und startet keinen Projekt-Worker. [Der Offline-Build](../scripts/offline.mjs) legt zusätzlich das unveränderte Dokument im Installationscache ab. Der direkte Aufruf von `contracts/e6/openapi.json` liefert auch nach Übernahme durch den Service Worker die JSON-Datei.

Der [Datenvertrag](ENTERPRISE_CONTRACT.md) trennt die exakten Hashes der Artefakte von der fortlaufenden Projektversion des Betreibers. Ein lokaler Fahrzeugstand liefert die Referenzen. Der Betreiber muss Identität, Autorisierung, Artefakte und Belege eigenständig prüfen. Transport und Archiv der Originale, Netzgrenzen, Schlüssel und Mehrbenutzerbetrieb liegen außerhalb der öffentlichen Anwendung.

### E6 · Prüfung einer Antwortfolge

Der [Plan](../contracts/e6/orion-plan.ts) enthält die synthetischen Aufträge, Ausgangsstände und Personen. Die [Beobachtungen](../examples/e6/orion-responses.json) sind davon getrennt. [Die Schemaprüfung](../contracts/e6/schema.ts) folgt nur lokalen Verweisen der API-Beschreibung. [Der Folgevergleich](../contracts/e6/conformance.ts) führt je Aufruf eine Historie bestätigter Antworten und je Mandant und Projekt einen Versionszähler im Arbeitsspeicher. Er beendet die Prüfung bei der ersten Abweichung. Er kennt keine Projektdateien, Netzwerkadressen oder Zugangsdaten.

Die [Ansicht](../src/SequenceGuide.tsx) unter `?contract=e6&trace=1` lädt das Beispiel und bietet sechs gezielte Änderungen an. Sie speichert auf Wunsch das gewählte Protokoll als JSON. [Die CLI](../scripts/check-conformance.mjs) begrenzt das Einlesen über denselben [Dateileser](../scripts/read-bounded.mjs) wie die Projektprüfung und prüft den Rohtext zusätzlich auf Mehrdeutigkeit. Beide verwenden denselben Vergleich. [Grenzen und Fehlercodes](ENTERPRISE_CONFORMANCE.md).

### E6 · Zustände nach dem Wiederanlauf

Der [Wiederanlaufprüfer](../contracts/e6/recovery.ts) bezieht validierte Antworten aus derselben Prüfung wie P4.24. Ein Lauf erzeugt für jedes Paar aus Mandant und Projekt einen eigenen Sollzustand im Arbeitsspeicher. Anfangsversion und Vorgänge stammen aus dem festen Prüfplan. Nur Erstbuchungen ändern den Stand. Ein Versionskonflikt bleibt ein gespeichertes Ergebnis ohne Buchung. Die gebundene Freigabe und der Verbrauch ihrer Challenge werden getrennt verglichen. Die SHA-256-Prüfsumme umfasst den kanonischen HTTP-Status und den Antwortkörper.

[Die zweite Datei](../examples/e6/orion-recovery.json) liefert die beobachteten Zustände. Ein fehlerhafter Ausgangsauszug kann dadurch keine späteren Fehler legitimieren. Der Vergleich prüft die Häufigkeit der Kennungen, bevor er Einträge über diese Kennungen zuordnet. Er akzeptiert umsortierte Listen und stoppt bei der ersten abweichenden Aufnahme. Die [zweisprachige Ansicht](../src/RecoveryGuide.tsx) unter `?contract=e6&recovery=1` lädt die Beispiele bei Bedarf und bietet zwei getrennte Downloads an. Sie öffnet keine lokale Projektdatenbank und führt keine Rücksicherung aus. [Datenprofil und Aussagegrenzen](ENTERPRISE_RECOVERY.md).

## E7 · Lokale Prüfung von ALM-Ereignissen

Die [Ansicht](../src/AlmGuide.tsx) unter `?contract=e7` lädt den [Referenzlauf](../examples/e7/orion-events.json) und variiert pro Gegenprobe genau ein Feld einer Kopie. Sie zeigt die vom [Prüfer](../contracts/e7/alm-events.ts) ermittelte erste Abweichung und lässt den ausgewählten Lauf und das [JSON-Schema](../contracts/e7/alm-events.schema.json) getrennt speichern. Sprachwechsel und Auswahl betreffen nur die Ansicht. Die Werkstatt öffnet sie im selben Tab. Der Browser greift dabei weder auf ein Arbeitsprojekt noch auf eine ALM-Schnittstelle zu.

Der Prüfer hält pro Lauf eine Zuordnung von Ereignis-IDs zu kanonischem Inhalt, erster Position und ursprünglicher Bestätigung. Er führt pro zugeordnetem Vorgang einen getrennten Versions- und Statusstand. Eine identische Wiederholung liefert die gespeicherte Bestätigung und den Stand zum Zeitpunkt der Wiederholung. Die Bindung an den historischen Export wird vor dem Zugriff auf die Bestätigungen geprüft. Die Sollwerte kommen aus dem festen Profil und dem [E6-Prüfplan](../contracts/e6/orion-plan.ts). Die Meldungen können sie nicht festlegen.

Die [CLI](../scripts/check-alm.mjs) nutzt denselben Vergleich wie der Browser. E6 und E7 teilen sich die [begrenzte Dateieingabe](../scripts/check-observations.mjs) und die [JSON-Prüfung](../contracts/json.ts). Der Prüfer schreibt keine Projekt- oder Freigabeereignisse. Sein Speicher endet mit dem Prüflauf. Persistente Zustellung, Adapter und die unabhängige Prüfung der Originalbelege bleiben privat. [Profil und Grenzen](ALM_EVENTS.md)

## E7 · Übergabe und Rückerfassung von Kalibrierdaten

Der [Rundlauf](EXCHANGE_ROUNDTRIP.md) trennt drei Quellen. Die versionierte [Zuordnung](../contracts/e7/bench-map.json) legt die xCU, zwei Sollprüfsummen und die Zielkennungen fest. Die [CDFX-Übergabe](../examples/e7/bench.cdfx) enthält die Ausgangswerte. Ein [separater JSON-Auszug](../examples/e7/bench-return.json) beschreibt die Rückmeldung. Für die Standardeingaben hält das Repository LF-Zeilenenden fest.

Der [Prüfer](../contracts/e7/exchange-roundtrip.ts) berechnet die Prüfsummen über die ursprünglichen Bytes. Er liest ausschließlich die im Profil gebundene CDFX mit dem [E4-Importer](../src/cdf.ts) und der festen [A2L](../examples/e4/bench.a2l). Aus diesen Daten rekonstruiert er Quellschlüssel in Adressreihenfolge, Typen, Einheiten, Skalierungen, logische Koordinaten und Tabellen. Die Zielkennungen müssen eindeutig sein. Die Rückmeldung kann die Sollmenge und den Bezug zur Übergabe nicht vorgeben.

Die [statische Ansicht](../src/RoundtripGuide.tsx) unter `?contract=e7&roundtrip=1` lädt die Beispiele erst beim Öffnen. Sie stellt das ursprüngliche Kennfeld unabhängig vom gewählten Fehlerfall dar. Die Prüfung erhält dieselben Bytes wie der Download. Bei einem schnellen Wechsel der Auswahl bleiben verspätete Ergebnisse früherer Aufrufe unberücksichtigt. Die [CLI](../scripts/check-roundtrip.mjs) verwendet denselben Vergleich und die begrenzte Dateieingabe. Es gibt keinen Schreibpfad zum Projekt, zum Freigabejournal oder zu einem Herstellerwerkzeug.

## E7.2c · Zwei getrennte Verfahren

Der [Python-Leser](../scripts/read-independent.py) erhält drei Dateien, eine Prüfkennung und den Zeitpunkt. Er interpretiert die eingeschränkte A2L-Grammatik, liest die beiden Intel-HEX-Abbilder jedes Plans und rekonstruiert den Betriebspunkt jeder Kennfeldzelle. Er vergleicht sichtbare XML-Werte und den separaten Capture, verfolgt jeden Fahrzeugbeleg rückwärts bis zum Auftrag und bildet beide Widerrufsmengen aus den Verweisen. Er importiert keine Projektmodule und liest weder das Soll noch einen Bericht des Primärverfahrens.

[Browser](../src/IndependentReviewGuide.tsx) und [CLI](../scripts/check-independent-review.mjs) gehören gemeinsam zum [Primärverfahren](../contracts/e7/independent-review.ts). Es wiederholt E7.2b einmal historisch und zweimal mit je einer Mitteilung. Die in E7.2a aus A2L und Abbild bestätigten Rücklesefelder und das überprüfte Delta ergeben den Primärbefund. Der Vergleich ordnet Datensätze anhand der fachlichen Schlüssel zu. Eine Anzeige eines übereinstimmenden Gesamtsatzes setzt einen lückenlosen Dreifachvergleich voraus.

Die eigene Route startet ohne Projekt-Worker. Eine geänderte Auswahl entwertet vorherige und noch laufende Vergleiche. Der Sprachwechsel behält die Auswahl. Die Beispielansicht lädt einen festen Zweitbefund, dessen Reproduzierbarkeit die Tests mit einem isolierten Python-Prozess prüfen. [Dateivertrag und Grenzen](INDEPENDENT_REVIEW.md).

## E7.2b · Portables Nachweispaket und Widerruf

Die Route `?contract=e7&package=1` lädt die [Ansicht](../src/EvidencePackageGuide.tsx) getrennt vom Editor. Nur die [Dateiauswahl](../src/evidence-package-files.ts) enthält Beispieldaten. Die Prüfung eigener Dateien öffnet keine Datenbank, liest keine externen Pfade und ruft keinen Server auf. Eine unvollständige Dateiänderung entfernt sofort den vorherigen Befund. Beim Sprachwechsel bleiben laufende Eingaben erhalten.

[Exporter](../scripts/export-evidence-package.mjs) und [Leser](../scripts/check-evidence-package.mjs) verwenden den [gemeinsamen Kern](../contracts/e7/evidence-package.ts). Die separat gehaltene Vereinbarung bestimmt Empfänger, Geltungsbereich, Planversionen und erlaubte Dateiinhalte. Schreiben und Lesen prüfen jede E7.2a-Kette sowie die vollständige Zuordnung von Prüfung und Freigabe. Der Export schreibt erst nach abgeschlossener Prüfung. Das UTF-8-Paket enthält ausschließlich nummerierte Plan- und Quellendateien und die Entscheidungsliste.

Die optionale Mitteilung ist ein unabhängiger Eingang. Sie verändert das Paket nicht. Die Anwendung vergleicht Bericht, Revision und Zeitpunkt, leitet beide Auswirkungsmengen ab und gibt den historischen Befund unverändert mit aus. [Profil und Grenzen](EVIDENCE_PACKAGE.md).

## E7.2a · Projektübergreifender Prüfplan

Die [Ansicht](../src/EvidencePlanGuide.tsx) unter `?contract=e7&plan=1` und die [CLI](../scripts/check-evidence-plan.mjs) übergeben Planprüfsumme, Plan und Quellen an denselben [Prüfer](../contracts/e7/evidence-plan.ts). Nur die getrennte [Beispielauswahl](../src/evidence-files.ts) kennt die beiden synthetischen Datensätze. Der Prüfer liest weder Browserprojekte noch Pfade aus den Daten. Er kopiert alle drei Eingaben vor der ersten asynchronen Prüfung. Ein Dateitausch entwertet die Anzeige einschließlich früherer Downloads. Die Sprache gehört ausschließlich zur Ansicht.

Nach dem Abgleich von Kontext, Pflichtbestand und Inhaltsprüfsummen indiziert der Prüfer die tatsächlichen Verweise in beide Richtungen. Er liest beide Parameterabbilder unter einem A2L-Layout, wiederholt E7.1a, prüft Bericht und Fahrzeuge und vergleicht jeden Rückweg mit dem Vorwärtsweg. Nur eine vollständige Kette ergibt einen sichtbaren Pfad. Der [Dateivertrag](EVIDENCE_PLAN.md) trennt den lokalen Detailbefund vom exportierten Bericht mit Prüfsummen, Zählern und festen Fehlercodes.

## SEO.01 · Metadaten der Werkstatt

Der [Vite-Build](../vite.config.ts) verwendet nur die [Startseite](../index.html) als HTML-Einstieg. Das [SEO-Modul](../scripts/seo.ts) erzeugt die statischen Metadaten und die XML-Sitemap aus derselben kanonischen Adresse. Diese Daten stammen ausschließlich aus der Build-Konfiguration. Der öffentliche Bestätigungswert für die Google Search Console ist optional.

Der [Service Worker](../scripts/offline.mjs) löst Navigationen unter seinem eigenen Pfad auf. Die Abfrageparameter der Werkstatt bleiben erhalten. Die Sitemap und die [Vorschau](../public/share/solve-et-calibra.png) sind nach der ersten vollständigen Installation offline verfügbar. Nur versionierte Ressourcen unter `assets/` können aus älteren Caches nachgeladen werden. Die lokale Vorschau liefert für entfernte Dokumente wie GitHub Pages HTTP 404.

## E7.1c · Ein Prüfplan für mehrere Rücklesungen

[ReadbackCorpusGuide](../src/ReadbackCorpusGuide.tsx) startet für jede Auswahl einen eigenen [Worker](../src/readback-corpus.worker.ts). Die Prüfung hat keinen Projektzugang. Beim Wechsel der Dateien oder des Falls endet der alte Worker. Der Sprachwechsel lässt Auswahl und Ergebnis bestehen. Die [öffentlichen Beispiele](../src/readback-corpus-files.ts) und eigene Eingaben bleiben getrennt.

[Browser und CLI](READBACK_CORPUS.md) verwenden den [Korpusprüfer](../contracts/e7/readback-corpus.ts). Er prüft erst die getrennt gesicherte Referenz, dann den strikten Plan, eindeutige Quellen und die Dateizuordnung. Die Reihenfolge der Planpositionen bestimmt den Ablauf. Es läuft immer nur eine Einzelprüfung gleichzeitig. Jede Position erhält ihre Sollprüfsumme aus dem bestätigten Plan und durchläuft E7.1a oder E7.1b. Frühere Berichte sind keine Eingaben. Nach der Zuordnung bleiben Fehler pro Lauf sichtbar, auch wenn bereits ein anderer Lauf gescheitert ist. Der Worker liefert nur einen zusammengefassten Befund.

## E7.1b · Vollabbild und getrennte Rücklesung

[ImageReadbackGuide](../src/ImageReadbackGuide.tsx) öffnet einen [eigenen Worker](../src/image-readback.worker.ts) ohne Projektzugang. Beim Wechsel der Dateiauswahl wird er beendet. Nur die aktive Auswahl kann einen Befund veröffentlichen. Die Oberfläche zeigt Eingabewerte ausschließlich bei den öffentlichen Beispielen. Das lokale Ergebnis enthält feste Status- und Feldnamen sowie Zähler.

[Browser und CLI](IMAGE_READBACK.md) verwenden denselben [Abgleich](../contracts/e7/image-readback.ts). Nach der Bindung von Prüfplan, Beleg, Rücklesung und Bildblöcken prüft `inspectFullImage` die Originale nach A2L.07 oder A2L.07b. Die interne Funktion `pointFor` liefert zusätzlich Maske, Indizes und Achsen aus der tatsächlichen Speicherbelegung. Der öffentliche Vollabbildbericht behält sein Schema. Der Vertrag für reine Parameterdateien bleibt unverändert. Ein [separater Python-Leser](../scripts/check-image-readback.py) prüft den öffentlichen BIN-Satz anhand fester Dateipositionen.

## E7.1a · Unabhängige Rücklesung vorbereiten

[Browser](../src/ReadbackGuide.tsx) und [CLI](../scripts/check-readback.mjs) reichen sieben begrenzte Eingaben an den [Prüfer](../contracts/e7/tool-readback.ts). Die Planprüfsumme kommt aus einem separaten Eingang. Der Plan bindet die vollständige A2L, das Parameterabbild und die CDFX. Der Beleg verbindet den Plan mit Lauf, Werkzeug, Übergabe und Erfassung. Die Erfassung nennt selbst den Planhash und den Lauf. Die Prüfung verwendet ausschließlich die übergebenen Bytes. Sie lädt keine Pfade aus den Eingabedateien.

Die Sollseite rekonstruiert Modul, Zelladressen, Speicherwerte und Betriebspunkte aus A2L und Abbild. Zusammen mit den geplanten Qualitätsangaben muss daraus exakt die übergebene CDFX entstehen. Die Istseite enthält ausschließlich die separat gelieferten Beobachtungen. Ein Wechsel der Eingabe verwirft die bisherige Anzeige und verhindert die verspätete Übernahme älterer Ergebnisse.

Die Route `?contract=e7&readback=1` öffnet keine Projektsitzung. Beispiel und eigene Dateien bleiben getrennt. Nur der explizite Download schreibt einen [Befund](TOOL_READBACK.md). Das Profil startet kein Zielwerkzeug. Originalrücklesung, private Adapter und Nachweis der Herkunft verbleiben beim Betreiber.

## E7 · Nachweisindex und Zeitbezug

Der [Prüfer](../contracts/e7/qualification-evidence.ts) verwendet den mitgelieferten [Prüfplan](../contracts/e7/orion-evidence-plan.json) und fünf fest eingebundene UTF-8-Originale. Die Pfade im Index sind Vergleichswerte. Sie veranlassen keine Zugriffe auf Dateien oder Netzadressen. Der Prüfer berechnet SHA-256 über die Originale, vergleicht die Zuordnung mit der Vorgabe und wertet die Regeln aus E3 über dieselbe Funktion wie die Integrationsprüfung aus. Der Fall mit anderer Software bei unveränderter RXSWIN nutzt deshalb die echte Bedingung von `GT-02`.

Die Entscheidung über den Prüfzeitpunkt liegt außerhalb der Eingabedatei. Ein späterer simulierter Widerruf sperrt den Nachweis der Entscheidung und seine abhängigen Verweise. Frühere Ergebnisse bleiben reproduzierbar. Die [Offline-Ansicht](../src/QualificationGuide.tsx) lädt über `?contract=e7&evidence=1` beide Auswertungen für dieselben Indexbytes. Die [CLI](../scripts/check-qualification.mjs) wählt die zweite mit `--after-revocation`. Beide liefern nur einen Vollständigkeitsbefund. Sie öffnen kein Projekt und schreiben keine Entscheidung ins Journal.

## E7 · Auftrag, Fahrzeugzuordnung und Rückwärtssuche

Der [Prüfer](../contracts/e7/change-trace.ts) liest einen vollständigen, auf 256 KiB begrenzten Eingabefall. [Plan](../contracts/e7/change-plan.json), A2L, Softwareartefakt und die beiden CDFX-Originale sind fest eingebunden. Der Aufrufer kann weder Referenzpfade noch Prüfzeitpunkte in der Datei vorgeben. Die vorhandenen Module für A2L, SEC-CDFX/1, das E5-Berichtsformat und die eindeutige JSON-Dekodierung bleiben die gemeinsamen Prüfstellen.

Der Prüfer bestimmt die geänderten Zellen aus beiden Datensätzen. Vor der Berechnung von Fahrzeugpfaden kontrolliert er Auftrag, Build, Revisionen, Rückimport und Stückliste. Ein Index nach vollständiger ECM-Revision ordnet jedem Fahrzeug genau einen Prüfstandslauf zu. Aus dem Vergleich der früheren und aktuellen Revision des Fahrzeugs ergibt sich die Bindung an den Auftrag. Die Rückwärtssuche verwendet zusätzlich ID und SHA-256 des Berichts. Der Widerruf ändert nur die abgeleiteten Statuswerte. Der archivierte Entscheidungsstand bleibt erhalten.

Die [Ansicht](../src/ChangeGuide.tsx) wird über `?contract=e7&trace=1` separat geladen. Sie hält Auswahl und Prüfzeitpunkt im Tab. Downloads und [CLI](../scripts/check-trace.mjs) verwenden dieselbe Auswertung. Es entstehen keine Projekt-, Geräte- oder Serverzugriffe. Der [zweite Leser](../scripts/check-trace.py) verwendet Python, das JSON-Schema und einen XML-Parser. [Daten und Grenzen](CHANGE_TRACE.md)

## E7 · Lokale Übung mit zwei Teams

[Aufgaben und Ablauf](../contracts/e7/pilot-tasks.json) sind vom [Sollbefund](../contracts/e7/pilot-key.json) und den ausgefüllten Musterabgaben getrennt. Die [Aufgabenansicht](../src/PilotGuide.tsx) unter `?contract=e7&pilot=1` lädt die Aufgaben und validiert einen geordneten Zwischenstand aus `sessionStorage`. Ein offener Fall hat einen Startzeitpunkt. Nach dem Eintrag folgt eine Pause. Erst ein vollständiges Protokoll kann als Teamdatei heruntergeladen werden. Die Sprachwahl verändert keine Kennungen, Zeiten oder Prüfsummen.

Die [Auswertung](../src/PilotResults.tsx) liest zwei lokale Dateien mit jeweils höchstens 256 KiB. Erst nach Strukturprüfung, Prüfsummenabgleich und passender Kombination von Versuch und Teams ruft sie den [Prüfer](../contracts/e7/pilot-review.ts) auf. Er rekonstruiert die Sollbefunde und prüft sie gegen die vorab fixierte Prüfsumme. Die [CLI](../scripts/check-pilot.mjs) verwendet dieselben Regeln. Offline verfügbare Programmteile sind einsehbar. Das getrennte Laden der Auswertung dient der Bedienführung und garantiert keine Geheimhaltung.

Keine Verbindung zur Projektdatenbank oder zu Kundensystemen. Aufgaben und Protokolle enthalten synthetische Daten. [Ablauf, Speichergrenzen und Auswertung](PILOT_CASES.md)

## E7 · Qualifizierungsvorlagen für den lesenden Einsatz

Die [Ansicht](../src/KitGuide.tsx) unter `?contract=e7&kit=1` lädt einen separaten [Editor](../src/KitEditor.tsx) für die [synthetische Vorlage](../examples/e7/qualification-template.json). Die Vorgabe enthält die Rollen der sieben Prüfpaare und die Kennungen ihrer Belege. Ein Entwurf hält beide Sprachfassungen im Arbeitsspeicher des Tabs. Ein Import verwendet einen eigenen schreibgeschützten Puffer. Beim Speichern einer geöffneten Datei bleiben ihre Originalbytes erhalten. Wechselnde Eingaben erhalten getrennte Ergebnisse. Veraltete Prüfantworten werden verworfen.

Der [Prüfer](../contracts/e7/qualification-kit.ts) bindet das Paket an den extern vorgegebenen [Plan](../contracts/e7/qualification-plan.json). [Fallgenerator](../contracts/e7/change-cases.ts) und [Änderungsprüfung](../contracts/e7/change-trace.ts) werden auch von P4.29 verwendet. Der Prüfer berechnet die gültige Kontrolle einmal und ordnet sie jeder Anforderung unter eigener Testkennung zu. Sechs Gegenproben verändern je einen Sachverhalt. Die siebte prüft den späteren Widerruf am unveränderten Archiv. Jede Wiederholung prüft die erwartete Ursache. Erst danach erfolgt der Abgleich mit den eingetragenen Belegen.

Die [CLI](../scripts/check-kit.mjs) und die Oberfläche verwenden denselben begrenzten Eingabeleser und dieselbe Auswertung. Der [Python-Prüfer](../scripts/check-kit.py) rekonstruiert die festen Beispiele getrennt. Quelltextprüfsummen werden im Entwicklungsstand gegen die Git-Dateien geprüft. Im Browser werden der Plan und die tatsächlich berechneten Ergebnisse abgeglichen. Der Seitenaufruf benötigt weder Projekt-Worker noch IndexedDB oder einen Server für die Auswertung. [Protokoll und Grenzen](QUALIFICATION_KIT.md)

## E8 · Pilotübergabe im Browser

Die Route `?contract=e8` lädt den [Abnahmebogen](../src/HandoffGuide.tsx) als eigenes Modul. Der Tab arbeitet ohne Projekt-Worker und ohne Projektdatenbank. Ein eigener Entwurf, eine schreibgeschützte Eingabedatei und die mitgelieferten Beispiele bleiben getrennt. Nur die Spracheinstellung wird gespeichert. Aus einer vorherigen Auswertung lässt sich während eines neuen Prüflaufs kein Bericht herunterladen. Der Offline-Build enthält die benötigten Module und Referenzen.

[Browser und CLI](PILOT_HANDOFF.md) verwenden den [gleichen Prüfer](../contracts/e8/pilot-handoff.ts). Er prüft einmal je Modulinstanz die gebündelten Quellen gegen den fixierten [Plan](../contracts/e8/handoff-plan.json), einschließlich der Wiederholung des E7-Pakets für `CR-291`. Jede eingelesene Akte wird separat ausgewertet. Der Bericht enthält Kopien der Sollwerte. Die zeitlichen Grenzen werden dem Plan entnommen. Ein eigener [Python-Leser](../scripts/check-handoff.py) prüft die beiden mitgelieferten Bögen und den Beobachtungskatalog unabhängig vom TypeScript-Code.

Die Rücksicherung im E8-Profil verwendet [eigene synthetische Beobachtungen](../examples/e8/handoff-records.json) für `DEMO-EU/OrionCold`. Die [E6-Wiederanlaufübung](ENTERPRISE_RECOVERY.md) zu `tenant-orion/orion-gt` gehört zu einem anderen Projekt. Deren Belege können die sechs Pflichtpunkte nicht erfüllen. Betrieb, Lizenzierung und echte Nachweisablage verbleiben in der privaten Umgebung.

## E8 · Pilotarchiv in einer zweiten Sitzung

[ArchiveExport](../src/ArchiveExport.tsx) erhält die aktuellen Bogenbytes und bereitet in einem Durchgang Archiv und separaten Vergleichswert vor. Ein Eingabewechsel verwirft die Zuordnung zum vorigen Ergebnis. Die [Empfangsansicht](../src/ArchiveGuide.tsx) unter `?contract=e8&archive=1` lädt die Beispiele oder liest eine ausgewählte lokale Datei in den Arbeitsspeicher. Sie verwendet weder Werkstatt-Worker noch IndexedDB. Ein bereits geladener Prüfwert bleibt für den nächsten Dateivergleich aktiv. Nur zur aktuellen Eingabe gehörende Ergebnisse und Downloads erscheinen.

Der [gemeinsame Prüfer](../contracts/e8/pilot-archive.ts) trennt den [festen Plan](../contracts/e8/archive-plan.json) vom mitgelieferten Verzeichnis. Nach Prüfung des Verzeichnisses vergleicht er zehn Referenzen mit dem außerhalb der Lieferung fixierten Profil. Damit sind die mit der Anwendung ausgelieferten Referenzdaten und die empfangenen Quelldateien bytegleich. Die drei Leser für Auftrag, Vorlagen und Bogen werten die jeweiligen Eingabedateien aus. Der zwölfte Eintrag dient nur dem Vergleich mit dem neu berechneten Bericht.

Die [CLI](PILOT_ARCHIVE.md) verwendet dieselben Funktionen für Export und Prüfung. Der [zweite Leser](../scripts/check-archive.py) rekonstruiert den vollständigen Beispielfall separat. Übertragung, Vertrauensweg für den Prüfwert und Zugriff auf Originalsysteme liegen außerhalb der Anwendung.

## E8 · Störung und Rücknahme

Die Route `?contract=e8&runbook=1` lädt die [Übung](../src/RunbookGuide.tsx) bei Bedarf. Der Direkteinstieg öffnet kein Projekt. Die [Fallauswahl](../src/runbook-examples.ts) erzeugt aus der Referenz sieben Gegenproben. Für die offene Abweichung erzeugt sie mit `createPilotArchive` ein neues konsistentes Archiv, einschließlich des tatsächlich gesperrten Berichts. Der Regler verändert nur den Eskalationszeitpunkt. Bei einer verspäteten Antwort zeigt die Ansicht ausschließlich das Ergebnis zur aktuellen Auswahl. Der Weg zum Referenzarchiv und zurück bewahrt die Auswahl.

Der [Prüfer](../contracts/e8/pilot-runbook.ts) erhält das Protokoll samt Archivbytes und berücksichtigt ausschließlich die extern im Modul festgelegte Planfassung. `readPilotArchive` rekonstruiert den Auftrag, das Qualifizierungspaket und den Bogen. Der Prüfer gleicht vier Zeitpunkte mit der referenzierten Rücksicherung und die beiden Ereignisbelege mit den geprüften Dateiwerten ab. `check:runbook` nutzt dieselbe Implementierung. Der [zweite Leser](../scripts/check-runbook.py) ist auf den unveränderten Referenzfall begrenzt.

Die öffentliche Ansicht vergleicht importierte Bytes zunächst mit den lokal erzeugbaren Übungsfällen. Die Vorschau stammt nur aus diesem Katalog. Eine beliebige Eingabe liefert weder einen angezeigten Fremdtext noch einen exportierbaren Befund. Die CLI unterstützt darüber hinaus gezielte synthetische Mutationen.

## UX.01 · Arbeitsplatz und Fachansicht

[App](../src/App.tsx) trennt den Einstieg vom zuletzt besuchten Werkzeug. Beim Öffnen des [Arbeitsplatzes](WORKSPACE.md) bleibt die besuchte Ansicht verborgen im Tab. **Fortsetzen** zeigt dieselbe Instanz. Ein ausdrücklich gewählter Status oder ein Klick auf **Offene Aufgaben** initialisiert die jeweilige Ansicht erneut. Die Besuchsnummer trennt diese Einstiege auch nach einer manuellen Filteränderung.

[WorkspaceHome](../src/WorkspaceHome.tsx) verwendet die vorhandenen lesenden Worker-Abfragen `overview`, `tasks` und `audit` im aktiven Projekt. [Bereiche und Ziele](../src/workspace-home.ts) definieren die erlaubten lokalen Seiten und die unabhängigen Beispiele. Die isolierten Ziele erhalten ihre Sprachwahl über die URL. Das Projektfragment bleibt im Ursprungstab. Der Einstieg benötigt keinen WebM-Abruf.

Die letzte explizit gewählte Fachansicht steht je Projekt als bekannter Seitenschlüssel in `localStorage`. Bei einem fehlenden oder ungültigen Eintrag oder gesperrtem Speicher ist der Einstieg **Kalibrierdaten**. Der aktuelle Editorentwurf lebt ausschließlich im Arbeitsspeicher. [Workbench](../src/Workbench.tsx) ordnet die Eingaben dem Parameter zu. Variante, Revisionshash und Aufgabenkontext begrenzen die Wiederverwendung. Datenbankschema, Journal, Freigaben und Exporte bleiben unverändert.

### Gemeinsame Navigation und Beispielprojekt

`WorkspaceNav` bildet am Arbeitsplatz und auf allen Fachseiten dieselben Ziele ab. Die gewählte Seite bestimmt die beim Einstieg geöffnete Gruppe und `aria-current`. [SourceLinks](../src/SourceLinks.tsx) enthält auf allen Seiten nur die Links zu Quellcode, Lizenz und Drittanbieterhinweisen. [ActionButton](../src/ActionButton.tsx) erklärt mit [zweisprachigen Hinweisen](../src/i18n/hints.ts) den jeweiligen Sperrgrund und unterdrückt die Aktion. Die Prüfungen im Worker bleiben verbindlich.

Das erweiterte Projekt wird nur im leeren Stammspeicher oder über `createProject` mit `source: 'sample'` unter einer neuen Projekt-ID erzeugt. `source: 'copy'` kopiert weiterhin das aktive Projekt. Die Hashes der Erstellungsereignisse ordnen die englischen Beispieltexte zu. Eigene Aufträge mit denselben IDs bleiben unverändert.

Der Worker liefert eine Matrix nur für vollständige Treffer einer einzelnen numerischen Kennlinie oder eines Kennfeldes ohne Umrechnungstabelle, mit vorhandenen Achsen und höchstens sechs Zellen je Dimension. Die Achsenposition folgt dem Layout. Die Auswahl folgt dem Schlüssel und der tatsächlichen Position im gefilterten und sortierten Ergebnis. Die Daten bleiben auch bei einem Sprung auf die zweite Katalogseite adressgebunden.

## UX.02 · Suche im aktiven Kontext

[WorkspaceSearch](../src/WorkspaceSearch.tsx) öffnet einen nativen Dialog im Arbeitsplatz und in den Fachansichten. Bei einer Änderung verschwinden Ergebnisse anderer Anfragen sofort. Nach 110 ms Ruhezeit sendet der Dialog einen Leseauftrag mit Suchbegriff, Bereich, Seitenposition, aktiver Variante und erwartetem Journalstand. Er verwirft veraltete Antworten. Die Sprache ist unabhängig vom Suchschlüssel.

[Die Sitzung](../src/session.ts) prüft Variante und Journalstand vor Ausführung. Die [lokale Suche](../src/workspace-search.ts) verwendet den Parameterindex und die Ereignisfilter der [Projektion](../src/projection.ts), die Aufgaben des geladenen Projekts und ausschließlich die Verzeichnisfunktion `list` für die weiteren Projekte. Die Rückgabe beschränkt sich auf bis zu vier Treffer pro Gruppe. Die Treffer enthalten weder Rohwerttabellen noch Berichtsdateien. Ein separates [Verzeichnis von Beispielen](../src/search-examples.ts) verweist ausschließlich auf bestehende Routen.

Die Werkstatt hält bei einem Suchsprung das Ausgangsformular ausgeblendet im Tab. Die gewählte Ansicht erhält die Katalogposition, Aufgabenkennung oder den vollständigen Ereignishash. Fachliche Aktionen laufen weiter über die bestehenden Rollen- und Versionsprüfungen. Die Rückkehr entfernt die jeweils letzte Ansicht. Bei normaler Bereichswahl, geändertem Journalstand oder Variantenwechsel endet die Folge. Die Suchfolge ist kein dauerhaft gespeicherter Navigationsverlauf.

## UX.03 · Fokus und Statusmeldungen

[useDialog](../src/workspace.tsx) setzt das erste Fokusziel vor `showModal()`. Der Suchdialog beginnt im Suchfeld, die anderen Werkstattdialoge bei der verfügbaren Schließen-Taste. Der Aufräumschritt schließt den nativen Dialog vor dem Entfernen aus dem DOM. Dadurch erhält der Aufrufer bei Abbruch den Fokus zurück. Das mobile Menü bleibt hinter dem Datenschutzdialog geöffnet.

Bei einem [Suchsprung](../src/App.tsx) merkt sich der Tab im jeweiligen Verlaufseintrag zusätzlich zum Entwurf das ursprüngliche Bedienelement. Bei der Rückkehr wird es erst nach dem Einblenden fokussiert. Kann es den Fokus nicht mehr erhalten, dient die Überschrift als Ersatz. Diese Referenzen verlassen den Tab nicht. Beim Öffnen eines Treffers bleibt die Überschrift sichtbar, auch wenn der Katalog später eintrifft.

[Der Editor](../src/Workbench.tsx) erzeugt eindeutige IDs für Vorschau, Bereich, Eingaben und Farbverlauf je Instanz. Dadurch bleiben Bezüge auch mit ausgeblendeten Entwürfen eindeutig. Der sichtbare Wert und die Feldbeschreibung reagieren sofort. Eine eigene Statusregion übernimmt die Vorschau nach 350 ms ohne Änderung. Die [Suche](../src/WorkspaceSearch.tsx) hält ihre Statusregion beim Ersetzen der Trefferliste im DOM. So können Trefferzahl, Anfangsposition, Leermeldung und Fehler ohne Fokuswechsel gelesen werden.

Die Prüfhilfen laufen außerhalb der ausgelieferten Anwendung. Projektformat, Worker-Protokoll, Rechte und Journal bleiben unverändert. [Prüfumfang und offene Nachweise](ACCESSIBILITY.md)

## UX.04 · Ein Archiv als Quelle der Führung

[Die Route](../src/main.tsx) lädt [GuidedTrace](../src/GuidedTrace.tsx) für Links mit `guide` separat. Der Arbeitsplatz, **Pilot & Nachweise** und die Suche öffnen das Beispiel im selben Tab. Es verwendet weder die Projektverwaltung noch den SQLite-Worker. Die technische E7-Ansicht und die beiden E8-Ansichten bleiben eigene Ziele.

[Das Lesemodell](../src/guided-trace.ts) prüft das eingebettete Archiv und den mitgelieferten Prüfwert mit `readPilotArchive`. Erst danach liest es die eingebettete `trace.json` für beide Zeitpunkte mit `readChangeTrace`. Es vergleicht Kontext, Auftragsversion, den vom Übergabepunkt `ORDER` erwarteten Hash, die kanonische historische Entscheidung und die aus den Fahrzeugpfaden ermittelte Nachprüfung. Ein unerwarteter Prüfstatus unterbricht die Darstellung. Der erwartete Widerruf ist dagegen Gegenstand von Schritt 6.

Die Zuordnung von Schritten und Originaldateien liegt in `evidenceNames`. Die Vorschau darf Felder aus dem geprüften Dokument auswählen. Der Download encodiert den vollständigen, unveränderten Dateitext als UTF-8. Die Prüfsumme gilt für diese Bytes. Die [Sprachtexte](../src/i18n/guided-trace.ts) sind über den Schritttyp gekoppelt und gehen in keine Prüfsumme ein.

Die URL enthält nur Übungskennung, Sprache und Navigationszustand. Ein Schrittwechsel erzeugt einen Eintrag in der Browserhistorie. Die Auswahl von Fahrzeug oder Datei ersetzt den aktuellen Eintrag. Der Rücksprung zum Auftrag trägt zusätzlich den Ursprung `vehicles` oder `withdrawal`. Bei einem Schrittwechsel schließt eine offene Belegansicht. Die Überschrift erhält den Fokus. Die Statusregion aktualisiert einen einzigen Textknoten.

## UX.05 und UX.07 · Lernzentrum und Navigation

Die [Navigation](../src/navigation.tsx) folgt internen Links im aktuellen Dokument. Die [Routen](../src/main.tsx) laden die Zielansicht bei Bedarf. Ein bereits gestartetes Arbeitsprojekt bleibt währenddessen ausgeblendet und für Tastatureingaben gesperrt. Offene Dialoge pausieren. Bei der Rückkehr stellt die Navigation Fokus und Scrollposition wieder her, soweit das Ziel noch existiert. Für den Winterversuch erzeugt [createEngine](../src/workspace.tsx) einen eigenen Worker. Er wird beim Verlassen beendet. Nur bereits besuchte Formulare für Qualifizierung, Übergabe und Betriebsprobe bleiben während eines solchen Ausflugs über React Activity erhalten. Die Trennung der Ansichten ist keine Sicherheitsgrenze.

Der Verlauf speichert als Rücksprunghilfe nur die Anzahl interner Schritte. **Zurück zur Werkstatt** geht von einer laufenden Sitzung zum ursprünglichen Eintrag, bei Direkteinstieg zur lokalen Werkstatt. Die Zurück-Taste des Browsers geht jeweils einen Eintrag zurück. Ziel-URLs von Beispielen enthalten weder Projektfragment noch Entwurf. Neuladen und Schließen verwerfen ungespeicherte Eingaben. Modifizierte Klicks, Downloads, externe Links, Projekttabs und die getrennte Erstnutzung behalten das normale Browserverhalten.

[Folgen](../src/learning/episodes.ts) und [Kurzvideos](../src/learning/shorts.ts) teilen sich den Player. `chapter` bezeichnet einen Schlüssel in der gewählten Aufnahme. Die Kurzvideos haben Schlüssel wie `step-02`. Doppelte Parameter, gemischte Film- und Folgenadressen, Projektfragmente und fremde Kapitel sperren die Wiedergabe.

Die Kapitel haben einen gemeinsamen Zeitbezug für beide Sprachen. Die [Formatfunktionen](../src/learning/format.ts) erzeugen zwei WebVTT-Spuren. Das native Video meldet die Zeit an die Textansicht. Eine manuelle Kapitelwahl pausiert das Video und springt auf den Anfang des gewählten Abschnitts. Ein Sprachwechsel behält dasselbe Video. Die URL übernimmt das aktuelle Kapitel über `replaceState`.

Der [Recorder](../scripts/record-demos.mjs) steuert die Anwendung mit [Playwright](../scripts/learning-scenes.mjs). Jede Aufnahme erhält einen [Prüfwert](../scripts/learning-proof.ts) über ihre Texte, Zeitachse, Szenen, Schnitt und ausgewählte Beispiel- und UI-Dateien. Vite berechnet ihn aus den aktuellen Quellen. Der [Build](../scripts/check-learning.mjs) prüft Zuordnung, Dateilänge und SHA-256 gegen die Aufnahmeverzeichnisse für [Folgen](../src/learning/recordings.json) und [Kurzvideos](../src/learning/short-recordings.json). Die Browserfälle kontrollieren zusätzlich die tatsächlich erreichbaren Ziele und Ergebnisse. Der Prüfwert deckt keine beliebigen Änderungen an der Oberfläche ab.

Der [Videospeicher](../src/learning/media.ts) prüft beim Einstieg nur, ob für die gewählte Datei eine lokale Kopie vorhanden ist. Die Installation des Service Workers lässt alle WebM-Dateien aus. Erst **Video abspielen** oder **Offline speichern** liest die Bytes aus der Kopie oder vom eigenen Host. Die App prüft Größe und SHA-256 vor der Verwendung und die Dauer vor dem Abspielen. Nur `media-src` erlaubt hierfür zusätzlich `blob:`. Beim Schließen oder Verlassen werden Medien- und Untertitel-URLs freigegeben.

Eine Offline-Kopie liegt unter dem absoluten Dateipfad im Cache `SolveEtCalibra.learn.v1:` mit der Basisadresse des jeweiligen Deployments. Das trennt die Folgen von der Versionsbereinigung des App-Caches und von den Projektdaten. Bei einer nicht mehr passenden Kopie stoppt die Wiedergabe, bis der Anwender die Kopie entfernt und die neue Folge anfordert.

## UX.06 · Beobachtung außerhalb des Projekts

[Arbeitsauftrag und Moderation](../src/first-use/FirstUse.tsx) laden über `first-use=task` bzw. `first-use=observe` vor den Projektansichten. Die [Routenprüfung](../src/first-use/route.ts) akzeptiert zusätzlich nur einmal `lang=de` oder `lang=en`. Bei Mehrdeutigkeit bleibt das Projekt geschlossen. Erst der explizite Link auf dem Arbeitsauftrag öffnet den normalen Arbeitsplatz in einem neuen Tab. Beide Rollen sind öffentlich erreichbar. Sie bilden keine Zugriffskontrolle.

Die Moderation führt eine Reihe im Arbeitsspeicher. Eine Sitzung wechselt von der Vorbereitung über die Zeitmessung zur Auswertung. Die Zeitmarken beziehen sich auf `performance.now()` beim Start. Nach Abschluss gelangt der geprüfte Eintrag in die Reihe. Der Sprachwechsel ändert weder die Sprache des erteilten Auftrags noch die Zeitmessung. Es gibt keine Kopplung an den Browser der Testperson, an die Projektdatenbank oder an das Journal.

Die App übernimmt die Revision aus dem Quellcode-Link des Builds. Ohne 40-stellige Commit-ID bleibt nur der Probelauf. In einer leeren Ansicht kann die Moderation eine explizit ausgewählte Protokolldatei desselben Stands laden. Der [CLI-Prüfer](../scripts/check-first-use.mjs) akzeptiert auch abgeschlossene frühere Stände. Beide verwenden den [begrenzten JSON-Leser](../contracts/json.ts), dasselbe Schema und dieselbe Wertung. Der Kurzbericht entsteht aus einer Positivliste von Kennzahlen. Es gibt keine automatische Veröffentlichung oder Wiederherstellung.

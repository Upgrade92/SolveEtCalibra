# Architektur und Vertrauensgrenzen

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

Der Browser hält genau ein aktives Projekt mit mehreren xCUs. Eine Projektkopie lässt sich als Snapshot austauschen. Der Empfänger prüft die Herkunft separat. Es gibt keine zentrale Identität, Synchronisation oder Verbindung zum Fahrzeug. Die vier lokalen Rollen sind Prozesssimulationen innerhalb eines vertrauenswürdigen Browserprofils. Eine unabhängige Freigabe erfordert einen externen Identitäts- und Signaturnachweis.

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

Die normative DDL steht unten. Jeder Snapshot bildet ein Projekt ab. Ein nummeriertes Journal enthält vollständige, typgeprüfte Kommandos, Benutzerkennung, Zeitpunkt, Begründung, Warnung und Vorgänger. Die Projektionen dienen Abfragen und sind aus dem Journal reproduzierbar. Die Hashfolge ordnet auch Operationen über xCU-Grenzen hinweg. Ein fachlicher Vorgänger verweist zusätzlich auf die konkrete Basisrevision. Das Schema steht nur beim Anlegen oder Wechsel im Kommando. Eine Delta-Revision persistiert nur die veränderten Rohwerte. Der effektive Stand wird für die Anzeige aufgelöst.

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
PRAGMA user_version=1;
CREATE TABLE actor(id TEXT PRIMARY KEY, role TEXT NOT NULL) STRICT;
CREATE TABLE journal(seq INTEGER PRIMARY KEY, hash TEXT UNIQUE NOT NULL, actor TEXT NOT NULL REFERENCES actor(id), body TEXT NOT NULL, warning INTEGER NOT NULL CHECK(warning IN (0,1))) STRICT;
CREATE TABLE variant(id TEXT PRIMARY KEY, xcu TEXT NOT NULL, base TEXT REFERENCES revision(hash)) STRICT;
CREATE TABLE revision(hash TEXT PRIMARY KEY REFERENCES journal(hash), variant TEXT NOT NULL REFERENCES variant(id), parent TEXT REFERENCES revision(hash), schema_id TEXT NOT NULL REFERENCES journal(hash)) STRICT;
CREATE TABLE patch(rev TEXT REFERENCES revision(hash), parameter TEXT, raw REAL NOT NULL, PRIMARY KEY(rev,parameter)) STRICT;
CREATE TABLE decision(id TEXT PRIMARY KEY REFERENCES journal(hash), rev TEXT NOT NULL REFERENCES revision(hash), kind TEXT NOT NULL CHECK(kind IN ('approve','release'))) STRICT;
CREATE TABLE vehicle(id TEXT PRIMARY KEY, event TEXT NOT NULL REFERENCES journal(hash)) STRICT;
CREATE TABLE member(vehicle TEXT REFERENCES vehicle(id), xcu TEXT, rev TEXT NOT NULL REFERENCES revision(hash), PRIMARY KEY(vehicle,xcu)) STRICT;
CREATE TRIGGER immutable_update BEFORE UPDATE ON journal BEGIN SELECT RAISE(ABORT,'IMMUTABLE'); END;
CREATE TRIGGER immutable_delete BEFORE DELETE ON journal BEGIN SELECT RAISE(ABORT,'IMMUTABLE'); END;
```

Bei Rekonstruktion Projektionen in topologischer Reihenfolge oder mit aufgeschobener FK-Prüfung innerhalb einer Transaktion einfügen. SQL-Aktionen ausschließlich über eigene Statements. Fremde SQLite-Dateien im Worker auf Format, Größe, feste Tabellen und Integrität prüfen, Journal extrahieren, in frischer Datenbank erneut ausführen und Projektionen verifizieren. JSON ist das kanonische Austauschformat. SQLite ist bei gepinnter Engine und identischer Einfügereihenfolge reproduzierbar. Fehler lassen das vorherige Projekt aktiv.

OPFS nutzt vollständige SQLite-Abbilder über austauschbare Dateischreiber. Falls OPFS beim ersten Zugriff fehlt, speichert IndexedDB das Abbild in einer Transaktion. Speicherauswahl persistent festhalten. Speicherfehler melden, keine automatische Rücksetzung bei Korruption. Web Locks serialisieren Schreiber, vor dem Austausch den erwarteten lokalen Stand abgleichen. Nach Browserbereinigung ist nur ein gesicherter Export wiederherstellbar.

## Worker-Protokoll

Ein lokaler Client serialisiert Anfragen mit eindeutiger numerischer ID. Jede Nachricht enthält eine Operation und deren Nutzdaten. Antworten enthalten dieselbe ID und entweder Ergebnis oder Fehler. Veraltete Antworten verwerfen. Ein Worker-Abbruch erfordert Neuöffnung des letzten persistenten Stands. Projektänderungen verwenden eine private Kandidatenstruktur. Die UI bestätigt erst nach erfolgreichem Speichern.

| Operation | Eingabe | Ergebnis |
| --- | --- | --- |
| open | keine | geprüfter Stand und Speicherart |
| select | Varianten-ID | ausgewertete Variante |
| apply | Akteur, Begründung, typisiertes Kommando und erwarteter Endhash | aktualisierte Projektion und Journal |
| reset | Administration, A2L und Projektkennung | neues lokales Projekt nach Bestätigung |
| import | Ziel, Text und Dateityp | geprüftes Schema oder Änderungsvorschlag |
| merge | zwei Revisionszweige | sortierte Werte und Konflikte |
| export | Ziel und Format | Bytes und SHA-256 |
| restore | Snapshot und erwarteter Stand | validierter Ersatz nach Bestätigung |

Der Domänen-Worker führt auch die Statistik aus. Für große Merges gehen disjunkte lexikografisch sortierte Schlüsselbereiche an bis zu vier Worker. Die Zusammensetzung folgt der Bereichsfolge. Keine Zeit- oder Zufallsdaten als implizite Eingaben der Domäne. Eine Grenze für Bytes, Blocktiefe und Anzahl Parameter schützt den Speicher. 16,7 ms pro Frame sind ein Messziel auf definierter Referenzhardware.

## Reifegrad und Freigabe

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> COMMITTED: gültige Änderung und Kommentar
  COMMITTED --> REVIEW_REQUIRED: offener CB-Hinweis
  REVIEW_REQUIRED --> APPROVED: Authority für diesen Hash
  COMMITTED --> RELEASED: Pilot und Prüfung bestanden
  APPROVED --> RELEASED: Pilot und Prüfung bestanden
  RELEASED --> [*]
```

DRAFT ist ein flüchtiger Vorschlag. Die Statusanzeige entsteht aus unveränderlichen Ereignissen. Eine weitere Bearbeitung beginnt einen neuen Entwurf mit Verweis auf den Vorgänger. Unvollständige Werte und Prüfbefunde sperren die Freigabe. Ein Fahrzeug referenziert feste freigegebene Hashes je xCU.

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

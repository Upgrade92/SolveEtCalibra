# P4.21 · Lokales Austauschprofil 1

[Werkstatt](https://upgrade92.github.io/SolveEtCalibra/) · [A2L](../examples/e4/bench.a2l) · [Parameterwerte](../examples/e4/values.hex) · [HEX-Original](../examples/e4/bench.hex) · [S-Record-Original](../examples/e4/bench.s19) · [Prüfbericht](VALIDATION.md)

Alle vier Dateien sind synthetisch und in der Werkstatt unter **Import → E4 · Beispieldateien** verfügbar. Die Werkstatt liest ausschließlich lokale Dateien. Die Beispiele enthalten keine lauffähige Firmware. Für die Erprobung eine Projektkopie verwenden.

Der [E7-Rundlauf](EXCHANGE_ROUNDTRIP.md) verwendet dieselben Eingangsdaten. Er vergleicht die CDFX-Übergabe mit einer getrennten synthetischen Rückmeldung und zeigt, wie ein identischer Anzeigetext einen geänderten Rohwert verdecken kann.

## Rundlauf in der Werkstatt

1. Als **Kalibrierpilot** zuerst `bench.a2l` als neue xCU-Variante importieren. Die voreingestellte Varianten-ID muss frei sein. Anschließend `values.hex` in diese Variante importieren. Beide Schritte benötigen einen Kommentar.
2. Unter **Kalibrierdaten** nach `Torque[4]` suchen. Erwartet werden 300 Nm bei 1.500 rpm und 30 °C. Unter **Export → CDFX · Profil 1** die Datei sichern.
3. Bei `Mode` den Tabellentext `Off & idle` eingeben, den angebotenen Rohwert 0 übernehmen und mit Kommentar speichern. Bei `Band` kann `Hot` keinen einzelnen Rohwert vorgeben. Die Eingabe eines ausdrücklichen Rohwerts bleibt möglich.
4. Über **Import** die CDFX-Datei auswählen, die Anzahl der Werte und Metadatensätze prüfen und mit Begründung übernehmen. `Mode` steht wieder auf `Drive`. Der erneute CDFX-Export ist bytegleich. Ein Import ohne jede Änderung erzeugt keinen neuen Journalstand.
5. Unter **Prüfung** die Variante als Pilot mit Kommentar freigeben. Falls das gewählte Projekt offene Reviewpflichten hat, muss die Prüfstelle diese zuvor bearbeiten. Unter **Export → HEX / S-Record · Bestehende Datei patchen** eines der beiden `bench`-Abbilder wählen. `Torque[0], Torque[1]` angeben. Nur für diese synthetischen Testdateien ist hier bekannt, dass keine zusätzliche Integritätsprüfung gilt. Prüfen, beide SHA-256-Werte vergleichen und die Kopie speichern.

Die beiden `bench`-Abbilder enthalten absichtlich auch fremde Bytes. Sie gehören in die Patch-Funktion. Der gewöhnliche Werteimport lehnt fremde Adressen ab. Der gewöhnliche HEX- oder S19-Export erzeugt weiterhin ausschließlich ein neues Parameterabbild.

## Festgelegte Sollwerte

| Gegenstand | Vertrag |
| --- | --- |
| `Torque` | Kennfeld 3 × 2, UWORD, Big Endian, erste Zelle bei `0xFFFE`. X läuft zuerst. Zeile 1 enthält 10, 20, 30, Zeile 2 enthält 40, 300, 60 Nm. `Torque[4]` liegt bei `0x10006` und enthält `01 2C`. |
| X über `Speed` | Drei gemeinsame Stützstellen, UWORD, Little Endian ab `0x10010`. Rohwerte 100, 150, 200 mit Faktor 10 ergeben 1.000, 1.500, 2.000 rpm. |
| Y über `Air` | Zwei feste Stützstellen mit Anfang 5 und Abstand 10. Faktor 2 ergibt 10 und 30 °C. |
| `Mode` | SBYTE bei `0x10020`. Die Rohwerte −1, 0 und 1 bedeuten `Cold`, `Off & idle` und `Drive`. Jede Lücke sperrt die Eingabe. |
| `Band` | SBYTE bei `0x10021`. 0 bedeutet `Stop`, 10 bis 19 `Warm` und 21 bis 30 `Hot`. Der Rest ergibt `Other`. Im Beispiel ist der Rohwert 22. |
| Patch | In beiden Originalen liegt ab `0xFFFD` die Folge `AB FF EE 11 22 CD`. Die Kopie enthält `AB 00 0A 00 14 CD`. Vier Bytes in drei Datensätzen ändern sich. Erstes und letztes Byte, Startinformationen und vorhandener S0-Header bleiben erhalten. |
| Toleranz | Null Abweichung bei Adresse, Speicherbyte und darstellbarem Rohwert. Für CDFX gilt die reproduzierbare dezimale Darstellung des JavaScript-Zahlenwerts. Keine Rundung über Anzeigepräzision oder Ländereinstellungen. |

## A2L.01 · Lokale Quellen für dasselbe Profil

Das [Vier-Dateien-Beispiel](A2L_INCLUDES.md) zerlegt die Beschreibung dieses Prüfstands in `workshop.a2l`, `module.inc`, `scales.inc` und `parameters.inc`. Für beide Fassungen gelten die Sollwerte der Tabelle. Dasselbe `values.hex` befüllt beide Varianten. `npm run check:exchange` prüft beide Fassungen gegen dieselben festgelegten Bytes und Adressen.

Die A2L-Ausgabe ist der expandierte Text des gewählten Moduls samt Projektrahmen. Die Einfügung von Zeilenumbrüchen und die Modulauswahl beeinflussen seine SHA-256. Für den CDFX-Rückimport ist genau dieser Text maßgeblich. Bei bildabhängigen Layouts kommt der aufgelöste Speicherplan hinzu. Eine semantisch gleichwertige Einzeldatei mit anderer Prüfsumme ist kein zulässiges Rückimportziel. Die Originalprüfsummen sichern gesondert die gelieferten Dateien. Die bisherigen E4-Beispiele bleiben unverändert.

## A2L und Tabellen

Die [Definitionen](../src/formats.ts) ergänzen das [bisherige Profil](../README.md#unterstütztes-datenprofil). `VALUE`, feste Blöcke und direkte Layouts bleiben unterstützt. Für `CURVE`, `MAP`, `CUBOID`, `CUBE_4` und `CUBE_5` müssen genau eine bis fünf Achsen mit positiver Länge vorliegen. Eine zusätzliche `MATRIX_DIM` muss in jeder Dimension mit den Achsen übereinstimmen. Eine identische Elementanzahl allein genügt nicht. Die Obergrenze beträgt 100.000 aufgelöste Werte.

- Die numerischen Schlüssel `Name[i]` folgen der Speicherreihenfolge. `ROW_DIR` lässt X zuerst laufen, `COLUMN_DIR` Y vor X. Weitere Dimensionen folgen in deklarierter Reihenfolge. Die Anzeige nennt nullbasierte Indizes und bei beschriebenen Achsen den physikalischen Stützpunkt.
- `COM_AXIS` benötigt eine eindeutige `AXIS_PTS_REF` im selben Modul. Eingangsgröße, Umrechnungsmethode, Anzahl und Grenzen müssen übereinstimmen. `INDEX_DECR` kehrt die Speicherreihenfolge der Achsenwerte um. Bei gemeinsam genutzten Achsen müssen die logischen physikalischen Werte streng steigen. Fehlende Werte und Befunde wie `AXIS_ORDER` sperren die Freigabe.
- Im [festen Profil für `STD_AXIS`](A2L_STD_AXIS.md) liegen die Stützstellen in einem direkten Kennlinien- oder Kennfelddatensatz. `FIX_NO_AXIS_PTS_X` bzw. `FIX_NO_AXIS_PTS_Y` und `AXIS_DESCR` müssen die gleiche feste Zahl vorgeben. Die Positionen von `AXIS_PTS_X`, `AXIS_PTS_Y` und `FNC_VALUES` bestimmen die Speicherreihenfolge. Jeder eingebettete Punkt ist ein eigener Wert mit eigener Adresse. Beim Bildimport alle eingebetteten Achsen eines berührten Datensatzes mitliefern.
- `FIX_AXIS` verwendet genau eine der drei Quellen. Bei `FIX_AXIS_PAR` ist der Schritt eine Zweierpotenz mit Exponent 0 bis 31, bei `FIX_AXIS_PAR_DIST` ein positiver Abstand. `FIX_AXIS_PAR_LIST` enthält genau die angegebene Zahl interner Stützwerte. Das Profil skaliert diese Werte vor der Prüfung von Grenzen und Reihenfolge. Tabellen als Umrechnung einer festen Achse sind ausgeschlossen.
- `TAB_VERB` verweist auf `COMPU_VTAB` oder `COMPU_VTAB_RANGE`. Zulässig sind ganzzahlige, für den Typ darstellbare Schlüssel oder geschlossene Intervalle ohne Überlappung. Ohne `DEFAULT_VALUE` sperrt eine Lücke. Die Rückrichtung verlangt genau einen expliziten Einzelwert. Mehrfache Texte, echte Intervalle und der Default-Text liefern keinen automatischen Rohwert. Für Grenzprüfungen gilt der numerische Code. Textkategorien erhalten keine statistische Ausreißerwertung.
- Abweichende Achsendefinitionen, Speicherreihenfolgen und Texttabellen verhindern eine stille Wertübernahme bei Schemawechsel. Unbekannte wertbestimmende Zusätze an unterstützten Definitionen können auch das Öffnen älterer Projekte verhindern. Bestehende Sicherungen vor einer Migration aufbewahren.

## A2L.03 · Bitfelder

Ein direktes, vorzeichenloses `VALUE` mit `BIT_MASK` darf ein Wort mit anderen disjunkten Masken desselben Typs und derselben Bytefolge teilen. Pro vollständigem Wort zählt der Import die Speicherbytes einmal. Das [Beispiel](A2L_BIT_MASK.md) enthält zwei Felder auf zwei Bytes. Die Umrechnung arbeitet auf den nach rechts verschobenen Feldwerten.

Ein gewöhnlicher HEX- oder S19-Export verlangt alle Feldwerte und bei nicht belegten Bits deren Originalzustand aus dem bestätigten Bildimport. Die logischen Werte in CDFX reichen zur Rekonstruktion einer Lücke auch dann nicht aus, wenn die ursprünglichen Bits null waren. JSON und SQLite behalten diese Bits über das Journal. Änderungen der A2L verwerfen den bisherigen Rest. Eine Patch-Kopie bezieht sämtliche nicht gewählten Bits direkt aus dem Patch-Original.

## A2L.04 · Gemeinsamer Import von Struktur und Werten

Bei [bildabhängigen Kennlinien und Kennfeldern](A2L_DYNAMIC_LAYOUT.md) erwartet die Werkstatt die Beschreibung und das vollständige Parameterabbild gemeinsam. `AXIS_DESCR` und gegebenenfalls `MATRIX_DIM` geben die Kapazität vor. `NO_AXIS_PTS_X` und `NO_AXIS_PTS_Y` liefern die aktuelle Belegung. Nur aktive Zellen erscheinen als Parameter. `STATIC_RECORD_LAYOUT` erhält den Abstand anhand der Kapazität. Die Vorschau unterscheidet bei `PWORD` und `PLONG` die Adresse des Zeigers von seinem Ziel.

Für eine Änderung von Anzahl oder Zeiger die Kombination erneut vorlegen und eine neue Variante oder eine Migration wählen. Eine Migration übernimmt die Werte der gelieferten Datei. Ein einzelnes Parameterabbild zum vorhandenen Schema muss alle bildabhängigen Datensätze einschließlich ihrer unveränderten Steuer- und Restbytes enthalten. Die Patch-Kopie prüft die Steuerfelder, erhält aber die Füll- und Reservebytes des jeweiligen Ziels.

## A2L.05 · Formeln und Parameterabbild

[`FORMULA` und `FORMULA_INV`](A2L_FORMULA.md) können Messwerte aus einem gemeinsam ausgewählten vollständigen Parameterabbild vor der Übernahme sichtbar machen. Pro Beispiel ergeben die Bytes `78 01 40` die Rohcodes 120 und 320. CDFX enthält 144 l/h und 40 °C sowie die gebundenen Rohdaten. Eine reine Lesevorschau erzeugt keinen Export. Ein unzulässiger Sollwert wird zurückgewiesen.

Beide Formeln gehören zur Schemaprüfung. Bei geänderten Ausdrücken ist das frühere CDFX-Dokument nicht mehr dem aktiven Schema zugeordnet. Ein HEX- oder S19-Patch übernimmt nur die ausdrücklich gewählten Rohbytes oder Maskenbits und erhält die übrigen Daten des Ziels.

## A2L.06 · Diagnose vor dem Austausch

Der [Kompatibilitätsbericht](A2L_COMPATIBILITY.md) bezieht sich auf ein ausgewähltes Modul, seine lokalen Quellen und ein gegebenenfalls benötigtes Parameterabbild. Ein externer Sollbestand `*.reference.json` bindet die Eingabedateien, Objektarten und Zelladressen an das Profil `A2L.06/1`. Die Diagnose erzeugt einen eigenen JSON-Bericht. Dieser gehört weder zum Projektimport noch in die CDFX-Übergabe. Die Gegenprobe im Zielwerkzeug bleibt erforderlich.

## A2L.07 · Vollabbild im Lesemodus

[Die Vollabbildprüfung](PARTIAL_IMAGE.md) benötigt eine separat bestätigte Basisadresse, Zielkennung und Kartenprüfsumme. Sie vergleicht das Modul mit der Karte und liest alle vereinbarten Zellen aus genau einem HEX-, S-Record- oder BIN-Abbild. HEX und S-Record verlangen das Profil `A2L.07/1`. BIN verlangt `A2L.07b/1` mit bestätigten Dateibereichen, absoluten Zieladressen und einer Prüfsumme je Block. Der Bericht weist auch belegte Fremdbereiche und Lücken je Segment aus. Er enthält keine Originalbytes dieser Bereiche. Die Funktion erteilt kein Import- oder Patch-Ticket. Die beiden älteren `bench`-Patchbeispiele besitzen keine passende Zielkennung und Segmentkarte.

## CDFX · Profil 1

[ASAM MCD-2 MC](https://www.asam.net/standards/detail/mcd-2-mc/) und die [öffentlich beschriebene CDF-Struktur](https://www.asam.net/standards/detail/cdf/wiki/) dienen als fachliche Referenzen. [SEC-CDFX/1](../src/cdf.ts) ist ein enges Projektprofil. Eine XSD-Validierung, allgemeine CDF-Kompatibilität und ein Rundlauf in kommerziellen Werkzeugen sind nicht belegt.

- UTF-8 ohne BOM, LF einschließlich Abschlusszeile, höchstens 16 MB. Ein `MSRSW`-Dokument enthält einen `SW-INSTANCE-TREE` für eine xCU. Skalar, Block bis drei Dimensionen, Kennlinie, Kennfeld und gemeinsame Achse sind abgebildet. Höherdimensionale Kennfelder bleiben auf A2L und Speicherabbilder beschränkt.
- `SW-VALUE-CONT` enthält die physikalischen Zahlen oder Texte, die Einheit und gegebenenfalls die Dimensionen. Gruppen bilden Zeilen mit X als schnellster Achse. Feste und eingebettete Achsen werden als explizite physikalische Listen dargestellt, gemeinsame Achsen als Referenzen. Eingebettete Punkte haben zusätzlich Rohwerte, Adressen und ggf. Metadaten in `sec-data`. Sie erhalten keine eigene XML-Instanz. Die Original-A2L bindet die Speichersemantik.
- Die XML-Verarbeitungsanweisung `sec-data` enthält kanonisches JSON mit `profile`, `xcu`, `schema` als SHA-256 des ausgewählten A2L-Quelltexts (bei A2L.04 des kanonischen Objekts aus `source` und `plans`), `cells` mit Adresse und Rohwert pro Schlüssel sowie `meta` mit Kennzeichnungen und Attributen. Sie erhält auch den konkreten Rohwert mehrdeutiger Texte. Bei fehlender Erweiterung scheitert der Import. Eine allgemeine Rückrechnung aus physikalischen Texten findet nicht statt.
- Der Worker prüft die Angaben gegen die aktive Definition und erzeugt alle XML-Elemente neu. Nur bei exakter Bytegleichheit entsteht eine Importvorschau. Abweichende Leerzeichen, andere Kategorien, zusätzliche Elemente, DTDs und externe Referenzen werden nicht übernommen. Die Werkstatt ruft keine externen XML-Ressourcen ab.
- Die Übernahme verlangt Pilot oder Administration und eine Begründung. Sie aktualisiert die Werte und mitgelieferten Kennzeichnungen und Attribute gemeinsam. Fehlende bisherige Metadatenschlüssel verhindern das Ersetzen. Regulierte Änderungen behalten ihre Reviewpflicht. Die lokale Historie, Benutzerrechte und Freigabeentscheidungen sind kein Teil der Datei. Für vollständige Sicherungen JSON oder SQLite verwenden.

## Patch-Kopie

Für eingebettete Achsen prüft die Werkstatt vor der Ausgabe für jeden berührten Datensatz, ob die entstehende Kopie sämtliche eingebetteten Stützstellen des freigegebenen Stands bytegenau enthält. Auch eine ausgelassene Stützstelle kann die Ausgabe mit `PATCH_AXIS` sperren. [Beispiel mit drei geänderten Bytes](A2L_STD_AXIS.md#festgelegter-speicherplan).

[patch.ts](../src/patch.ts) prüft sämtliche Datensätze vor der Textänderung. Die angeforderten Schlüssel müssen eindeutig, vollständig und im freigegebenen Stand vorhanden sein. Erforderliche Byteadressen dürfen auch über Satzgrenzen verteilt sein. Doppelt gelieferte Adressen, überlappende Bitmasken, Adresslücken oder fehlerhafte Eingangssummen sperren die gesamte Ausgabe. Für nicht ausgewählte Bereiche sind Lücken zulässig.

Bei Intel HEX ändern sich nur Datenfelder vom Typ 00 und deren Satzprüfsummen, bei S-Record die betroffenen S1-, S2- und S3-Daten und Summen. Die ursprüngliche Schreibweise unveränderter Zeichen, Adresssätze, Header, Zähler, Startinformationen, Leerraum und Zeilenenden bleiben erhalten. Der Worker liest die fertige Datei erneut und prüft jeden adressierten Wert. Ohne Werteänderung sind beide Dateien bytegleich.

**Stopp bei unbekannter Abdeckung.** Die Bestätigung stammt vom Bediener. Das Programm erkennt keine herstellerspezifischen Signaturen oder zusätzlichen Prüfsummen und erneuert diese nicht. Es prüft weder die reale Zielhardware noch die Zugehörigkeit eines Originalabbilds zu einer ECU. Eine passende Adresse allein reicht für den Einsatz am Fahrzeug nicht aus. Das Werkzeug dient der lokalen Dateiprüfung.

## Unabhängige Gegenproben

`npm test` verwendet für die [Dateiprüfung](../scripts/read-exchange.py) zusätzlich Python 3 mit Standardbibliothek. Der Referenzleser ist für die synthetischen Testdateien vorgesehen. Mit GNU Binutils und Python 3 führt `npm run check:exchange` einen [zusätzlichen Adressvergleich](../scripts/check-exchange.mjs) aus. GNU `objcopy` setzt jede Ausgabedatei in die jeweils andere Satzfamilie um. Der Python-Leser vergleicht die Adressmengen und Bytes mit separat festgelegten Sollwerten. Die Gegenprobe für XML prüft auch die physikalischen Zeilen und die Kombination aus Rohwert und Adresse. Für eine Werkzeugfreigabe bleibt ein unabhängig bestätigter Korpus aus dem vorgesehenen Zielsystem erforderlich.

## E7.1a · Übergabe und Rücklesung

Die [Vorprobe](TOOL_READBACK.md) prüft eine vollständige Übergabe `SEC-CDFX/1` mit separat erfassten Rohwerten, Adressen, Betriebspunkten und Qualitätsangaben. Die externe Erfassung darf keinen fehlenden Wert aus `sec-data` übernehmen. Das öffentliche Beispiel verwendet das eingebettete Kennfeld aus A2L.02.

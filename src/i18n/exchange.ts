export const exchangeMessages = {
  'Vollabbild prüfen': 'Inspect full image',
  'Neuer Tab ohne Dateiübernahme': 'New tab without transferring files',
  'HEX, S19 oder BIN lokal lesen. Der Bericht zeigt die vereinbarten Werte und Adressbereiche. Das Projekt bleibt unverändert.':
    'Read HEX, S19 or BIN locally. The report shows the agreed values and address ranges. The project stays unchanged.',
  'Beispiel HEX': 'HEX example',
  'Beispiel S19': 'S19 example',
  'Beispiel BIN': 'BIN example',
  'Dateibereiche und Zieladressen': 'File ranges and target addresses',
  'Die Dateiposition zählt ab 0. Die Prüfsumme jedes Bereichs stimmt mit der Karte überein.':
    'File offsets start at 0. The digest of each range matches the map.',
  'HEX und S19 verwenden A2L.07/1. Für BIN ist eine Karte A2L.07b/1 mit Dateipositionen, Zieladressen und Prüfsummen erforderlich.':
    'HEX and S19 use A2L.07/1. BIN requires an A2L.07b/1 map with file offsets, target addresses and digests.',
  Dateiposition: 'File offset',
  Zieladresse: 'Target address',
  'Die Zielkennung, die Basisadresse und die Prüfsumme müssen aus einer getrennt bestätigten Vorgabe stammen.':
    'Use the target identifier, base address and digest from a separately confirmed specification.',
  'A2L, Segmentkarte (JSON) und Vollabbild': 'A2L, segment map (JSON) and full image',
  Zielkennung: 'Target identifier',
  Basisadresse: 'Base address',
  'SHA-256 der Segmentkarte': 'Segment map SHA-256',
  'Dateisatz prüfen': 'Check file set',
  Bereichsbilanz: 'Segment summary',
  Parameterbytes: 'Parameter bytes',
  Fremdbytes: 'Other bytes',
  Lücken: 'Gaps',
  Adressbereiche: 'Address ranges',
  'Vorherige Bereiche': 'Previous ranges',
  'Nächste Bereiche': 'Next ranges',
  'Zelle suchen': 'Find cell',
  Kalibrierwerte: 'Calibration values',
  'Gemeinsame Speicherwörter zählen einmal. Die Bereiche enthalten keine Firmwareinhalte.':
    'Shared words count once. Address ranges omit firmware contents.',
  'Zielkennung und Segmentkarte bestätigt': 'Target and segment map confirmed',
  'Eine A2L, die passende JSON-Segmentkarte und genau ein Abbild (HEX, S19 oder BIN) auswählen.':
    'Select one A2L, its matching JSON segment map and one image (HEX, S19 or BIN).',
  'Die BIN-Zuordnung ist ungültig. Reihenfolge, Überlappungen, Dateipositionen und Segmentgrenzen prüfen.':
    'Invalid BIN mapping. Check the order, overlaps, file offsets and segment boundaries.',
  'Die Länge der BIN-Datei weicht von der Karte ab. Vollständigkeit und Dateiversion prüfen.':
    'The BIN file length differs from the map. Check the file version and completeness.',
  'Die Prüfsumme eines BIN-Bereichs weicht ab. Datei und Reihenfolge der Datenblöcke prüfen.':
    'A BIN range digest differs from the map. Check the file and block order.',
  'Die Segmentkarte stimmt nicht mit der getrennt bestätigten Prüfsumme überein.':
    'The segment map does not match the independently confirmed digest.',
  'Die Segmentkarte ist ungültig. Profil, Längen, Reihenfolge und Übereinstimmung mit der A2L prüfen.':
    'Invalid segment map. Check the profile, lengths, order and agreement with the A2L.',
  'Die Basisadresse muss mit dem ersten Segment und der niedrigsten belegten Adresse übereinstimmen.':
    'The base address must match the first segment and the lowest occupied address.',
  'Zielkennung prüfen. Modul, EPK und ADDR_EPK müssen zu Vorgabe und Abbild passen.':
    'Check the target identifier. The module, EPK and ADDR_EPK must match the specification and image.',
  'Prüfsumme oder Speicherbeschreibung der A2L passt nicht zur Segmentkarte.':
    'The A2L digest or memory description does not match the segment map.',
  'Die Vorgabe muss alle Zellen und ihre genauen Adressen in den Kalibriersegmenten enthalten.':
    'The specification must include all cells and their exact addresses in the calibration segments.',
  'Ein Datenbyte liegt außerhalb der bestätigten Segmente.':
    'A data byte lies outside the confirmed segments.',
  'Mindestens ein Parameterbyte fehlt. Die Prüfung wurde ohne Ergebnis gestoppt.':
    'A missing parameter byte stopped the check. No results were returned.',
  'Ein Kalibrierwert liegt außerhalb der A2L-Grenzen.':
    'A calibration value is outside the A2L limits.',
  'Das Größenlimit der Leseprüfung ist überschritten. Dateigröße, belegte Kalibrierbytes und Anzahl der Bereiche prüfen.':
    'Read-only inspection limit exceeded. Check file size, occupied calibration bytes and number of ranges.',
  'A2L-Kompatibilität prüfen': 'Check A2L compatibility',
  'A2L-Kompatibilität': 'A2L compatibility',
  'Zurück zum Import': 'Back to import',
  'Nur Diagnose. Der Bericht ändert keine Projektdaten und erteilt keine Schreibrechte.':
    'Diagnostic only. This report changes no project data and grants no write access.',
  'Drei Einstufungen': 'Three outcomes',
  'Indirekte Kennlinie': 'Indirect curve',
  'Eigene Dateien prüfen': 'Check local files',
  'A2L und alle Includes gemeinsam auswählen. Bei dynamischen Layouts das Parameterabbild ergänzen. Für Prozentwerte eine unabhängige *.reference.json mitliefern.':
    'Select the A2L and all includes together. For dynamic layouts, add the parameter image. Include an independent *.reference.json to show percentages.',
  'A2L-Dateien zur Diagnose': 'A2L files for diagnostics',
  'Diagnose läuft …': 'Checking compatibility…',
  'Sollbestand abgeglichen': 'Reference inventory matched',
  'Abdeckung offen': 'Coverage unknown',
  'Unabhängiger Sollbestand fehlt.': 'Independent reference inventory missing.',
  'Bitte genau einen gültigen Sollbestand im Profil A2L.06/1 mitliefern.':
    'Supply one valid reference inventory for profile A2L.06/1.',
  'Sollbestand weicht ab. Erste Abweichung': 'Reference mismatch. First difference',
  'Diagnose abgebrochen. Die Zellzahl ist unbekannt.': 'Check stopped. The cell count is unknown.',
  'Anteil schreibbar': 'Writable share',
  Einstufung: 'Classification',
  Schreibbar: 'Writable',
  'Nur lesbar': 'Read-only',
  Abgewiesen: 'Rejected',
  Objekte: 'Objects',
  Zellen: 'Cells',
  'Erkannte Einträge': 'Detected entries',
  'Speicherlayout und Umrechnung unterstützt.': 'Storage layout and conversion supported.',
  'Modulprüfung abgebrochen. Keine Einzelbewertung möglich.':
    'Module check stopped. No individual assessment available.',
  'Rückrechnung liefert einen falschen oder mehrdeutigen Rohwert.':
    'The inverse returns a wrong or ambiguous raw value.',
  'Ungültiger Rechenschritt im Rohwertbereich.': 'Invalid calculation in the raw code range.',
  'Objekt oder Zelle suchen': 'Find object or cell',
  'Bericht als JSON speichern': 'Save report as JSON',
  Sollbestand: 'Reference inventory',
  'Zellen anzeigen': 'Show cells',
  'Beispiele mit Sollbestand': 'Examples with reference inventories',
  'Objekte und Zellen': 'Objects and cells',
  'Ein unbekannter Block im Modul verhindert die vollständige Zählung.':
    'An unknown module block prevents a complete count.',
  'Die Übernahme des gesamten Moduls bleibt gesperrt.':
    'Import of the entire module remains blocked.',
  'Vorherige Zellen': 'Previous cells',
  'Nächste Zellen': 'Next cells',
  'Vorherige Objekte': 'Previous objects',
  'Nächste Objekte': 'Next objects',
  'Die Formel ist ungültig oder enthält nicht unterstützte Ausdrücke. FORMULA und FORMULA_INV prüfen.':
    'Invalid or unsupported expression. Check FORMULA and FORMULA_INV.',
  'Die Formel überschreitet die Grenzen für Länge, Tiefe oder Rechenaufwand.':
    'The formula exceeds a length, depth or evaluation limit.',
  'Der Wert liegt außerhalb des gültigen Bereichs der Formel. Grenzen, Division und Funktionsargumente prüfen.':
    'Value outside the formula domain. Check limits, division and function arguments.',
  'Die Rückrechnung ist nicht eindeutig oder liefert keinen passenden Rohwert. FORMULA_INV prüfen.':
    'The inverse is ambiguous or fails to recover the raw value. Check FORMULA_INV.',
  'Nur Lesevorschau. Für mindestens einen Wert fehlt eine vollständig geprüfte Rückrechnung.':
    'Preview only. At least one value lacks a fully verified inverse.',
  Formelumrechnung: 'Formula conversion',
  'Mit Rückformel': 'With inverse',
  'Ohne Rückformel': 'Without inverse',
  'Die Pumpe liefert bei Rohwert 120 genau 144 l/h. Vergleiche beide Beispiele oder wähle eine A2L und ein vollständiges HEX- oder S19-Parameterabbild zusammen aus.':
    'The pump delivers 144 l/h at raw value 120. Compare the examples or select an A2L and a complete HEX or S19 parameter image together.',
  'Nur Lesevorschau. Der gesamte Import bleibt gesperrt.':
    'Preview only. The entire import is blocked.',
  'Rückrechnung für alle Rohwerte geprüft': 'Inverse verified for every raw value',
  'FORMULA_INV fehlt': 'Missing FORMULA_INV',
  'Vollprüfung nur für ganze Zahlen mit 8 oder 16 Bit':
    'Full verification requires an 8-bit or 16-bit integer',
  'Für eine Wertvorschau die A2L und das Parameterabbild gemeinsam auswählen.':
    'Select the A2L and the parameter image together to preview values.',
  'Die Vorschau zeigt acht Einträge. Gesperrte Werte stehen zuerst.':
    'The preview shows eight entries, with blocked values first.',
  'Physikalischer Sollwert': 'Physical setpoint',
  'Kein passender Rohwert innerhalb der Grenzen. Der Sollwert wird nicht gerundet.':
    'No matching raw value within the limits. The setpoint will not be rounded.',
  'Rohwert außerhalb des gültigen Formelbereichs.': 'Raw value outside the valid formula domain.',
  Formelwerte: 'Formula values',
  'Für dieses Speicherlayout die A2L und genau ein HEX- oder S19-Parameterabbild gemeinsam auswählen.':
    'Select the A2L and exactly one HEX or S19 parameter image together for this memory layout.',
  'Dieses Layout benötigt kein Abbild. Zuerst die A2L und anschließend die Werte einzeln einlesen.':
    'This layout needs no image. Import the A2L first, then load the values separately.',
  'Die Stützstellenzahl ist null oder passt nicht zur Kapazität. Zähler und Bytefolge prüfen.':
    'The point count is zero or incompatible with capacity. Check the counter and byte order.',
  'Die Feldausrichtung ist unklar. ALIGNMENT im RECORD_LAYOUT oder in MOD_COMMON prüfen.':
    'Field alignment is ambiguous. Check ALIGNMENT in RECORD_LAYOUT or MOD_COMMON.',
  'Ungültiger Zeiger. Nur ausgerichtete, absolute PWORD- oder PLONG-Ziele sind zulässig.':
    'Invalid pointer. Only aligned absolute PWORD or PLONG targets are supported.',
  'Der Datensatz und alle Zeigerziele müssen vollständig in einem eindeutigen MEMORY_SEGMENT liegen.':
    'The entire record and all pointer targets must fit in one unambiguous MEMORY_SEGMENT.',
  'Das Speicherlayout ist unvollständig. Auch Zähler, Zeiger, Füllbytes und Reserven müssen vorliegen.':
    'The memory layout is incomplete. Include all counters, pointers, padding and reserved bytes.',
  'Das Abbild passt nicht zum gespeicherten Layout. Zähler, Zeiger und geschützte Bytes prüfen.':
    'The image does not match the stored layout. Check counters, pointers and protected bytes.',
  'Dynamische Kennlinie': 'Dynamic curve',
  '2 Punkte': '2 points',
  '3 Punkte': '3 points',
  'A2L und ein HEX- oder S19-Parameterabbild zusammen auswählen. Die Beispiele zeigen, wie sich die Adressen mit der Länge und mit Zeigern ändern.':
    'Select the A2L and one HEX or S19 parameter image together. The examples show how point counts and pointers affect the addresses.',
  Speicherplan: 'Memory layout',
  'Stützstellen / Kapazität': 'Points / capacity',
  'Geschützte Bytes': 'Protected bytes',
  'Die Vorschau zeigt die ersten acht Datensätze.': 'The preview shows the first eight records.',
  'Struktur und Werte werden gemeinsam übernommen.':
    'Structure and values will be imported together.',
  'Bei gemeinsamer Auswahl werden alle Werte des Abbilds übernommen. Auch bestehende Werte werden ersetzt.':
    'Importing both files together replaces existing values with all values from the image.',
  Kompakt: 'Compact',
  'BIT_MASK erfordert eine gültige Maske für einen direkten, vorzeichenlosen Einzelwert.':
    'BIT_MASK requires a valid mask for a direct, unsigned scalar.',
  'Zwei Bitmasken desselben Speicherworts belegen gemeinsame Bits.':
    'Two masks in the same word claim overlapping bits.',
  'Die Originalbits des Speicherworts fehlen oder sind ungültig. Passendes HEX- oder S19-Parameterabbild importieren.':
    'The original bits of the word are missing or invalid. Import a matching HEX or S19 parameter image.',
  'Die unbelegten Bits weichen vom ersten Import ab. Original prüfen oder eine neue Variante aus der A2L anlegen.':
    'Unassigned bits differ from the first import. Check the original or create a new variant from the A2L.',
  'Der Rohwert passt nicht in die Bitmaske.': 'The raw value does not fit the bit mask.',
  Rohwertmaske: 'Raw value mask',
  'Gemeinsames Speicherwort': 'Shared word',
  'Lüfter und Heizstufe teilen sich zwei Bytes. Erst die Struktur als neue Variante übernehmen, danach die Werte prüfen.':
    'Fan duty and heating level share two bytes. Import the structure as a new variant, then check the values.',
  'Speicherwörter mit unbelegten Bits': 'Words with unassigned bits',
  'Diese Bits bleiben mit dem Stand gespeichert.': 'These bits are preserved with this revision.',
  'Für HEX und S19 fehlen Originalbits. Importiere ein passendes Parameterabbild. CDFX enthält nur die definierten Felder.':
    'Original bits are missing for HEX and S19. Import a matching parameter image. CDFX contains only the defined fields.',
  'Eine Patch-Kopie übernimmt alle nicht gewählten Bits aus der Zieldatei.':
    'A patched copy preserves all unselected bits from the target file.',
  'Eingebettete Achsen brauchen feste Stützstellenzahlen oder gültige Zähler. Feldpositionen im RECORD_LAYOUT lückenlos und eindeutig angeben.':
    'Embedded axes require fixed point counts or valid counters. Specify unique consecutive field positions in RECORD_LAYOUT.',
  'Die eingebetteten Achsen fehlen, liegen außerhalb der Grenzen oder steigen nicht streng an.':
    'Embedded axes are missing, out of range or not strictly increasing.',
  'Die eingebetteten Achsen der Patch-Kopie passen nicht zum freigegebenen Stand. Original und Achsenauswahl prüfen.':
    'The embedded axes in the patched copy do not match the released revision. Check the original and the selected axis points.',
  'Eingebettete Achse': 'Embedded axis',
  'Eingebettete Achsen': 'Embedded axes',
  'Erst die Struktur als neue Variante übernehmen, danach hier die Werte prüfen. Beide Schritte benötigen einen Kommentar.':
    'Import the structure as a new variant first, then return here to check the values. Both steps require a comment.',
  '1 · Struktur prüfen': '1 · Check structure',
  '2 · Werte prüfen': '2 · Check values',
  'Zu viele oder zu große A2L-Quellen. Grenzen für Größe, Anzahl und Tiefe prüfen.':
    'A2L source limit exceeded. Check size, file count and include depth.',
  'Nur eindeutige relative Pfade innerhalb des gewählten Dateisatzes sind zulässig.':
    'Use unambiguous relative paths within the selected file set.',
  'Dateiname mehrfach vergeben. Groß- und Kleinschreibung prüfen.':
    'Duplicate file name. Check letter case.',
  'Diese Datei wird nicht verwendet. Hauptdatei oder Auswahl prüfen.':
    'This file is unused. Check the master file and the selection.',
  'Eine A2L-Quelle fehlt. Hauptdatei und alle eingebundenen Dateien gemeinsam auswählen.':
    'An A2L source is missing. Select the master file and all included files together.',
  'Zyklischer Verweis zwischen A2L-Dateien.': 'Circular reference between A2L files.',
  'Nach /include wird ein eindeutiger Dateiname erwartet.':
    'Expected an unambiguous file name after /include.',
  'Für #include fehlt ein bestätigtes Lieferantenprofil. Nur /include wird unterstützt.':
    'No verified supplier profile for #include. Only /include is supported.',
  'Nur vollständige Blöcke im passenden Projekt oder Modul einbinden.':
    'Include complete blocks in the appropriate project or module.',
  'Die A2L-Quelle enthält ungültiges UTF-8.': 'The A2L source contains invalid UTF-8.',
  'Mehrere A2L-Dateien': 'Multiple A2L files',
  'Hauptdatei und alle /include-Dateien zusammen auswählen. Bei Unterordnern den gemeinsamen Ordner wählen.':
    'Select the master file and all /include files together. For nested paths, select their common folder.',
  'A2L-Ordner auswählen': 'Select A2L folder',
  'Einzelne Dateien auswählen': 'Select individual files',
  'A2L-Hauptdatei': 'A2L master file',
  'Hauptdatei auswählen': 'Select a master file',
  'Nur die Parameter des gewählten Moduls werden aktiv. Das Journal speichert alle eingebundenen Originaldateien einschließlich anderer Module.':
    'Only the selected module supplies active parameters. The journal stores all original files in the set, including other modules.',
  'Zur Ordnerauswahl wechseln': 'Switch to folder selection',
  'Quellen und Prüfsummen': 'Sources and checksums',
  'Aufgelöste A2L': 'Expanded A2L',
  'Original speichern': 'Save original',
  Einbindungsfolge: 'Include order',
  'A2L-Quelle': 'A2L source',
  Zeile: 'Line',
  Spalte: 'Column',
  'Beispiel mit vier Dateien prüfen': 'Preview four sample files',
  'Maximal 32 Dateien und 8 MB, 16 Ebenen und 64 Einbindungen. Nur lokale UTF-8-Dateien.':
    'Up to 32 files and 8 MB, 16 levels and 64 includes. Local UTF-8 files only.',
  'ASAM A2L speichert das aufgelöste Modul als Einzeldatei. Die Originale lassen sich hier einzeln sichern.':
    'ASAM A2L saves the expanded module as one file. Save each original separately below.',
  'A2L-Dateisatz': 'A2L file set',
  'Die Auswahl enthält keine A2L-Hauptdatei.': 'The selection does not contain an A2L master file.',
  'Keine Statistik für Textwerte': 'No statistics for categorical values',
  'E4 · Beispieldateien': 'E4 · Sample files',
  'Zuerst bench.a2l, dann values.hex importieren. Die beiden bench-Abbilder dienen als Originale für eine Patch-Kopie.':
    'Import bench.a2l first, then values.hex. Use the two bench images as originals for a patched copy.',
  'Die Datei entspricht nicht dem unveränderten CDFX-Profil 1.':
    'The file does not match the exact CDFX profile 1 format.',
  'Der Import würde vorhandene Kennzeichnungen oder Attribute entfernen.':
    'Import would remove existing labels or attributes.',
  'CDFX-Profil 1 benötigt dieselbe xCU, dieselbe A2L und unterstützte Dimensionen.':
    'CDFX profile 1 requires the same xCU, identical A2L and supported dimensions.',
  'Die Achse ist unvollständig, außerhalb der Grenzen oder nicht streng steigend.':
    'The axis is incomplete, out of range or not strictly increasing.',
  'Kein eindeutiger Rohwert. Bitte direkt eingeben.':
    'No unique raw value. Enter the raw value directly.',
  'Für eine Patch-Kopie muss der Kalibrierpilot einen freigegebenen Stand wählen.':
    'To patch a copy, the Calibration Pilot must select a released revision.',
  'Signaturabdeckung ungeklärt. Es wird keine Kopie erstellt.':
    'Signature coverage is unclear. No copy will be created.',
  'Die Gegenprüfung der Kopie ist fehlgeschlagen.': 'Cross-check of the patched copy failed.',
  'CDFX · Profil 1': 'CDFX · Profile 1',
  'Parameter mit Metadaten. Der Import übernimmt Werte, Attribute und Kennzeichnungen gemeinsam. Eine Freigabe wird nicht übertragen.':
    'parameters with metadata. Values, attributes and labels are imported together. Release decisions are excluded.',
  'HEX / S-Record · Bestehende Datei patchen': 'HEX / S-record · Patch an existing file',
  'Nur die gewählten Parameter und betroffenen Satzprüfsummen ändern sich. Das Original bleibt erhalten.':
    'Only the selected parameters and affected record checksums change. The original is preserved.',
  'Originaldatei auswählen': 'Select original file',
  'Parameter-IDs, durch Komma getrennt': 'Parameter IDs, separated by commas',
  'Ich habe geprüft, dass keine Signatur oder zusätzliche Integritätsprüfung den geänderten Bereich abdeckt. Bei Unklarheit abbrechen.':
    'I verified that no signature or additional integrity check covers the modified region. Stop if uncertain.',
  'Bytes geändert': 'bytes changed',
  'Byte geändert': 'byte changed',
  Datensatz: 'record',
  Datensätze: 'records',
  Original: 'Original',
  Kopie: 'Copy',
  'Änderungen prüfen': 'Check changes',
  'Geprüfte Kopie speichern': 'Save verified copy',
  'Achsen und Layout': 'Axes and layout',
  Tabellentext: 'Table text',
  'Rohwert übernehmen': 'Use raw value',
} as const

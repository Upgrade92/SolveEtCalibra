import type { Message } from './messages'

export const errors: Record<string, Message> = {
  IMAGE_FILES:
    'Eine A2L, die passende JSON-Segmentkarte und genau ein Abbild (HEX, S19 oder BIN) auswählen.',
  IMAGE_BIN_MAP:
    'Die BIN-Zuordnung ist ungültig. Reihenfolge, Überlappungen, Dateipositionen und Segmentgrenzen prüfen.',
  IMAGE_BIN_SIZE:
    'Die Länge der BIN-Datei weicht von der Karte ab. Vollständigkeit und Dateiversion prüfen.',
  IMAGE_BIN_DIGEST:
    'Die Prüfsumme eines BIN-Bereichs weicht ab. Datei und Reihenfolge der Datenblöcke prüfen.',
  IMAGE_PIN: 'Die Segmentkarte stimmt nicht mit der getrennt bestätigten Prüfsumme überein.',
  IMAGE_MAP:
    'Die Segmentkarte ist ungültig. Profil, Längen, Reihenfolge und Übereinstimmung mit der A2L prüfen.',
  IMAGE_BASE:
    'Die Basisadresse muss mit dem ersten Segment und der niedrigsten belegten Adresse übereinstimmen.',
  IMAGE_TARGET: 'Zielkennung prüfen. Modul, EPK und ADDR_EPK müssen zu Vorgabe und Abbild passen.',
  IMAGE_A2L: 'Prüfsumme oder Speicherbeschreibung der A2L passt nicht zur Segmentkarte.',
  IMAGE_CELLS:
    'Die Vorgabe muss alle Zellen und ihre genauen Adressen in den Kalibriersegmenten enthalten.',
  IMAGE_OUTSIDE: 'Ein Datenbyte liegt außerhalb der bestätigten Segmente.',
  IMAGE_MISSING: 'Mindestens ein Parameterbyte fehlt. Die Prüfung wurde ohne Ergebnis gestoppt.',
  IMAGE_LIMIT: 'Ein Kalibrierwert liegt außerhalb der A2L-Grenzen.',
  IMAGE_BUDGET:
    'Das Größenlimit der Leseprüfung ist überschritten. Dateigröße, belegte Kalibrierbytes und Anzahl der Bereiche prüfen.',
  FORMULA_SYNTAX:
    'Die Formel ist ungültig oder enthält nicht unterstützte Ausdrücke. FORMULA und FORMULA_INV prüfen.',
  FORMULA_LIMIT: 'Die Formel überschreitet die Grenzen für Länge, Tiefe oder Rechenaufwand.',
  FORMULA_DOMAIN:
    'Der Wert liegt außerhalb des gültigen Bereichs der Formel. Grenzen, Division und Funktionsargumente prüfen.',
  FORMULA_INVERSE:
    'Die Rückrechnung ist nicht eindeutig oder liefert keinen passenden Rohwert. FORMULA_INV prüfen.',
  FORMULA_READ_ONLY:
    'Nur Lesevorschau. Für mindestens einen Wert fehlt eine vollständig geprüfte Rückrechnung.',
  LAYOUT_IMAGE:
    'Für dieses Speicherlayout die A2L und genau ein HEX- oder S19-Parameterabbild gemeinsam auswählen.',
  LAYOUT_UNEXPECTED:
    'Dieses Layout benötigt kein Abbild. Zuerst die A2L und anschließend die Werte einzeln einlesen.',
  LAYOUT_COUNT:
    'Die Stützstellenzahl ist null oder passt nicht zur Kapazität. Zähler und Bytefolge prüfen.',
  LAYOUT_ALIGNMENT:
    'Die Feldausrichtung ist unklar. ALIGNMENT im RECORD_LAYOUT oder in MOD_COMMON prüfen.',
  LAYOUT_POINTER:
    'Ungültiger Zeiger. Nur ausgerichtete, absolute PWORD- oder PLONG-Ziele sind zulässig.',
  LAYOUT_SEGMENT:
    'Der Datensatz und alle Zeigerziele müssen vollständig in einem eindeutigen MEMORY_SEGMENT liegen.',
  LAYOUT_INCOMPLETE:
    'Das Speicherlayout ist unvollständig. Auch Zähler, Zeiger, Füllbytes und Reserven müssen vorliegen.',
  LAYOUT_MISMATCH:
    'Das Abbild passt nicht zum gespeicherten Layout. Zähler, Zeiger und geschützte Bytes prüfen.',
  BIT_MASK: 'BIT_MASK erfordert eine gültige Maske für einen direkten, vorzeichenlosen Einzelwert.',
  MASK_OVERLAP: 'Zwei Bitmasken desselben Speicherworts belegen gemeinsame Bits.',
  MASK_SOURCE:
    'Die Originalbits des Speicherworts fehlen oder sind ungültig. Passendes HEX- oder S19-Parameterabbild importieren.',
  MASK_MISMATCH:
    'Die unbelegten Bits weichen vom ersten Import ab. Original prüfen oder eine neue Variante aus der A2L anlegen.',
  STD_LAYOUT:
    'Eingebettete Achsen brauchen feste Stützstellenzahlen oder gültige Zähler. Feldpositionen im RECORD_LAYOUT lückenlos und eindeutig angeben.',
  STD_AXIS:
    'Die eingebetteten Achsen fehlen, liegen außerhalb der Grenzen oder steigen nicht streng an.',
  PATCH_AXIS:
    'Die eingebetteten Achsen der Patch-Kopie passen nicht zum freigegebenen Stand. Original und Achsenauswahl prüfen.',
  COMPATIBILITY_SCOPE: 'Ein unbekannter Block im Modul verhindert die vollständige Zählung.',
  A2L_LIMIT: 'Zu viele oder zu große A2L-Quellen. Grenzen für Größe, Anzahl und Tiefe prüfen.',
  A2L_PATH: 'Nur eindeutige relative Pfade innerhalb des gewählten Dateisatzes sind zulässig.',
  A2L_DUPLICATE: 'Dateiname mehrfach vergeben. Groß- und Kleinschreibung prüfen.',
  A2L_UNUSED: 'Diese Datei wird nicht verwendet. Hauptdatei oder Auswahl prüfen.',
  A2L_MISSING:
    'Eine A2L-Quelle fehlt. Hauptdatei und alle eingebundenen Dateien gemeinsam auswählen.',
  A2L_CYCLE: 'Zyklischer Verweis zwischen A2L-Dateien.',
  A2L_INCLUDE: 'Nach /include wird ein eindeutiger Dateiname erwartet.',
  A2L_DIALECT:
    'Für #include fehlt ein bestätigtes Lieferantenprofil. Nur /include wird unterstützt.',
  A2L_SCOPE: 'Nur vollständige Blöcke im passenden Projekt oder Modul einbinden.',
  A2L_ENCODING: 'Die A2L-Quelle enthält ungültiges UTF-8.',
  CDF: 'Die Datei entspricht nicht dem unveränderten CDFX-Profil 1.',
  CDF_META: 'Der Import würde vorhandene Kennzeichnungen oder Attribute entfernen.',
  CDF_SCOPE: 'CDFX-Profil 1 benötigt dieselbe xCU, dieselbe A2L und unterstützte Dimensionen.',
  CDF_AXIS: 'Die Achse ist unvollständig, außerhalb der Grenzen oder nicht streng steigend.',
  VERBAL: 'Kein eindeutiger Rohwert. Bitte direkt eingeben.',
  PATCH_RELEASE: 'Für eine Patch-Kopie muss der Kalibrierpilot einen freigegebenen Stand wählen.',
  PATCH_SCOPE: 'Signaturabdeckung ungeklärt. Es wird keine Kopie erstellt.',
  PATCH_VERIFY: 'Die Gegenprüfung der Kopie ist fehlgeschlagen.',
  SERIES_RULE: 'Komponente, Kriterium oder Ausnahme ungültig.',
  SERIES_VERSION: 'Die Serienregel braucht die nächste Version für dieselbe Komponente und xCU.',
  SERIES_PREVIEW: 'Vor der Buchung alle Seiten der Vorschau prüfen.',
  SERIES_BLOCKED: 'Serie gesperrt oder ohne Wertänderungen.',
  SERIES_INCOMPLETE: 'Die Sammeländerung ist unvollständig oder verändert.',
  BENCH_REQUIRED: 'Ein gültiger, bestandener Prüfbericht fehlt.',
  BENCH_SCOPE: 'Bericht passt nicht zu Stand, Vorgabe oder Zeitraum.',
  BENCH_VERSION: 'Die nächste Prüfstandsversion ist erforderlich.',
  BENCH_HASH: 'Die Datei weicht von der vorgegebenen SHA-256-Prüfsumme ab.',
  BENCH_FORMAT: 'Ungültiges Prüfberichtsformat. Vorlage und Pflichtfelder prüfen.',
  PROJECT_MISSING: 'Dieses lokale Projekt ist in diesem Browserprofil nicht verfügbar.',
  PROJECT_LABEL: 'Gib einen lokalen Namen mit 1 bis 80 Zeichen ohne Steuerzeichen ein.',
  PROJECT_DIRECTORY: 'Das lokale Projektverzeichnis ist beschädigt. Bitte die Daten sichern.',
  QUOTA: 'Zu wenig lokaler Speicher. Sichere das Projekt und schaffe freien Speicherplatz.',
  ABORT: 'Speichervorgang abgebrochen. Der bisherige Stand bleibt erhalten.',
  CONFIRM: 'Bitte das Ersetzen des Projekts bestätigen.',
  FORBIDDEN: 'Für diese Aktion fehlt die Berechtigung.',
  COMMENT: 'Bitte eine Begründung angeben.',
  CHECKSUM: 'Die Prüfsumme ist falsch.',
  HASH: 'Der Snapshot oder seine Hash-Kette wurde verändert.',
  STALE: 'Der Stand hat sich geändert. Seite neu laden.',
  UNKNOWN: 'Objekt oder Parameter unbekannt.',
  DUPLICATE: 'Dieser Name ist bereits vergeben.',
  ADDRESS: 'Unvollständige, überlappende oder fremde Adresse.',
  SCHEMA: 'Das A2L-Schema fehlt oder wird nicht unterstützt.',
  TYPE: 'Wert und Datentyp sind nicht kompatibel.',
  FORMAT: 'Dateiformat oder Aufbau ungültig.',
  VALIDATION:
    'Eingabe ungültig. IDs beginnen mit Buchstabe oder Unterstrich und enthalten keine Leerzeichen.',
  NO_CHANGE: 'Keine Änderung gegenüber dem aktuellen Stand.',
  XCU: 'Beide Varianten müssen zur selben xCU gehören.',
  LIMIT: 'Ein Vorlagenwert liegt außerhalb der A2L-Grenzen des Ziels.',
  TASK_GROUP: 'Die Funktionsgruppe ist in diesem Stand nicht vorhanden.',
  TASK_OWNER: 'Zum Bearbeiten sind Rechte für die ganze Funktionsgruppe erforderlich.',
  TASK_STALE: 'Der eingereichte Stand wurde geändert. Aufgabe zur Bearbeitung zurückgeben.',
  TEMPLATE_SCOPE: 'Diese Vorlage erfordert denselben A2L-Quelltext.',
  REVISION: 'Der Stand gehört nicht zur ausgewählten Variante.',
  BASE: 'Gemeinsame Basis oder identisches Schema fehlt.',
  CONFLICT: 'Bitte alle Konflikte auflösen.',
  REVIEW_REJECTED:
    'Diese Revision wurde abgelehnt. Bitte eine Korrektur zur erneuten Prüfung einreichen.',
  REVIEW_REQUIRED: 'Diese Revision benötigt eine Freigabe der Prüfstelle.',
  OUTLIER: 'Offene Prüfbefunde verhindern die Freigabe.',
  INCOMPLETE: 'Bitte alle fehlenden Werte ergänzen.',
  INTEGRATION: 'Das Integrationsmodell ist für diesen Stand nicht erfüllt.',
  INTEGRATION_REQUIRED: 'Der Modellbezug fehlt oder die Prüfsumme weicht ab.',
  INTEGRATION_HASH: 'Prüfsumme des Integrationsmodells stimmt nicht.',
  INTEGRATION_VERSION: 'Höhere Version für dasselbe Ziel erforderlich.',
  INTEGRATION_WINDOW: 'Ungültiger Geltungszeitraum.',
  INTEGRATION_AMBIGUOUS: 'Mehrdeutige Zuordnung im Modell.',
  INTEGRATION_REFERENCE: 'Regel verweist auf einen unbekannten Stand.',
  INTEGRATION_CONFLICT: 'Widersprüchliche Regeln oder nicht erreichbarer Softwarestand.',
  INTEGRATION_COMPLEXITY: 'Das Modell überschreitet die Prüfgrenze.',
  VEHICLE: 'Mindestens zwei freigegebene Varianten verschiedener xCUs wählen.',
  SIZE: 'Die Datei überschreitet die Verarbeitungsgrenze.',
  RELEASED: 'Dieser Stand ist bereits freigegeben.',
}

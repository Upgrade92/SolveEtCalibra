export const exchangeMessages = {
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
  'Die gemeinsame Achse ist unvollständig, außerhalb der Grenzen oder nicht streng steigend.':
    'The shared axis is incomplete, out of range or not strictly increasing.',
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
  Datensätze: 'records',
  Original: 'Original',
  Kopie: 'Copy',
  'Änderungen prüfen': 'Check changes',
  'Geprüfte Kopie speichern': 'Save verified copy',
  'Achsen und Layout': 'Axes and layout',
  Tabellentext: 'Table text',
  'Rohwert übernehmen': 'Use raw value',
} as const

import type { ImageCheck } from '../../contracts/e7/image-readback'
type Field = ImageCheck['differences'][number]['field']
type Code = NonNullable<ImageCheck['issue']>['code']
const de = {
  intro: 'Liegt der richtige Wert am vereinbarten Betriebspunkt und an der richtigen Adresse?',
  examples: 'Prüffall wählen',
  cases: {
    clean: [
      'Referenzlauf',
      'Für ORION-W2 hat die Prüfstelle 14 Zellen in anderer Reihenfolge zurückgelesen. Auch die gespeicherten Achsen und beide Bitfelder zählen.',
    ],
    address: [
      'Adresse verschoben',
      'Die 300 Nm stehen zwei Byte neben der vereinbarten Adresse. Der Zahlenwert allein reicht für die Zuordnung nicht aus.',
    ],
    point: [
      'Falscher Betriebspunkt',
      'Die Rücklesung nennt für 300 Nm eine andere Drehzahl. Die Temperatur und die Speicheradresse stimmen.',
    ],
    missing: [
      'Zelle fehlt',
      'Die Rücklesung enthält nur 13 der 14 vereinbarten Zellen. Die fehlende Beobachtung bleibt offen.',
    ],
    revision: [
      'Anderer Softwarestand',
      'Die Werte stammen laut Rücklesung aus der Serie. Der Prüfplan gilt für den Winterstand.',
    ],
    echo: [
      'Bericht zurückgegeben',
      'Der Empfänger hat den Vollabbildbericht als Rücklesung zurückgeschickt. Es fehlt eine getrennte Beobachtung.',
    ],
    local: [
      'Eigene Dateien prüfen',
      'Die Prüfung läuft lokal in einem eigenen Worker. Verwende nur freigegebene Dateien. Das Projekt bleibt unverändert.',
    ],
  },
  pin: '1 · Getrennt gesicherte Planprüfsumme',
  set: '2 · Sechs Dateien auswählen',
  pinNote: 'Die SHA-256-Datei vor der Übergabe getrennt verwahren.',
  setNote:
    'plan.json, A2L, map.json, ein Abbild (HEX, S19 oder BIN), receipt.json und capture.json. Die Reihenfolge ist frei.',
  waiting: 'Bitte die Prüfsumme und den vollständigen Dateisatz auswählen.',
  invalid: 'Die Dateiauswahl ist unvollständig oder mehrdeutig. Jede Rolle genau einmal auswählen.',
  busy: 'Prüfplan, Originale und Rücklesung werden abgeglichen …',
  failure: 'Die lokale Prüfung konnte nicht abgeschlossen werden.',
  match: 'Alle Zellen stimmen überein',
  stop: 'Abgleich gestoppt',
  count: 'Zellen stimmen überein',
  none: 'Keine Zelle bestätigt',
  plan: 'Vorgabe',
  observed: 'Rücklesung',
  comparison: 'Vergleich im Beispiel',
  axisLabel: 'Achsen',
  fieldLabel: 'Merkmal',
  missing: 'fehlt',
  cells: 'Betroffene Zellen',
  field: 'Abweichendes Feld',
  sampleFiles: 'Beispieldateien',
  report: 'Befund als JSON speichern',
  privacy:
    'Der JSON-Befund enthält nur Status, Fehlerfelder und Zähler. Eine Zelle kann in mehreren Zeilen zählen.',
  hint: 'Ein Treffer erteilt keine Freigabe. Die unabhängige Rücklesung mit Originaldaten in INCA oder CANape ist offen.',
  fields: {
    address: 'Adresse',
    size: 'Speicherbreite',
    bitMask: 'Bitmaske',
    unit: 'Einheit',
    indices: 'Indizes',
    axes: 'Betriebspunkt und Achsen',
    raw: 'Rohwert',
    physical: 'Anzeigewert',
    missing: 'Fehlende Zelle',
  } satisfies Record<Field, string>,
  codes: {
    INPUT: 'Dateiformat, Vollständigkeit und Größen der Eingaben prüfen.',
    PIN: 'Die Planprüfsumme weicht von der getrennt gesicherten Vorgabe ab.',
    BINDING:
      'Lauf, Stand, Werkzeug oder Dateibindung weichen ab. Die Rücklesung ist diesem Plan nicht eindeutig zugeordnet.',
    RECEIPT: 'Die Rücklesung muss später und unter einer anderen Kennung erfolgt sein.',
    ECHO: 'Ein zurückgegebener Plan oder Werkstattbericht ersetzt keine unabhängige Rücklesung.',
    SOURCE:
      'Das Vollabbild besteht die Leseprüfung nicht. A2L, Karte, Zielkennung und Basis prüfen.',
    SCOPE:
      'Der Prüfplan widerspricht dem aus A2L und Abbild ermittelten Umfang oder Betriebspunkt.',
    ORIGINAL: 'Eine Originaldatei oder das Modul weicht vom bestätigten Plan ab.',
    DUPLICATE: 'Eine Zelle wurde mehrfach erfasst.',
    EXTRA: 'Die Rücklesung enthält eine fremde Zelle.',
    DIFFERENCE: 'Mindestens eine Beobachtung fehlt oder weicht von der Vorgabe ab.',
  } satisfies Record<Code, string>,
} as const
export type ImageScenario = keyof typeof de.cases
export type ImageCopy = Record<Exclude<keyof typeof de, 'cases' | 'fields' | 'codes'>, string> & {
  cases: Record<ImageScenario, readonly [string, string]>
  fields: Record<Field, string>
  codes: Record<Code, string>
}
const en: ImageCopy = {
  intro: 'Is the value at the agreed operating point and memory address?',
  examples: 'Select test case',
  cases: {
    clean: [
      'Reference run',
      'The lab read the 14 ORION-W2 cells in a different order. Stored axis points and both bit fields are included.',
    ],
    address: [
      'Shifted address',
      'The 300 Nm reading is two bytes away from the agreed address. A matching number alone cannot confirm the location.',
    ],
    point: [
      'Wrong operating point',
      'The observed engine speed differs for the same 300 Nm. Temperature and memory address still match.',
    ],
    missing: [
      'Missing cell',
      'The readback covers only 13 of the 14 agreed cells. One observation remains missing.',
    ],
    revision: [
      'Different software revision',
      'The capture identifies a series build. The plan applies to the winter build.',
    ],
    echo: [
      'Returned report',
      'The recipient sent back the full image report. A separate observation is missing.',
    ],
    local: [
      'Check local files',
      'The check runs locally in a separate worker. Use authorised files only. The project stays unchanged.',
    ],
  },
  pin: '1 · Separately stored plan digest',
  set: '2 · Select six files',
  pinNote: 'Keep the SHA-256 file separate before handoff.',
  setNote:
    'plan.json, A2L, map.json, one image (HEX, S19 or BIN), receipt.json and capture.json in any order.',
  waiting: 'Select the separate digest and the complete file set.',
  invalid: 'Incomplete or ambiguous file selection. Select exactly one file for each role.',
  busy: 'Comparing plan, originals and readback …',
  failure: 'The local check could not finish.',
  match: 'All cells match',
  stop: 'Comparison stopped',
  count: 'cells match',
  none: 'No cells confirmed',
  plan: 'Expected',
  observed: 'Readback',
  comparison: 'Sample comparison',
  axisLabel: 'Axes',
  fieldLabel: 'Field',
  missing: 'missing',
  cells: 'Affected cells',
  field: 'Mismatched field',
  sampleFiles: 'Sample files',
  report: 'Save findings as JSON',
  privacy:
    'The JSON contains only status, affected fields and counts. A cell can contribute to multiple rows.',
  hint: 'A match grants no approval. Independent readback with original data in INCA or CANape is pending.',
  fields: {
    address: 'Address',
    size: 'Storage width',
    bitMask: 'Bit mask',
    unit: 'Unit',
    indices: 'Indices',
    axes: 'Operating point and axes',
    raw: 'Raw value',
    physical: 'Displayed value',
    missing: 'Missing cell',
  },
  codes: {
    INPUT: 'Check file formats, completeness and size limits.',
    PIN: 'The plan differs from the separately stored digest.',
    BINDING:
      'Trial, revision, tool or file binding mismatch. The readback cannot be linked to this plan.',
    RECEIPT: 'Readback must be later and use a different operator ID.',
    ECHO: 'A returned plan or workbench report cannot serve as a separate readback.',
    SOURCE: 'Full image inspection failed. Check the A2L, map, target and base address.',
    SCOPE: 'The plan conflicts with the scope or operating point derived from the A2L and image.',
    ORIGINAL: 'An original file or module differs from the confirmed plan.',
    DUPLICATE: 'A cell was observed more than once.',
    EXTRA: 'The readback includes an unexpected cell.',
    DIFFERENCE: 'At least one observation is missing or differs from the reference.',
  },
}
export const imageCopy: Record<'de' | 'en', ImageCopy> = { de, en }

import type { Language } from './locale'

const de = {
  sample: 'Synthetischer Test',
  intro: 'Bleiben Werte, Achsen und Texttabellen beim Austausch erhalten?',
  mapping: 'Zuordnung',
  handoff: 'Übergabe',
  returned: 'Rückimport',
  select: 'Prüffall',
  pass: 'Vollständig übernommen',
  stop: 'Rundlauf gestoppt',
  checking: 'Dateien werden geprüft …',
  error: 'Die Beispieldateien konnten nicht geprüft werden.',
  count: 'Elemente geprüft',
  map: 'Kennfeld der Übergabe',
  hint: 'Wähle eine Stützstelle, einen Kennfeldwert oder einen Textwert für den Vergleich.',
  field: 'Merkmal',
  key: 'Kennung',
  type: 'Typ',
  value: 'Anzeige',
  raw: 'Rohwert',
  scale: 'Faktor / Offset',
  axis: 'Achsen',
  order: 'Layout',
  table: 'Texttabelle',
  fallback: 'Sonst',
  address: 'Adresse',
  absent: 'Fehlt',
  copies: 'Einträge',
  files: 'Dateien und Prüfsummen',
  details: 'Eintrag im Rückimport als JSON',
  notice:
    'Lokaler Vergleich mit synthetischen Daten. Ein Gegenimport in INCA oder CANape steht aus.',
  cases: {
    clean: [
      'Referenzlauf',
      'Die Rückmeldung beginnt mit Mode und Band. Die Zuordnung führt alle elf Elemente unabhängig von der Zeilenfolge zusammen.',
    ],
    raw: [
      'Gleicher Text, anderer Rohwert',
      'Bei Band stehen 22 und 23 beide für „Hot“. Der geänderte Rohwert sperrt den Rundlauf.',
    ],
    axes: [
      'Achsen vertauscht',
      'Bei Torque[4] stehen Drehzahl und Temperatur in umgekehrter Reihenfolge. Der Zahlenwert bleibt 300 Nm.',
    ],
    unit: [
      'Falsche Einheit',
      'Torque[4] enthält weiterhin 300. Die Rückmeldung nennt Nmm anstelle von Nm.',
    ],
    type: [
      'Vorzeichen geändert',
      'Ein SWORD interpretiert das höchste Bit als Vorzeichen. Speed[1] benötigt UWORD.',
    ],
    verbal: [
      'Texttabelle verändert',
      'Mode zeigt weiterhin „Drive“. Für den ungenutzten Code 0 fehlt aber die vereinbarte Bedeutung „Off & idle“.',
    ],
    target: [
      'Falsche Zuordnung',
      'Torque[4] gehört zum Ziel TQ[1,1]. Eine andere Zielkennung ändert den Bezug der Zelle.',
    ],
    missing: [
      'Wert fehlt',
      'Die zweite Stützstelle von Speed fehlt. Der Vergleich stoppt vor der Wertprüfung.',
    ],
    duplicate: [
      'Doppelter Eintrag',
      'Zwei identische Einträge für Mode verhindern eine eindeutige Zuordnung.',
    ],
    extra: [
      'Zusätzlicher Eintrag',
      'Der zwölfte Eintrag ModeCopy hat keine vereinbarte Zuordnung.',
    ],
    version: [
      'Unbekannte Version',
      'Die Rückmeldung nennt bench-ecu/2. Für diesen Lauf ist nur bench-ecu/1 vereinbart.',
    ],
  },
} as const
export type RoundtripCase = keyof typeof de.cases
export type TripCopy = Record<Exclude<keyof typeof de, 'cases'>, string> & {
  cases: Record<RoundtripCase, readonly [string, string]>
}
const en: TripCopy = {
  sample: 'Synthetic test',
  intro: 'Do values, axes and text tables survive the exchange?',
  mapping: 'Mapping',
  handoff: 'Handoff',
  returned: 'Return',
  select: 'Test case',
  pass: 'Complete match',
  stop: 'Round trip stopped',
  checking: 'Checking files …',
  error: 'The sample files could not be checked.',
  count: 'elements checked',
  map: 'Original calibration map',
  hint: 'Select a breakpoint, a map cell or a text value to compare both sides.',
  field: 'Property',
  key: 'Identifier',
  type: 'Type',
  value: 'Display value',
  raw: 'Raw value',
  scale: 'Factor / offset',
  axis: 'Axes',
  order: 'Storage order',
  table: 'Text table',
  fallback: 'Otherwise',
  address: 'Address',
  absent: 'Missing',
  copies: 'entries',
  files: 'Files and checksums',
  details: 'Returned entry as JSON',
  notice: 'Local comparison of synthetic data. Validation in INCA or CANape is still pending.',
  cases: {
    clean: [
      'Reference run',
      'The return starts with Mode and Band. All eleven elements match regardless of row order.',
    ],
    raw: [
      'Same text, different raw value',
      'Band displays “Hot” for both 22 and 23. The changed raw value stops the round trip.',
    ],
    axes: [
      'Swapped axes',
      'Torque[4] lists speed and temperature in reverse order. The value is still 300 Nm.',
    ],
    unit: ['Wrong unit', 'Torque[4] still contains 300. The return specifies Nmm instead of Nm.'],
    type: [
      'Changed signedness',
      'SWORD treats the high bit as a sign bit. Speed[1] requires UWORD.',
    ],
    verbal: [
      'Changed text table',
      'Mode still shows “Drive”. The unused code 0 has lost its expected meaning “Off & idle”.',
    ],
    target: [
      'Wrong mapping',
      'Torque[4] maps to TQ[1,1]. A different target identifier changes the cell reference.',
    ],
    missing: [
      'Missing value',
      'The second Speed breakpoint is missing. The comparison stops before checking any values.',
    ],
    duplicate: ['Duplicate entry', 'Two identical entries for Mode prevent a unique match.'],
    extra: ['Extra entry', 'The twelfth entry, ModeCopy, has no agreed mapping.'],
    version: [
      'Unknown version',
      'The return refers to bench-ecu/2. This run requires bench-ecu/1.',
    ],
  },
}
export const tripCopy: Record<Language, TripCopy> = { de, en }

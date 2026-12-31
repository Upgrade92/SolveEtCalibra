import type { ReviewReport } from '../../contracts/e7/independent-review'

type Code = NonNullable<ReviewReport['issue']>['code']
const de = {
  intro: 'Stimmen Sollbefund, Werkstatt und separater Python-Leser überein?',
  cases: {
    reference: [
      'Referenzlauf',
      'Vergleiche die Änderung an Torque[4] in beiden Planständen. Prüfe danach, welche Fahrzeuge vom jeweiligen Bericht abhängen.',
    ],
    address: [
      'Adresse verschoben',
      'Der Zweitbefund zeigt weiterhin 300 Nm. Die Adresse liegt zwei Byte neben der vereinbarten Speicherstelle.',
    ],
    axes: [
      'Betriebspunkt vertauscht',
      'Der Wert bleibt 300 Nm. Im Zweitbefund sind die Achsen für Drehzahl und Temperatur vertauscht.',
    ],
    impact: [
      'Fahrzeug fehlt',
      'Im Zweitbefund fehlt V-17B unter den betroffenen Fahrzeugen. Beide Fahrzeuge nutzen BENCH-02.',
    ],
    same: [
      'Gleiche Prüfstelle',
      'QA-A hat die historische Prüfung bereits durchgeführt. Für die Gegenprüfung ist eine andere Stelle erforderlich.',
    ],
    local: [
      'Eigene Dateien prüfen',
      'Die Fachstelle sichert den Sollbefund vor dem Zweitlauf. Der Python-Leser erhält nur das Paket und die zwei Mitteilungen. Die Prüfsummen getrennt bestätigen.',
    ],
  },
  codes: {
    INPUT: 'Dateiformat, Größe und Pflichtfelder prüfen.',
    PIN: 'Die Dateibytes passen nicht zur getrennt gesicherten Prüfsumme.',
    PACKAGE: 'Vereinbarung, Paket oder historische Belege stimmen nicht überein.',
    NOTICE:
      'Zwei getrennte Mitteilungen für verschiedene Berichte in der vereinbarten Reihenfolge auswählen.',
    HISTORY: 'Die Prüfsumme der ursprünglichen Freigaben weicht ab.',
    INDEPENDENCE:
      'Kennungen und Leserversion prüfen. Beide Stellen müssen voneinander und von den bisherigen Beteiligten getrennt sein.',
    TIME: 'Die Fachstelle muss das Soll nach den Mitteilungen und vor der Gegenprüfung festlegen.',
    DUPLICATE: 'Eine Kennung ist mehrfach belegt.',
    MISMATCH: 'Die Abweichungen vor einer weiteren Verwendung klären.',
    PROFILE: 'Der Datensatz liegt außerhalb des unterstützten Prüfprofils.',
  } satisfies Record<Code, string>,
  match: 'Soll und beide Verfahren stimmen überein',
  scenarios: 'Widerrufsfälle',
  alternatives: 'Jede Mitteilung wird einzeln auf dieselbe Historie angewendet.',
  before: 'Rohwert vorher',
  presence: 'Vorhanden',
  yes: 'Ja',
  no: 'Nein',
  change: 'Rohwert vorher → nachher',
  point: 'Betriebspunkt',
  findings: 'Abweichungen',
  ref: 'Soll',
  primary: 'Werkstatt',
  second: 'Zweitleser',
  origin: 'Herkunft und Prüfsummen',
  author: 'Soll festgelegt von',
  reviewer: 'Gegenprüfung durch',
  reader: 'Leserversion',
  notice: 'Widerruf',
  inputs: 'Dateien ausgewählt',
  pin: 'Prüfsumme',
  reference: 'Sollbefund',
  reading: 'Zweitbefund',
  package: 'Paket',
  agreement: 'Vereinbarung',
  cell: 'Zelle',
  select: 'Je Datei höchstens 256 KiB. Alles bleibt in diesem Tab.',
  hint: 'Der Browser vergleicht einen separat erzeugten Zweitbefund. Kennungen und Prüfsummen belegen weder Identität noch organisatorische Unabhängigkeit.',
  sample: 'Die Beispielbefunde sind synthetisch. Die Gegenfälle ändern jeweils einen Prüfaspekt.',
  examples: 'Beispieldateien und Ablauf',
  download: 'Befund als Text',
} as const
export type ReviewScenario = keyof typeof de.cases
export type ReviewCopy = Record<Exclude<keyof typeof de, 'cases' | 'codes'>, string> & {
  cases: Record<ReviewScenario, readonly [string, string]>
  codes: Record<Code, string>
}
const en: ReviewCopy = {
  intro: 'Do the reference, the workbench and the separate Python reader agree?',
  cases: {
    reference: [
      'Reference run',
      'Compare the changes to Torque[4] in both plan versions. Then check which vehicles depend on each report.',
    ],
    address: [
      'Shifted address',
      'The second reading still shows 300 Nm. Its address is two bytes away from the agreed location.',
    ],
    axes: [
      'Swapped operating point',
      'The value remains 300 Nm. The second reading swaps the speed and temperature axes.',
    ],
    impact: [
      'Missing vehicle',
      'The second reading omits V-17B from the affected vehicles. Both vehicles use BENCH-02.',
    ],
    same: ['Same reviewer', 'QA-A performed the original check. A separate reviewer is required.'],
    local: [
      'Check local files',
      'The reference owner locks the expected findings before the second run. Give the Python reader only the package and the two notices. Confirm each digest separately.',
    ],
  },
  codes: {
    INPUT: 'Check file format, size and mandatory fields.',
    PIN: 'The file bytes do not match the separately held digest.',
    PACKAGE: 'The agreement, package or historical records do not match.',
    NOTICE: 'Select two separate notices for different reports in the agreed order.',
    HISTORY: 'The digest of the original approvals differs.',
    INDEPENDENCE:
      'Check the identifiers and reader version. Both parties must be independent of each other and of the previous participants.',
    TIME: 'Lock the reference after the notices and before the independent review.',
    DUPLICATE: 'An identifier occurs more than once.',
    MISMATCH: 'Resolve the discrepancies before using these findings.',
    PROFILE: 'The data falls outside the supported review profile.',
  },
  match: 'Both methods agree with the reference',
  scenarios: 'revocation cases',
  alternatives: 'Each notice is applied separately to the same history.',
  before: 'Previous raw value',
  presence: 'Present',
  yes: 'Yes',
  no: 'No',
  change: 'Raw value before → after',
  point: 'Operating point',
  findings: 'Differences',
  ref: 'Reference',
  primary: 'Workbench',
  second: 'Second reader',
  origin: 'Provenance and digests',
  author: 'Reference owner',
  reviewer: 'Independent reviewer',
  reader: 'Reader version',
  notice: 'Revocation',
  inputs: 'files selected',
  pin: 'Digest',
  reference: 'Reference',
  reading: 'Second reading',
  package: 'Package',
  agreement: 'Agreement',
  cell: 'Cell',
  select: 'Up to 256 KiB per file. All data stays in this tab.',
  hint: 'The browser compares a separately generated reading. Identifiers and digests cannot establish identity or organisational independence.',
  sample: 'All examples are synthetic. Each negative case changes one aspect of the review.',
  examples: 'Sample files and instructions',
  download: 'Save text report',
}
export const reviewCopy = { de, en }

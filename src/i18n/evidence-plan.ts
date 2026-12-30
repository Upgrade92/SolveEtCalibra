import type { EvidenceReport } from '../../contracts/e7/evidence-plan'
type Issue = NonNullable<EvidenceReport['issue']>
const de = {
  intro: 'Welche Fahrzeuge gehören zum Auftrag? Verfolge die Änderung bis zum Fahrzeug und zurück.',
  cases: {
    boreal: [
      'Boreal · Drehmoment',
      'WO-17 führt über ein Kennfeld mit zwei Achsen zu zwei Fahrzeugen. Wechsle das Fahrzeug und verfolge die Spur zurück zum Auftrag.',
    ],
    solstice: [
      'Solstice · Pumpendurchfluss',
      'FLOW-8 nutzt eine Formel im A2L und ein S-Record-Abbild. Der Rohwert 150 entspricht 225 l/h.',
    ],
    swapped: [
      'Bericht vertauscht',
      'Beide Berichte heißen BENCH-02. Für Boreal liegt der gleichnamige Bericht aus Solstice vor.',
    ],
    missing: [
      'Gegenimport fehlt',
      'Der Plan verlangt einen Beleg für die Rücklesung. Der Eintrag fehlt im Quellensatz.',
    ],
    duplicate: ['Fahrzeug doppelt', 'Ein Fahrzeug ist zweimal mit derselben Revision aufgeführt.'],
    local: [
      'Eigene Dateien',
      'Drei lokale Dateien, jeweils bis 256 KiB. Prüfsumme getrennt verwahren. Die Prüfung läuft im Browser und ändert kein Projekt.',
    ],
  },
  stages: {
    plan: 'Prüfplan',
    sources: 'Quellen',
    order: 'Auftrag',
    build: 'Software-Build',
    a2l: 'A2L',
    delta: 'Wertänderung',
    readback: 'Gegenimport',
    bench: 'Prüfbericht',
    vehicle: 'Fahrzeug',
  },
  codes: {
    INPUT: 'Dateiformat, Version und Pflichtfelder prüfen.',
    PIN: 'Die Planprüfsumme weicht ab. Die gesondert verwahrte Referenz prüfen.',
    CONTEXT:
      'Der Beleg gehört zu einem anderen Projekt, Prüflauf oder Versionsstand. Zuordnung prüfen.',
    MISSING: 'Ein geforderter Beleg fehlt. Den ursprünglichen Beleg ergänzen.',
    DUPLICATE: 'Eine Zuordnung ist doppelt. Jeden Beleg genau einmal angeben.',
    EXTRA: 'Ein Beleg steht außerhalb des vereinbarten Prüfplans.',
    DIGEST: 'Der Inhalt stimmt mit der vereinbarten Prüfsumme nicht überein.',
    LINK: 'Der Verweis auf den Vorgänger führt zu einer anderen Station.',
    ORIGINAL: 'Ein Original weicht vom vereinbarten Stand ab.',
    SCOPE: 'Schlüssel, Einheit oder Zielwert liegt außerhalb des Auftrags.',
    DELTA: 'Abbilder, Revision und ausgewiesene Änderungen stimmen nicht überein.',
    READBACK:
      'Die Rücklesung passt nicht zur Übergabe. Im Gegenimport den angegebenen Fehler prüfen.',
    BENCH: 'Prüfbericht, Aufbau, Ergebnis und Gültigkeit am Stichtag prüfen.',
    VEHICLE: 'Fahrzeugstand, Hardware, Software, RXSWIN und Revision mit dem Build abgleichen.',
  },
  match: 'Nachweiskette vollständig',
  records: 'Belege',
  cells: 'Zellen',
  vehicles: 'Fahrzeuge',
  asOf: 'Stichtag',
  route: 'Prüfpfad',
  back: 'Zurück zum Auftrag',
  forward: 'Zum Fahrzeug',
  select: 'Fahrzeug wählen',
  version: 'Version',
  value: 'Änderung',
  revision: 'Zielrevision',
  wait: 'Alle drei Dateien auswählen. Die Prüfung verwendet ausschließlich deine Eingaben.',
  invalid: 'Datei leer oder größer als 256 KiB. Bitte Auswahl prüfen.',
  hint: 'Die Prüfung gilt für den angegebenen Stichtag. Herkunft, Feldabnahme und Freigabe müssen unabhängig belegt werden.',
} as const
export type Scenario = keyof typeof de.cases
export type PlanCopy = Record<Exclude<keyof typeof de, 'cases' | 'codes' | 'stages'>, string> & {
  cases: Record<Scenario, readonly [string, string]>
  codes: Record<Issue['code'], string>
  stages: Record<Issue['stage'], string>
}
const en: PlanCopy = {
  intro: 'Which vehicles belong to the work order? Follow the change to the vehicle and back.',
  cases: {
    boreal: [
      'Boreal · Torque',
      'WO-17 leads through a two-axis map to two vehicles. Select another vehicle and follow the evidence back to the order.',
    ],
    solstice: [
      'Solstice · Pump flow',
      'FLOW-8 uses an A2L formula and an S-record image. The raw value 150 represents 225 l/h.',
    ],
    swapped: [
      'Report swapped',
      'Both reports are called BENCH-02. Boreal received the report from Solstice.',
    ],
    missing: [
      'Readback missing',
      'The plan requires a readback record. Its entry is missing from the sources.',
    ],
    duplicate: ['Duplicate vehicle', 'One vehicle appears twice at the same revision.'],
    local: [
      'Local files',
      'Three local files, up to 256 KiB each. Keep the plan digest separately. Checks run in your browser and leave projects untouched.',
    ],
  },
  stages: {
    plan: 'Evidence plan',
    sources: 'Sources',
    order: 'Work order',
    build: 'Software build',
    a2l: 'A2L',
    delta: 'Value change',
    readback: 'Tool readback',
    bench: 'Bench report',
    vehicle: 'Vehicle',
  },
  codes: {
    INPUT: 'Check the file format, version and required fields.',
    PIN: 'The plan digest differs. Check the separately stored reference.',
    CONTEXT: 'A record belongs to a different project, test run or version. Check its assignment.',
    MISSING: 'Required evidence is missing. Supply the original record.',
    DUPLICATE: 'The assignment is ambiguous. Supply each record exactly once.',
    EXTRA: 'The evidence includes a record outside the agreed plan.',
    DIGEST: 'The contents differ from the agreed digest.',
    LINK: 'The parent reference points to a different stage.',
    ORIGINAL: 'An original differs from the agreed version.',
    SCOPE: 'The key, unit or target value falls outside the order.',
    DELTA: 'The images, revision and declared changes disagree.',
    READBACK: 'The readback does not match the transfer. Check the error in the readback view.',
    BENCH: 'Check the report, setup, result and validity on the assessment date.',
    VEHICLE:
      'Check the vehicle configuration, hardware, software, RXSWIN and revision against the build.',
  },
  match: 'Evidence chain complete',
  records: 'Records',
  cells: 'Cells',
  vehicles: 'Vehicles',
  asOf: 'As of',
  route: 'Evidence path',
  back: 'Back to order',
  forward: 'To vehicle',
  select: 'Select vehicle',
  version: 'Version',
  value: 'Change',
  revision: 'Target revision',
  wait: 'Select all three files. Only your inputs will be used.',
  invalid: 'File empty or larger than 256 KiB. Check the selected files.',
  hint: 'This check applies to the assessment date. Provenance, field acceptance and approval require independent evidence.',
}
export const planCopy: Record<'de' | 'en', PlanCopy> = { de, en }

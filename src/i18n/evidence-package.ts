import type { PackageReport, Revocation } from '../../contracts/e7/evidence-package'
type Code = NonNullable<PackageReport['issue']>['code']
const de = {
  intro: 'Was war freigegeben? Welche Fahrzeuge brauchen nach einem Widerruf eine neue Prüfung?',
  cases: {
    history: [
      'Ursprüngliche Freigaben',
      'Ein zweites Team prüft die Übergabe für drei Fahrzeuge ohne Zugriff auf das Stammprojekt. Wähle anschließend „Widerruf prüfen“.',
    ],
    revoked: [
      'Widerruf prüfen',
      'Beim Prüfstand für BENCH-02 wurde eine Abweichung festgestellt. V-16 verwendet weiterhin BENCH-01. Vergleiche die Auswirkungen mit den damaligen Freigaben.',
    ],
    extra: [
      'Zusatzdatei',
      'Das Paket enthält eine nicht vereinbarte Auditdatei. Die Übernahme muss stoppen.',
    ],
    missing: [
      'Pflichtquelle fehlt',
      'Die Quellen zum zweiten Prüfplan fehlen. Die Prüfung darf keine Daten aus Beispielen ergänzen.',
    ],
    receive: [
      'Paket öffnen',
      'Vereinbarung und Paket getrennt auswählen. Für einen Widerruf zusätzlich die Mitteilung und deren unabhängig gesicherte Prüfsumme laden.',
    ],
    send: [
      'Paket erstellen',
      'Lade die vorab bestätigte Vereinbarung. Wähle alle zugehörigen Prüfpläne und Quellen sowie die Entscheidungsdatei zusammen aus. Die Reihenfolge ist frei.',
    ],
  },
  codes: {
    INPUT: 'Version, Dateigröße und Pflichtfelder prüfen.',
    AGREEMENT: 'Die Vereinbarung enthält doppelte Prüfpläne.',
    INVENTORY:
      'Nur die vereinbarten Dateien sind zulässig. Anzahl, Namen und Reihenfolge im Paket prüfen.',
    SCOPE: 'Empfänger, Projekt, Stand oder Geltungsbereich passt nicht zur Vereinbarung.',
    MANIFEST: 'Das Inhaltsverzeichnis stimmt mit den Quelldateien nicht überein.',
    DIGEST: 'Mindestens eine Datei passt nicht zu ihrer vereinbarten Prüfsumme.',
    CHAIN:
      'Die Prüfung der Nachweiskette ist fehlgeschlagen. Den Plan und seine Quellen einzeln prüfen.',
    CHECK: 'Die Prüfung ist unvollständig, doppelt oder dem falschen Stand zugeordnet.',
    RELEASE: 'Prüfung, Fahrzeug, Zeitfolge und freigebende Stelle abgleichen.',
    NOTICE: 'Prüfsumme, Zeitpunkt und Zuordnung der Widerrufsmitteilung prüfen.',
    REVOKED:
      'Der Prüfbericht ist widerrufen. Nur die betroffenen Freigaben müssen erneut geprüft werden.',
  },
  reasons: {
    'bench-drift': 'Prüfstandsabweichung',
    'wrong-setup': 'Falscher Aufbau',
    'invalid-data': 'Ungültige Daten',
    withdrawn: 'Bericht zurückgezogen',
  },
  history: 'Historische Freigaben',
  match: 'Freigaben reproduziert',
  blocked: 'Erneut zu prüfen',
  excluded: 'Vom Widerruf ausgenommen',
  impact: 'Auswirkungen',
  reason: 'Grund',
  issued: 'Widerrufen am',
  vehicle: 'Fahrzeug',
  vehicles: 'Fahrzeuge',
  orders: 'Aufträge',
  checks: 'Prüfungen',
  releases: 'Freigaben',
  release: 'Freigabe',
  check: 'Prüfung',
  revision: 'Revision',
  order: 'Auftrag',
  report: 'Prüfbericht',
  reviewer: 'Geprüft von',
  authority: 'Freigegeben von',
  released: 'Freigegeben',
  date: 'Paketstand',
  recipient: 'Empfänger',
  manifest: 'Inhaltsverzeichnis',
  files: 'Dateien',
  cells: 'Zellen',
  packet: 'Nachweispaket',
  agreement: 'Separate Vereinbarung',
  notice: 'Widerrufsmitteilung',
  pin: 'Prüfsumme des Widerrufs',
  optional: 'Optional als Paar',
  sources: 'Prüfpläne, Quellen und Entscheidungen',
  download: 'Paket speichern',
  wait: 'Die ausgewählten Eingaben sind noch unvollständig.',
  local: 'Alles bleibt im Browser. Maximal 256 KiB pro Datei und für das fertige Paket.',
  invalid:
    'Auswahl unvollständig, doppelt, leer oder zu groß. Dateien und vereinbarte Prüfsummen abgleichen.',
  historyHint:
    'Der Nachweis gilt für den damaligen Stand. Spätere Widerrufe werden nur mit gesonderter Mitteilung geprüft.',
  hint: 'Die Prüfung bestätigt keine Identität und erteilt keine Fahrzeugfreigabe. Die Vereinbarung und die Prüfsumme des Widerrufs jeweils getrennt sichern.',
  inputs: 'Beispieldateien',
  pastHash: 'Prüfsumme der Historie',
  viewNow: 'Widerruf anwenden',
  viewPast: 'Historie wiederholen',
  separate:
    'Das Paket enthält die damaligen Freigaben. Die Widerrufsmitteilung separat weitergeben und ihre Prüfsumme über einen zweiten Kanal bestätigen.',
} as const
export type Scenario = keyof typeof de.cases
export type PackageCopy = Record<
  Exclude<keyof typeof de, 'cases' | 'codes' | 'reasons'>,
  string
> & {
  cases: Record<Scenario, readonly [string, string]>
  codes: Record<Code, string>
  reasons: Record<Revocation['reason'], string>
}
const en: PackageCopy = {
  intro: 'Which vehicles were approved? Which ones need another review after a report is revoked?',
  cases: {
    history: [
      'Original approvals',
      'A second team checks the handover for three vehicles without access to the source project. Next, choose “Check revocation”.',
    ],
    revoked: [
      'Check revocation',
      'The test bench used for BENCH-02 showed drift. V-16 still uses BENCH-01. Compare the impact with the original approvals.',
    ],
    extra: [
      'Extra file',
      'The package contains an audit file outside the agreement. The check must stop.',
    ],
    missing: [
      'Missing source',
      'The sources for the second plan are missing. The checker cannot fill gaps with example data.',
    ],
    receive: [
      'Open package',
      'Select the agreement and package separately. To check a revocation, also load its notice and independently retained digest.',
    ],
    send: [
      'Create package',
      'Load the agreed scope first. Select all corresponding plans, sources and the decisions file together, in any order.',
    ],
  },
  codes: {
    INPUT: 'Check the format version, file size and required fields.',
    AGREEMENT: 'The agreement contains duplicate plans.',
    INVENTORY: 'Only agreed files are allowed. Check their count, names and order in the package.',
    SCOPE: 'The recipient, project, revision or scope differs from the agreement.',
    MANIFEST: 'The inventory does not match the source files.',
    DIGEST: 'A file differs from its agreed digest.',
    CHAIN: 'An evidence chain failed verification. Check the plan and sources separately.',
    CHECK: 'A check is missing, duplicated or assigned to a different revision.',
    RELEASE: 'Check the vehicle, review, timing and approving authority.',
    NOTICE: 'Check the digest, time and target of the revocation notice.',
    REVOKED: 'The report was revoked. Only the affected approvals need a new review.',
  },
  reasons: {
    'bench-drift': 'Bench drift',
    'wrong-setup': 'Wrong setup',
    'invalid-data': 'Invalid data',
    withdrawn: 'Report withdrawn',
  },
  history: 'Historical approvals',
  match: 'Approvals reproduced',
  blocked: 'Review required',
  excluded: 'Unaffected by revocation',
  impact: 'Impact',
  reason: 'Reason',
  issued: 'Revoked at',
  vehicle: 'Vehicle',
  vehicles: 'Vehicles',
  orders: 'Work orders',
  checks: 'Checks',
  releases: 'Approvals',
  release: 'Approval',
  check: 'Check',
  revision: 'Revision',
  order: 'Order',
  report: 'Bench report',
  reviewer: 'Reviewed by',
  authority: 'Approved by',
  released: 'Approved',
  date: 'Package closed',
  recipient: 'Recipient',
  manifest: 'Package contents',
  files: 'Files',
  cells: 'Cells',
  packet: 'Evidence package',
  agreement: 'Separate agreement',
  notice: 'Revocation notice',
  pin: 'Revocation digest',
  optional: 'Optional pair',
  sources: 'Plans, sources and decisions',
  download: 'Save package',
  wait: 'Some inputs are still missing.',
  local: 'All checks run in the browser. Each file and the final package are limited to 256 KiB.',
  invalid:
    'Some files are missing, duplicated, empty or too large. Check the selection and agreed digests.',
  historyHint:
    'This reproduces the historical decision. Checking a later revocation requires a separate notice.',
  hint: 'This check does not verify identities or authorise a vehicle release. Retain the agreement and the revocation digest separately.',
  inputs: 'Sample files',
  pastHash: 'History digest',
  viewNow: 'Apply revocation',
  viewPast: 'Replay history',
  separate:
    'The package preserves the original approvals. Provide the notice separately and confirm its digest through a second channel.',
}
export const packageCopy: Record<'de' | 'en', PackageCopy> = { de, en }

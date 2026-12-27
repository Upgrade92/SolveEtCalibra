import type { Language } from './locale'

const de = {
  sample: 'Synthetischer Test',
  intro: 'Welche Belege für Tool-Qualifizierung und SUMS gehören zu diesem Stand?',
  download: 'Index speichern',
  plan: 'Prüfplan',
  schema: 'JSON-Schema',
  scenario: 'Prüffall',
  pass: 'Index vollständig',
  stop: 'Bestätigung gesperrt',
  count: 'Verweise gültig',
  checkpoint: 'Prüfzeitpunkt',
  recorded: 'Bei Erfassung',
  revoked: 'Nach Widerruf',
  withdrawal:
    'Der Beleg proof-042 wurde nach der Erfassung widerrufen. Sein Import und die darauf verweisenden Aufträge müssen erneut geprüft werden. Der ursprüngliche Index bleibt unverändert.',
  chain: 'Nachweiskette',
  direct: 'Befund',
  indirect: 'Betroffen',
  valid: 'Gültig',
  requires: 'Abhängig von',
  requirement: 'Anforderung',
  scope: 'Einsatzgrenze',
  toolUse: 'Offline-Vergleich des synthetischen Rückimports',
  vehicleUse: 'Offline-Prüfung des historischen Fahrzeugstands',
  failure: 'Fehlwirkung',
  detection: 'Erkennung',
  result: 'Test laut Index',
  artifact: 'Artefakt',
  missing: 'Fehlt',
  duplicated: '2 Einträge',
  clear: 'Bestanden',
  failed: 'Fehlgeschlagen',
  original: 'Vorgabe',
  observed: 'Im Index',
  report: 'Prüfbericht speichern',
  files: 'Dateien und Prüfsummen',
  file: 'Indexdatei',
  read: 'Eintrag als JSON',
  cli: 'Lokal nachprüfen',
  loading: 'Prüfe Verweise …',
  error: 'Der Index konnte nicht geprüft werden.',
  notice:
    'Geprüft wird die Vollständigkeit des synthetischen Index. Das Ergebnis erteilt weder eine Tool-Qualifikation noch eine Fahrzeugfreigabe.',
  rows: [
    [
      'Werkzeug',
      'Rohwerte trotz gleichem Anzeigetext unterscheiden.',
      '„Hot“ verdeckt einen Wechsel von 22 auf 23.',
      'Die Rohwerte und die vollständige Texttabelle des Rückimports vergleichen.',
    ],
    [
      'Iststand',
      'Den verbauten Stand für jede xCU eindeutig zuordnen.',
      'Die RXSWIN bleibt gleich, obwohl sich die Software ändert.',
      'Hardware, Software, Prüfsumme, RXSWIN und Revision zusammen prüfen.',
    ],
    [
      'Fahrzeug',
      'Das Fahrzeugmanifest gegen das damalige Sollmodell prüfen.',
      'Eine zusätzlich erforderliche xCU fehlt.',
      'GT-02 auswerten und das Manifest für GT_EU erneut erzeugen.',
    ],
    [
      'Entscheidung',
      'Die Entscheidung an den damaligen Import binden.',
      'Eine spätere Buchung wird mit derselben Revision verwechselt.',
      'Import, Version, Entscheidung und Beleg im historischen Export abgleichen.',
    ],
    [
      'Aufträge',
      'Beide Aufträge zum richtigen Beleg zurückverfolgen.',
      'Ein Vorgang verweist auf die falsche historische Entscheidung.',
      'Die Referenzen von GT-417 und CB-815 mit release-042 und proof-042 vergleichen.',
    ],
  ],
  cases: {
    clean: [
      'Referenzlauf',
      'Der Werkzeugtest bezieht sich auf ECU_02. Die vier Fahrzeugbelege für GT_EU bauen aufeinander auf. Wähle einen Verweis, um seine Prüfung nachzuvollziehen.',
    ],
    scope: [
      'Richtiger Beleg, falsches Ziel',
      'Der gültige Rückimport von ECU_02 ersetzt das Fahrzeugmanifest. Diese xCU gehört nicht zum geprüften GT_EU.',
    ],
    software: [
      'Neue Software, gleiche RXSWIN',
      'Beide Stände tragen OR-GT-001. Für SW2 verlangt GT-02 zusätzlich THM_01 mit SW1. Diese xCU fehlt.',
    ],
    rxswin: [
      'RXSWIN geändert',
      'Die angegebene RXSWIN der Motorsteuerung passt nicht mehr zur hinterlegten Software.',
    ],
    later: [
      'Falsche Importversion',
      'Beide Importe haben denselben Revisionshash. Die Entscheidung release-042 gehört zu imp-041 in Version 8.',
    ],
    hash: [
      'Prüfsumme geändert',
      'Die Prüfsumme des eingetragenen Manifests weicht vom unabhängig hinterlegten Original ab.',
    ],
    missing: [
      'Pflichtbeleg fehlt',
      'Der Index enthält keinen Verweis auf das Fahrzeugmanifest. Im Prüfplan bleibt dieser Nachweis verpflichtend.',
    ],
    duplicate: [
      'Doppelter Verweis',
      'Für die Entscheidung gibt es zwei Verweise. Auch identische Einträge verhindern eine eindeutige Zuordnung.',
    ],
    stale: [
      'Veraltete Revision',
      'Der Eintrag für das Getriebe gehört zu einer anderen Revision. Die übrigen Angaben reichen zur Zuordnung nicht aus.',
    ],
    failed: [
      'Werkzeugtest fehlgeschlagen',
      'Die vier SUMS-Verweise sind konsistent. Der offene Werkzeugnachweis sperrt die Bestätigung des gesamten Index.',
    ],
  },
} as const
export type EvidenceCase = keyof typeof de.cases
export type QualificationCopy = Record<Exclude<keyof typeof de, 'cases' | 'rows'>, string> & {
  rows: ReadonlyArray<readonly [string, string, string, string]>
  cases: Record<EvidenceCase, readonly [string, string]>
}
const en: QualificationCopy = {
  sample: 'Synthetic test',
  intro: 'Which tool qualification and SUMS records belong to this configuration?',
  download: 'Save index',
  plan: 'Test plan',
  schema: 'JSON schema',
  scenario: 'Test case',
  pass: 'Index complete',
  stop: 'Confirmation blocked',
  count: 'valid references',
  checkpoint: 'Checkpoint',
  recorded: 'As recorded',
  revoked: 'After revocation',
  withdrawal:
    'The record proof-042 was revoked after capture. Recheck the import and the work items that reference it. The original index is unchanged.',
  chain: 'Evidence chain',
  direct: 'Finding',
  indirect: 'Affected',
  valid: 'Valid',
  requires: 'Depends on',
  requirement: 'Requirement',
  scope: 'Scope',
  toolUse: 'Offline comparison of the synthetic return',
  vehicleUse: 'Offline review of the historical vehicle configuration',
  failure: 'Failure effect',
  detection: 'Detection',
  result: 'Test as reported',
  artifact: 'Artifact',
  missing: 'Missing',
  duplicated: '2 entries',
  clear: 'Passed',
  failed: 'Failed',
  original: 'Expected',
  observed: 'In the index',
  report: 'Save report',
  files: 'Files and checksums',
  file: 'Index file',
  read: 'Entry as JSON',
  cli: 'Verify locally',
  loading: 'Checking references …',
  error: 'Could not check the index.',
  notice:
    'Only the completeness of the synthetic index is checked. This result grants neither tool qualification nor vehicle approval.',
  rows: [
    [
      'Tool',
      'Distinguish raw values even when the displayed text matches.',
      '“Hot” conceals a change from 22 to 23.',
      'Compare raw values and the complete text table returned by the tool.',
    ],
    [
      'Configuration',
      'Identify the installed configuration for each xCU.',
      'The RXSWIN stays the same when software changes.',
      'Check hardware, software, checksum, RXSWIN and revision together.',
    ],
    [
      'Vehicle',
      'Verify the vehicle manifest against the original model.',
      'A newly required xCU is missing.',
      'Evaluate GT-02 and reproduce the manifest for GT_EU.',
    ],
    [
      'Decision',
      'Bind the decision to the historical import.',
      'A later import has the same revision.',
      'Match the import, version, decision and proof against the historical export.',
    ],
    [
      'Work items',
      'Trace both work items to the correct proof.',
      'A work item points to the wrong historical record.',
      'Check the references from GT-417 and CB-815 against release-042 and proof-042.',
    ],
  ],
  cases: {
    clean: [
      'Reference run',
      'The tool test covers ECU_02. The four vehicle records for GT_EU depend on each other. Select a reference to inspect the check.',
    ],
    scope: [
      'Valid proof, wrong target',
      'A valid return for ECU_02 replaces the vehicle manifest. This xCU does not belong to the GT_EU configuration under review.',
    ],
    software: [
      'New software, same RXSWIN',
      'Both versions use OR-GT-001. With SW2, GT-02 also requires THM_01 running SW1. That xCU is missing.',
    ],
    rxswin: [
      'Changed RXSWIN',
      'The engine controller RXSWIN no longer matches the recorded software.',
    ],
    later: [
      'Wrong import version',
      'Both imports have the same revision hash. Decision release-042 belongs to imp-041 at version 8.',
    ],
    hash: [
      'Changed checksum',
      'The manifest checksum in the index differs from the independently recorded original.',
    ],
    missing: [
      'Missing evidence',
      'The manifest reference is absent from the index. The test plan still requires it.',
    ],
    duplicate: [
      'Duplicate reference',
      'Two references point to the decision. Even identical duplicates make the mapping ambiguous.',
    ],
    stale: [
      'Outdated revision',
      'The transmission record belongs to a different revision. The remaining fields cannot establish a match.',
    ],
    failed: [
      'Failed tool test',
      'All four SUMS references agree. The failed tool test blocks confirmation of the entire index.',
    ],
  },
}
export const qualificationCopy: Record<Language, QualificationCopy> = { de, en }

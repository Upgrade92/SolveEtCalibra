import type { Language } from './locale'
import type { cuts } from '../../contracts/e6/recovery'
const de = {
  sample: 'Synthetischer Test',
  intro:
    'Bleibt jede bestätigte Buchung bei einer Unterbrechung nach Schritt 9 genau einmal erhalten?',
  back: 'Zum API-Vertrag',
  states: 'Zustände speichern',
  replies: 'Antworten speichern',
  scenario: 'Prüffall',
  pass: 'Wiederanlauf bestätigt',
  stop: 'Erste Abweichung',
  responses: 'Antworten gültig',
  progress: 'Prüfung läuft …',
  error:
    'Die Prüfung konnte nicht abgeschlossen werden. Bitte öffne die Seite über HTTPS in einem aktuellen Browser.',
  points: 'Prüfzeitpunkte',
  phases: {
    before: 'Vor Ausfall',
    restored: 'Rücksicherung',
    retried: 'Wiederholung',
    final: 'Endstand',
  } satisfies Record<(typeof cuts)[number]['phase'], string>,
  step: 'Nach Schritt',
  metric: 'Merkmal',
  reference: 'Referenz',
  actual: 'Auszug',
  imports: 'Importe',
  decisions: 'Freigaben',
  consumed: 'Verbrauch der Challenge',
  conflict: 'Version im Konflikt',
  proof: 'Beleg',
  json: 'Zustand als JSON',
  good: 'Bestätigt',
  skipped: 'Nicht mehr geprüft',
  notice:
    'Synthetische Auszüge. Die Prüfung läuft lokal und ändert keine Projekte. Die Rücksicherung im Betrieb bleibt separat zu prüfen.',
  cases: {
    clean: [
      'Referenzlauf',
      'Die Freigabe übersteht die Rücksicherung. Erst der abgeglichene Import in Schritt 12 erhöht Orions Version von 8 auf 9. Lyra bleibt auf Version 3.',
    ],
    missing: [
      'Verlorener Import',
      'Nach der Rücksicherung fehlt Orions Import imp-041. Der Versionszähler steht weiterhin auf 8.',
    ],
    duplicate: [
      'Doppelte Freigabe',
      'Der erneute Abruf des Belegs muss dieselbe Entscheidung zurückgeben. Im Auszug steht release-042 zweimal.',
    ],
    reuse: [
      'Challenge erneut verbraucht',
      'Der zweite Versuch in Schritt 11 wurde abgewiesen. Trotzdem verzeichnet der Auszug einen zweiten Verbrauch derselben Challenge.',
    ],
    rollback: [
      'Version zurückgesetzt',
      'Lyra meldet nach der Rücksicherung Version 2. Bestätigt war bereits Version 3. Orions Stand bleibt unverändert.',
    ],
    proof: [
      'Beleg ausgetauscht',
      'Der Auszug nennt nach der Rücksicherung eine andere Belegkennung für dieselbe Freigabe.',
    ],
    conflict: [
      'Konflikt überschrieben',
      'Der historische Konflikt entstand bei Version 8. Der letzte Import darf die gespeicherte Konfliktantwort nicht auf 9 ändern.',
    ],
  },
} as const
export type RecoveryCase = keyof typeof de.cases
type Copy = Record<Exclude<keyof typeof de, 'cases' | 'phases'>, string> & {
  cases: Record<RecoveryCase, readonly [string, string]>
  phases: Record<keyof typeof de.phases, string>
}
const en: Copy = {
  sample: 'Synthetic test',
  intro: 'Does every confirmed transaction survive the interruption after step 9 exactly once?',
  back: 'Back to API contract',
  states: 'Save snapshots',
  replies: 'Save responses',
  scenario: 'Test case',
  pass: 'Recovery verified',
  stop: 'First mismatch',
  responses: 'valid responses',
  progress: 'Checking …',
  error: 'The check could not finish. Open this page over HTTPS in a current browser.',
  points: 'Checkpoints',
  phases: {
    before: 'Before outage',
    restored: 'Restored',
    retried: 'Retried',
    final: 'Final state',
  },
  step: 'After step',
  metric: 'Metric',
  reference: 'Reference',
  actual: 'Snapshot',
  imports: 'Imports',
  decisions: 'Approvals',
  consumed: 'Challenge uses',
  conflict: 'Version in conflict',
  proof: 'Proof',
  json: 'Snapshot as JSON',
  good: 'Confirmed',
  skipped: 'Not checked',
  notice:
    'Synthetic snapshots only. This local check leaves your projects untouched. A production restore needs separate verification.',
  cases: {
    clean: [
      'Reference run',
      'The approval survives the restore. Only the reconciled import at step 12 moves Orion from version 8 to 9. Lyra stays at version 3.',
    ],
    missing: [
      'Missing import',
      'After the restore, Orion’s import imp-041 is missing even though the version counter still reads 8.',
    ],
    duplicate: [
      'Duplicate approval',
      'Retrieving the receipt again must return the original decision. The snapshot contains two entries for release-042.',
    ],
    reuse: [
      'Challenge used twice',
      'Step 11 rejected the second attempt. The snapshot still records two uses of the same challenge.',
    ],
    rollback: [
      'Version rollback',
      'After the restore, Lyra reports version 2 despite having confirmed version 3. Orion is unaffected.',
    ],
    proof: [
      'Substituted proof',
      'The snapshot refers to a different proof for the same approval after the restore.',
    ],
    conflict: [
      'Overwritten conflict',
      'The original conflict was recorded at version 8. The final import must leave the historical conflict at 8.',
    ],
  },
}
export const recoveryCopy: Record<Language, Copy> = { de, en }

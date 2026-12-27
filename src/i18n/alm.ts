import type { Language } from './locale'

const de = {
  sample: 'Synthetischer Test',
  intro: 'Welche Meldungen ändern den Status eines Vorgangs in Jira oder Codebeamer?',
  back: 'Zum API-Vertrag',
  download: 'Ereignisse speichern',
  schema: 'JSON-Schema',
  scenario: 'Prüffall',
  pass: 'Verlauf konsistent',
  stop: 'Erste Abweichung',
  changes: 'Statuswechsel',
  repeats: 'Wiederholungen',
  applied: 'Übernommen',
  replay: 'Wiederholung',
  skipped: 'Nicht mehr geprüft',
  events: 'Zustellungen',
  ack: 'Bestätigung',
  current: 'Aktueller Stand',
  reference: 'Referenzlauf',
  observed: 'Diese Meldung',
  state: { open: 'Offen', in_review: 'In Prüfung', verified: 'Geprüft' },
  json: 'Ereignis als JSON',
  original: 'Erstmals bestätigt in Schritt',
  notice:
    'Lokaler Test mit Beispieldaten. Es besteht keine Verbindung zu einem Zielsystem. Ein ALM-Status erteilt keine Fahrzeugfreigabe.',
  cases: {
    clean: [
      'Referenzlauf',
      'Schritt 5 wiederholt die erste Meldung. Jira erhält die ursprüngliche Bestätigung für Version 41. Der Vorgang bleibt auf Version 42.',
    ],
    collision: [
      'Geänderte Wiederholung',
      'Die zweite Meldung verwendet dieselbe Ereignis-ID für ein anderes Ziel. Nur ein identischer Inhalt darf die frühere Bestätigung erhalten.',
    ],
    tenant: [
      'Falscher Mandant',
      'Der Vorgang gehört zu Orion. Die Meldung nennt Lyra als Mandanten.',
    ],
    item: [
      'Unbekannter Vorgang',
      'Für Codebeamer ist nur CB-815 zugeordnet. Die Meldung für CB-819 kann keinem geprüften Vorgang zugewiesen werden.',
    ],
    gap: [
      'Versionslücke',
      'Auf Jira-Version 41 folgt direkt 43. Die fehlende Version 42 muss zuerst geklärt werden.',
    ],
    stale: [
      'Veraltete Meldung',
      'Version 41 kommt mit einer neuen Ereignis-ID nach Version 42 an. Damit fehlt der Bezug zur ursprünglichen Bestätigung.',
    ],
    same: [
      'Version doppelt vergeben',
      'Eine neue Ereignis-ID beansprucht die bereits gebuchte Jira-Version 41. Die Reihenfolge ist nicht eindeutig.',
    ],
    evidence: [
      'Falscher Nachweis',
      'Die Entscheidung release-042 gehört zu Importversion 8. Version 9 hat zwar denselben Revisionshash, ist aber ein anderer Import.',
    ],
    transition: [
      'Prüfung übersprungen',
      'Vom offenen Vorgang direkt zum geprüften Stand fehlt der Zwischenschritt „In Prüfung“.',
    ],
  },
} as const
export type AlmCase = keyof typeof de.cases
type Copy = Record<Exclude<keyof typeof de, 'cases' | 'state'>, string> & {
  cases: Record<AlmCase, readonly [string, string]>
  state: Record<keyof typeof de.state, string>
}
const en: Copy = {
  sample: 'Synthetic test',
  intro: 'Which deliveries change the status of an item in Jira or Codebeamer?',
  back: 'Back to API contract',
  download: 'Save events',
  schema: 'JSON schema',
  scenario: 'Test case',
  pass: 'Consistent history',
  stop: 'First mismatch',
  changes: 'Status changes',
  repeats: 'Retries',
  applied: 'Applied',
  replay: 'Retry',
  skipped: 'Not checked',
  events: 'Deliveries',
  ack: 'Acknowledgement',
  current: 'Current state',
  reference: 'Reference run',
  observed: 'This delivery',
  state: { open: 'Open', in_review: 'In review', verified: 'Verified' },
  json: 'Event as JSON',
  original: 'First acknowledged at step',
  notice:
    'Local test with synthetic data. No external systems are connected. An ALM status cannot grant vehicle approval.',
  cases: {
    clean: [
      'Reference run',
      'Step 5 repeats the first delivery. Jira receives the original acknowledgement for version 41. The item stays at version 42.',
    ],
    collision: [
      'Changed retry',
      'The second delivery reuses an event ID for a different destination state. Only identical content can receive the earlier acknowledgement.',
    ],
    tenant: ['Wrong tenant', 'The item belongs to Orion. The event names Lyra as its tenant.'],
    item: [
      'Unknown item',
      'Only CB-815 is mapped for Codebeamer. The delivery for CB-819 cannot be matched to a known item.',
    ],
    gap: [
      'Version gap',
      'Jira version 43 arrives right after version 41. Resolve the missing version 42 first.',
    ],
    stale: [
      'Stale delivery',
      'Version 41 arrives with a new event ID after version 42. It cannot be matched to the original acknowledgement.',
    ],
    same: [
      'Version claimed twice',
      'A new event ID claims the previously recorded Jira version 41. The order is ambiguous.',
    ],
    evidence: [
      'Wrong evidence',
      'Decision release-042 belongs to import version 8. Version 9 has the same revision hash but belongs to another import.',
    ],
    transition: [
      'Skipped review',
      'The item moves directly from open to verified, skipping the review step.',
    ],
  },
}
export const almCopy: Record<Language, Copy> = { de, en }

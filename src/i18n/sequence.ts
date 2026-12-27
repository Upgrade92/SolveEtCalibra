import type { Language } from './locale'
import type { Step } from '../../contracts/e6/orion-plan'

const de = {
  intro:
    'Welche Fehler fallen erst im Verlauf auf? Vergleiche 18 Antworten aus zwei Mandanten und zwei Standorten.',
  back: 'Zum API-Vertrag',
  notice: 'Nur synthetische Beispiele. Die Prüfung läuft offline und verifiziert keine Signaturen.',
  download: 'Protokoll herunterladen',
  scenario: 'Prüffall',
  pass: 'Folge konsistent',
  stopped: 'Erste Abweichung',
  reference: 'Referenz',
  actual: 'Beobachtet',
  steps: 'Antwortfolge',
  body: 'Antwort als JSON',
  skipped: 'Nicht mehr geprüft',
  good: 'Bestätigt',
  hint: 'Wähle eine Antwort für den Vergleich. Die Prüfung endet an der ersten Abweichung.',
  cases: {
    clean: [
      'Referenzlauf',
      'Alle Antworten passen zusammen. Auch eine erwartete Sperre mit HTTP 403, 409 oder 422 zählt als korrekt.',
    ],
    tenant: [
      'Falscher Mandant',
      'Lyra und Orion verwenden dieselbe Projekt- und Import-ID. Die Antwort für Lyra nennt den falschen Mandanten.',
    ],
    retry: [
      'Veränderte Wiederholung',
      'Der erste Import lieferte Version 8. Eine Wiederholung muss diese Antwort bewahren, auch wenn bereits Version 9 vorliegt.',
    ],
    offline: [
      'Offline-Stand überschrieben',
      'Ingolstadt arbeitet noch auf Basis von Version 7. Statt den Konflikt mit Version 8 zu melden, bestätigt die Antwort eine neue Buchung.',
    ],
    proof: [
      'Vertauschter Beleg',
      'Die Entscheidung verweist auf einen anderen Beleg als den im Prüfablauf vorgegebenen.',
    ],
    revoked: [
      'Entzogenes Zugriffsrecht',
      'Nach Entzug von releases:sign muss auch der erneute Freigabeaufruf scheitern. Das separate Leserecht für Exporte bleibt bestehen.',
    ],
    history: [
      'Veränderter Export',
      'Der Nachweis gehört zur freigegebenen Version 8. Der spätere Import von Version 9 darf diesen Bezug nicht verändern.',
    ],
  },
  names: {
    graz: 'Graz liefert Version 7 als Basis',
    lyra: 'Lyra importiert im eigenen Projekt',
    retry: 'Graz wiederholt die Anfrage',
    collision: 'Gleiche Import-ID mit anderem Build',
    offline: 'Ingolstadt liefert den Offline-Stand',
    foreign: 'Zugriff auf einen fremden Mandanten',
    rules: 'Regeln für Version 8',
    challenge: 'Bindung der Freigabe',
    release: 'Entscheidung für Version 8',
    receipt: 'Erneuter Belegabruf',
    spent: 'Erneute Nutzung der Challenge',
    reconciled: 'Abgeglichener Import als Version 9',
    'late-retry': 'Graz fragt die erste Antwort erneut ab',
    'late-offline': 'Ingolstadt wiederholt den Konflikt',
    'lyra-retry': 'Lyra fragt die eigene Antwort ab',
    revoked: 'Belegabruf nach Rechteentzug',
    export: 'Historischer Nachweis für Version 8',
    current: 'Regeln für Version 9',
  } satisfies Record<Step['step'], string>,
} as const

export type Scenario = keyof typeof de.cases
type Copy = Record<Exclude<keyof typeof de, 'names' | 'cases'>, string> & {
  cases: Record<Scenario, readonly [string, string]>
  names: Record<Step['step'], string>
}
const en: Copy = {
  intro:
    'Which errors only emerge across messages? Compare 18 responses across two tenants and two sites.',
  back: 'Back to API contract',
  notice: 'Synthetic examples only. This offline check does not verify signatures.',
  download: 'Download transcript',
  scenario: 'Test case',
  pass: 'Consistent sequence',
  stopped: 'First mismatch',
  reference: 'Reference',
  actual: 'Observed',
  steps: 'Response sequence',
  body: 'JSON response',
  skipped: 'Not checked',
  good: 'Confirmed',
  hint: 'Choose a response to compare. The check stops at the first mismatch.',
  cases: {
    clean: [
      'Reference run',
      'All responses match. An expected rejection with HTTP 403, 409 or 422 also counts as correct.',
    ],
    tenant: [
      'Wrong tenant',
      'Lyra and Orion use the same project and import IDs. The response for Lyra names the wrong tenant.',
    ],
    retry: [
      'Changed retry',
      'The first import returned version 8. The same request must return that response even after version 9 exists.',
    ],
    offline: [
      'Offline overwrite',
      'Ingolstadt is still working from version 7. The response confirms a new write instead of reporting a conflict with version 8.',
    ],
    proof: [
      'Substituted proof',
      'The decision refers to a different proof than the one specified in the test plan.',
    ],
    revoked: [
      'Revoked access',
      'Revoking releases:sign must block a retry of the release request. The separate permission to read exports is still active.',
    ],
    history: [
      'Changed export',
      'The evidence belongs to approved version 8. Importing version 9 later must leave that reference intact.',
    ],
  },
  names: {
    graz: 'Graz submits a change based on version 7',
    lyra: 'Lyra imports into its own project',
    retry: 'Graz retries the request',
    collision: 'Same import ID with a different build',
    offline: 'Ingolstadt submits an offline revision',
    foreign: 'Cross-tenant access',
    rules: 'Checks for version 8',
    challenge: 'Release binding',
    release: 'Decision on version 8',
    receipt: 'Retrieve the receipt again',
    spent: 'Reuse the challenge',
    reconciled: 'Reconciled import as version 9',
    'late-retry': 'Graz retrieves the first response',
    'late-offline': 'Ingolstadt retries the conflict',
    'lyra-retry': 'Lyra retrieves its own response',
    revoked: 'Retrieve receipt after revocation',
    export: 'Historical evidence for version 8',
    current: 'Checks for version 9',
  },
}
export const sequenceCopy: Record<Language, Copy> = { de, en }

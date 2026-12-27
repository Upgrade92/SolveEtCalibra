import type { Language } from './locale'

const de = {
  synthetic: 'Synthetischer Pilot',
  intro: 'Verfolge den Kaltstartauftrag und prüfe, welche Fahrzeuge ein Widerruf betrifft.',
  download: 'Fall speichern',
  report: 'Prüfbericht speichern',
  scenario: 'Prüffall',
  clock: 'Prüfzeitpunkt',
  release: 'Bei Freigabe',
  revoked: 'Nach Widerruf',
  ok: 'Auftrag nachgewiesen',
  stop: 'Prüfung gestoppt',
  impact: 'Erneut zu prüfen',
  unaffected: 'Unberührt',
  covered: 'Nachgewiesen',
  vehicle: 'Fahrzeug',
  why: 'Der Prüfstand hat BENCH-02 widerrufen. Nur die Fahrzeuge mit genau dieser ECM-Revision und diesem Bericht müssen erneut geprüft werden.',
  instruction: 'Wechsle zu „Nach Widerruf“ oder wähle ein Fahrzeug für die Rückwärtssuche.',
  result: 'Fahrzeugübersicht',
  scope: 'Auftragsumfang',
  owner: 'Verantwortlich',
  axis: 'Betriebspunkt',
  raw: 'Rohwert',
  find: 'Suche ab',
  forward: 'Auftrag',
  reverse: 'Rückwärtssuche',
  independent:
    'Diese ECM-Revision stammt aus dem Serienstand. Sie gehört zu keinem Änderungsauftrag in diesem Fall.',
  links: 'Belegkette',
  history: 'Historische Entscheidung',
  review: 'Freigabe im Beispiel',
  archive: 'Archiv',
  proof: 'Beleg',
  receipt: 'Prüfstandsbericht',
  unchanged:
    'Die damalige Entscheidung bleibt im Archiv. Die heutige Prüfung sperrt die Wiederverwendung des Berichts.',
  same: 'Die Prüfung zur Freigabe verwendet den archivierten Stand vom',
  files: 'Originale und lokale Prüfung',
  plan: 'Prüfplan',
  schema: 'JSON-Schema',
  loading: 'Belege werden geprüft …',
  error: 'Prüfung fehlgeschlagen.',
  notice:
    'Synthetische Offline-Prüfung mit einem Beispielprojekt. Keine reale Fahrzeugfreigabe oder Rückmeldung an ein Zielsystem.',
  cases: {
    clean: [
      'Referenzlauf',
      'Nur IdleSpeed und StartSpeed am vereinbarten Betriebspunkt ändern sich.',
    ],
    scope: [
      'EgrLimit außerhalb des Auftrags',
      '35 → 36 % ist laut A2L zulässig. Der Auftrag erlaubt keine Änderung von EgrLimit. Die Prüfung endet vor der Zuordnung zu Fahrzeugen.',
    ],
    range: [
      'Drehzahl über der Grenze',
      'Der Rohwert 2201 entspricht 1.100,5 rpm. Der Auftrag endet bei 1.100 rpm.',
    ],
    point: [
      'Falscher Betriebspunkt',
      'StartSpeed wurde zusätzlich bei 20 °C und 10 V geändert. Beauftragt ist nur der Punkt bei −20 °C und 10 V.',
    ],
    axes: [
      'Vertauschte Achsen',
      'Die Rückmeldung vertauscht Kühlmitteltemperatur und Batteriespannung bei unverändertem Wert von 1.050 rpm.',
    ],
    raw: [
      'Gleicher Text, anderer Rohwert',
      'Mode zeigt bei 10 und 11 jeweils „Cold“. Die Rückmeldung nennt 11, die CDFX enthält 10.',
    ],
    build: [
      'Andere Software, gleiche RXSWIN',
      'ECM-SW-8 ersetzt ECM-SW-7. Die identische RXSWIN belegt keine Übereinstimmung des Builds.',
    ],
    later: [
      'Falsche Importversion',
      'Die Rückmeldung nennt Version 3. Die Entscheidung gehört zu IMP-291 in Version 2, trotz gleicher ECM-Revision.',
    ],
    foreign: [
      'Fremdes Projekt',
      'Der Rückimport gehört zu OrionOther. Ein passender Parametername reicht für eine gemeinsame Belegkette nicht aus.',
    ],
    missing: [
      'Reifegrad fehlt',
      'Der Reifegrad von IdleSpeed fehlt. Die Prüfung darf ihn nicht aus der Übergabe ergänzen.',
    ],
    bench: [
      'Bericht zum falschen Stand',
      'BENCH-02 nennt die alte ECM-Revision. Die neue Revision hätte damit keinen passenden Bericht.',
    ],
    fleet: [
      'Fahrzeug C fehlt',
      'Die Stückliste wurde gekürzt. Ein fehlendes Fahrzeug darf bei einer Rückwärtssuche nicht unbemerkt verschwinden.',
    ],
  },
} as const
export type ChangeCase = keyof typeof de.cases
export type ChangeCopy = Record<Exclude<keyof typeof de, 'cases'>, string> & {
  cases: Record<ChangeCase, readonly [string, string]>
}
const en: ChangeCopy = {
  synthetic: 'Synthetic pilot',
  intro:
    'Follow the cold-start order to each vehicle and see who needs a new review after revocation.',
  download: 'Save case',
  report: 'Save report',
  scenario: 'Test case',
  clock: 'Checkpoint',
  release: 'At release',
  revoked: 'After revocation',
  ok: 'Order traced',
  stop: 'Check stopped',
  impact: 'Review required',
  unaffected: 'Unaffected',
  covered: 'Verified',
  vehicle: 'Vehicle',
  why: 'The bench withdrew BENCH-02. Only vehicles linked to this exact ECM revision and report need another review.',
  instruction: 'Switch to “After revocation” or select a vehicle to trace its origin.',
  result: 'Vehicle impact',
  scope: 'Order scope',
  owner: 'Owner',
  axis: 'Operating point',
  raw: 'Raw value',
  find: 'Trace from',
  forward: 'Order',
  reverse: 'Reverse lookup',
  independent:
    'This ECM revision belongs to the production baseline. It has no change order in this case.',
  links: 'Evidence chain',
  history: 'Historical decision',
  review: 'Sample approval',
  archive: 'Archive',
  proof: 'Evidence',
  receipt: 'Bench report',
  unchanged: 'The original decision is archived. The current check blocks reuse of the report.',
  same: 'The release check uses the archive from',
  files: 'Originals and local verification',
  plan: 'Test plan',
  schema: 'JSON Schema',
  loading: 'Checking evidence …',
  error: 'Check failed.',
  notice:
    'Synthetic offline check for a sample project. It grants no vehicle approval and writes nothing to an external system.',
  cases: {
    clean: [
      'Reference run',
      'Only IdleSpeed and StartSpeed at the specified operating point change.',
    ],
    scope: [
      'EgrLimit outside scope',
      '35 → 36 % is valid under the A2L. The order excludes EgrLimit. The check stops before assigning any vehicle.',
    ],
    range: ['Speed above limit', 'Raw value 2201 means 1,100.5 rpm. The order ends at 1,100 rpm.'],
    point: [
      'Wrong operating point',
      'StartSpeed also changed at 20 °C and 10 V. Only the point at −20 °C and 10 V is in scope.',
    ],
    axes: [
      'Swapped axes',
      'The observation swaps coolant temperature and battery voltage while the value remains 1,050 rpm.',
    ],
    raw: [
      'Same text, different raw value',
      'Mode displays “Cold” for both 10 and 11. The observation records 11, the CDFX contains 10.',
    ],
    build: [
      'Different software, same RXSWIN',
      'ECM-SW-8 replaces ECM-SW-7. The identical RXSWIN cannot establish a build match.',
    ],
    later: [
      'Wrong import version',
      'The observation names version 3. The decision refers to IMP-291 version 2 despite an identical ECM revision.',
    ],
    foreign: [
      'Different project',
      'The return belongs to OrionOther. A matching parameter name cannot establish a common chain of evidence.',
    ],
    missing: [
      'Missing maturity',
      'The maturity of IdleSpeed is missing. The checker cannot fill it in from the handoff.',
    ],
    bench: [
      'Report for the wrong revision',
      'BENCH-02 names the previous ECM revision. This leaves the new one without a matching report.',
    ],
    fleet: [
      'Missing vehicle C',
      'The bill of materials was shortened. A missing vehicle must be detected during the reverse lookup.',
    ],
  },
}
export const changeCopy: Record<Language, ChangeCopy> = { de, en }

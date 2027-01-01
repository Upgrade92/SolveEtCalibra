import { english } from './i18n/messages'
import { destinations, type Destination } from './workspace-home'

// Only fixed guide metadata is searchable. A sample is never merged with a local hit.
export const exampleTags: Record<Destination, string> = {
  'Lernzentrum öffnen':
    'Lernzentrum · Learning centre · Lernfolgen · Kurzvideos · Short videos · Tutorials',
  'Geführte Änderung': 'CR-291 · IMP-291 · BENCH-02 · DEC-291',
  'Ein Auftrag, zwei Fahrzeugstände': 'CR-291 · BENCH-02 · Serie_01 · Winter_02',
  Winterversuch: 'Serie_01 · Winter_02 · THM_01 · ECM_01 · TCM_01',
  'Unabhängige Gegenprüfung':
    'E7.2c · Sollbefund · Independent review · RV-16 · RV-17 · Boreal · Python',
  'Nachweispaket & Widerruf':
    'E7.2b · Übergabe · Belegpaket · Revocation · Boreal · RV-17 · BENCH-02',
  'Nachweiskette prüfen':
    'E7.2a · Prüfplan · Evidence plan · Boreal · Solstice · WO-17 · FLOW-8 · BENCH-02',
  Nachweisindex: 'E7 · SUMS · ISO 26262',
  Pilotversuch: 'E7 · CR-291',
  Qualifizierungsvorlagen: 'E7 · CR-291 · ISO 26262',
  Pilotübergabe: 'E8 · CR-291 · OBS-01',
  Pilotarchiv: 'E8 · CR-291 · OBS-01',
  'Störung und Rücknahme':
    'E8 · P4.34 · CR-291 · INC-291 · DR-01 · Runbook · Betriebsprobe · Update · Eskalation · Escalation · RTO · RPO',
  'API-Vertrag': 'E6 · REST · OpenAPI',
  'Antwortfolgen prüfen': 'E6 · API',
  'Wiederanlauf prüfen': 'E6 · Recovery',
  'ALM-Ereignisse prüfen': 'E7 · Jira · Codebeamer',
  'Kalibrierdaten im Rundlauf': 'E7 · CDFX',
  'Gegenimport prüfen': 'E7.1a · INCA · CANape · Rücklesung · Readback · RB-17',
  'Vollabbild abgleichen':
    'E7.1b · IR-42 · ORION-W2 · BIN · HEX · S19 · Rücklesung · Full image readback',
  'Rücklesungen bündeln':
    'E7.1c · RC-31 · Prüfkorpus · Werkzeugversion · Readback corpus · Tool version',
}
export function searchExamples(term: string) {
  const q = term.trim().toLowerCase()
  return (Object.keys(destinations) as Destination[]).filter(
    (key) => q && [key, english[key], exampleTags[key]].some((s) => s.toLowerCase().includes(q)),
  )
}

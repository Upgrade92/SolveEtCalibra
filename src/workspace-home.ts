import type { Message } from './i18n/messages'
import type { Replies } from './protocol'

export const areas = [
  'Arbeitsplatz',
  'Kalibrieren',
  'Varianten',
  'Fahrzeug',
  'Prüfen & Freigeben',
  'Pilot & Nachweise',
] as const satisfies readonly Message[]
export const destinations = {
  'Lernzentrum öffnen': './?learn=01',
  'API-Vertrag': './?contract=e6',
  'Antwortfolgen prüfen': './?contract=e6&trace=1',
  'Wiederanlauf prüfen': './?contract=e6&recovery=1',
  'ALM-Ereignisse prüfen': './?contract=e7',
  'Kalibrierdaten im Rundlauf': './?contract=e7&roundtrip=1',
  'Gegenimport prüfen': './?contract=e7&readback=1',
  'Vollabbild abgleichen': './?contract=e7&imageReadback=1',
  'Rücklesungen bündeln': './?contract=e7&corpus=1',
  'Unabhängige Gegenprüfung': './?contract=e7&review=1',
  'Nachweispaket & Widerruf': './?contract=e7&package=1',
  'Nachweiskette prüfen': './?contract=e7&plan=1',
  Nachweisindex: './?contract=e7&evidence=1',
  'Geführte Änderung': './?guide=CR-291',
  'Ein Auftrag, zwei Fahrzeugstände': './?contract=e7&trace=1',
  Pilotversuch: './?contract=e7&pilot=1',
  Qualifizierungsvorlagen: './?contract=e7&kit=1',
  Pilotübergabe: './?contract=e8',
  Pilotarchiv: './?contract=e8&archive=1',
  'Störung und Rücknahme': './?contract=e8&runbook=1',
  Winterversuch: './?demo=winter',
} as const satisfies Partial<Record<Message, string>>
export type Destination = keyof typeof destinations
export const pilotLinks: Destination[] = [
  'Geführte Änderung',
  'Ein Auftrag, zwei Fahrzeugstände',
  'Nachweiskette prüfen',
  'Nachweispaket & Widerruf',
  'Unabhängige Gegenprüfung',
  'Nachweisindex',
  'Pilotversuch',
  'Qualifizierungsvorlagen',
  'Pilotübergabe',
  'Pilotarchiv',
  'Störung und Rücknahme',
]
export const integrationLinks: Destination[] = [
  'API-Vertrag',
  'Antwortfolgen prüfen',
  'Wiederanlauf prüfen',
  'ALM-Ereignisse prüfen',
  'Kalibrierdaten im Rundlauf',
  'Gegenimport prüfen',
  'Vollabbild abgleichen',
  'Rücklesungen bündeln',
]

export const workPages = [
  'Projektübersicht',
  'Kalibrierdaten',
  'Vergleich',
  'Varianten',
  'Komponenten',
  'Variantenserien',
  'Vorlagen',
  'Fahrzeug',
  'Aufgaben',
  'Prüfung',
  'Audit-Log',
  'Zugriffsrechte',
] as const
export type WorkPage = (typeof workPages)[number]
export const lastAreaKey = (id: string) => 'SolveEtCalibra.lastArea.v1.' + id

export function startsAtHome(search: string, hash: string) {
  const q = new URLSearchParams(search)
  return (
    q.get('demo') !== 'winter' &&
    q.get('view') !== 'editor' &&
    !new URLSearchParams(hash.slice(1)).has('project')
  )
}

export function resumePage(project: string, read: (key: string) => string | null): WorkPage {
  try {
    const saved = read(lastAreaKey(project))
    return workPages.find((p) => p === saved) ?? 'Kalibrierdaten'
  } catch {
    return 'Kalibrierdaten'
  }
}

export function openTasks(counts: Replies['tasks']['counts']) {
  return counts.open + counts.doing + counts.review + counts.escalated
}

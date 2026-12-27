import { apply, empty, tip, type Command, type Project, type User, roles } from './core'

const sample = [
  ['IdleSpeed', 'Leerlaufdrehzahl', 'rpm', 600, 1200, 800, 'Motor'],
  ['TorqueLimit', 'Drehmomentgrenze', 'Nm', 50, 500, 340, 'Motor'],
  ['RevLimit', 'Abregeldrehzahl', 'rpm', 4000, 8000, 6500, 'Motor'],
  ['BoostTarget', 'Ladedruck Sollwert', 'mbar', 900, 2500, 1850, 'Luftpfad'],
  ['ThrottleMax', 'Drosselklappenwinkel', '°', 0, 90, 82, 'Luftpfad'],
  ['FuelPressure', 'Kraftstoffdruck', 'bar', 50, 350, 180, 'Kraftstoff'],
  ['InjectionTime', 'Einspritzdauer', 'µs', 200, 3000, 1450, 'Kraftstoff'],
  ['CoolantTarget', 'Kühlmittel Sollwert', '°C', 60, 110, 92, 'Thermik'],
  ['FanStart', 'Lüftereinschaltung', '°C', 75, 110, 98, 'Thermik'],
  ['OilTempMax', 'Öltemperaturgrenze', '°C', 90, 160, 135, 'Thermik'],
  ['StartSpeed', 'Startdrehzahl', 'rpm', 100, 600, 290, 'Motor'],
  ['LambdaTarget', 'Lambda Sollwert', '‰', 800, 1200, 1000, 'Abgas'],
  ['EgrLimit', 'Abgasrückführung', '%', 0, 65, 28, 'Abgas'],
  ['CatalystTemp', 'Katalysatortemperatur', '°C', 200, 950, 725, 'Abgas'],
] as const
const box = [
  ['ShiftUp', 'Hochschalten', 'rpm', 900, 5500, 3200, 'Getriebe'],
  ['ShiftDown', 'Zurückschalten', 'rpm', 700, 2400, 1250, 'Getriebe'],
] as const
function a2l(
  unit: string,
  items: readonly (readonly [string, string, string, number, number, number, string])[],
) {
  const names = [...new Set(items.map((a) => a[6]))]
  return [
    'ASAP2_VERSION 1 71',
    '/begin PROJECT Orion "Demo"',
    '/begin MODULE ' + unit + ' "Synthetic"',
    '/begin MOD_PAR "Orion" VERSION "3.4" /end MOD_PAR',
    '/begin MOD_COMMON "" BYTE_ORDER MSB_LAST /end MOD_COMMON',
    '/begin RECORD_LAYOUT Word FNC_VALUES 1 UWORD ROW_DIR DIRECT /end RECORD_LAYOUT',
    ...items.map(
      ([k, t, u, l, h], i) =>
        `/begin CHARACTERISTIC ${k} "${t}" VALUE ${4096 + 2 * i} Word 0 NO_COMPU_METHOD ${l} ${h} PHYS_UNIT "${u}" /end CHARACTERISTIC`,
    ),
    ...names.map(
      (g) =>
        `/begin FUNCTION ${g} "" /begin DEF_CHARACTERISTIC ${items
          .filter((x) => x[6] === g)
          .map((a) => a[0])
          .join(' ')} /end DEF_CHARACTERISTIC /end FUNCTION`,
    ),
    '/end MODULE',
    '/end PROJECT',
  ].join('\n')
}
const exampleSources = new Set([a2l('ECM_01', sample), a2l('TCM_01', box)])
export function isExampleSource(source: string) {
  return exampleSources.has(source)
}
export async function demo(withTemplate = true) {
  let p = empty()
  const step = async (cmd: Command, note: string, user: User = 'pilot') => {
    p = await apply(
      p,
      cmd,
      user,
      note,
      new Date(Date.UTC(2026, 0, 5 + p.log.length, 9, 30)).toISOString(),
    )
  }
  const v = 'Basis'
  await step({ kind: 'rename', name: 'Orion GT' }, 'Beispielprojekt initialisiert', 'admin')
  await step(
    { kind: 'create', xcu: 'ECM_01', v, source: a2l('ECM_01', sample) },
    'Motorsteuerung · Software 3.4',
  )
  await step(
    {
      kind: 'write',
      v,
      patch: { ...Object.fromEntries(sample.map((a) => [a[0], a[5]])), IdleSpeed: 760 },
    },
    'Referenzwerte importiert',
  )
  await step({ kind: 'write', v, patch: { IdleSpeed: 780 } }, 'Warmlauf abgestimmt')
  await step({ kind: 'release', v }, 'Referenzstand geprüft')
  await step({ kind: 'branch', v, id: 'Winter' }, 'Variante für Kaltstart')
  await step(
    { kind: 'write', v: 'Winter', patch: { IdleSpeed: 900, StartSpeed: 350 } },
    'Kaltstart angepasst',
  )
  await step({ kind: 'write', v, patch: { IdleSpeed: 800 } }, 'Leerlauf stabilisiert')
  await step(
    {
      kind: 'metadata',
      v,
      key: 'EgrLimit',
      attributes: { RXSWIN: 'OR-GT-001', 'Regulation Number': 'R83' },
      label: 'critical',
    },
    'Abgasrelevanten Parameter zur Prüfung markieren',
  )
  await step(
    { kind: 'capture', v, id: 'Thermik', keys: ['CoolantTarget', 'FanStart', 'OilTempMax'] },
    'Kühlstrategie sichern',
  )
  await step(
    { kind: 'create', xcu: 'TCM_01', v: 'Getriebe', source: a2l('TCM_01', box) },
    'Getriebesteuerung',
  )
  await step(
    { kind: 'write', v: 'Getriebe', patch: { ShiftUp: 3200, ShiftDown: 1250 } },
    'Schaltpunkte importiert',
  )
  await step({ kind: 'release', v: 'Getriebe' }, 'Schaltpunkte geprüft')
  await step(
    { kind: 'grant', keys: ['BoostTarget'], groups: ['Motor'] },
    'Motor und Ladedruck zugewiesen',
    'admin',
  )
  if (withTemplate)
    await step(
      {
        kind: 'template',
        v: 'Winter',
        id: 'Kaltstart',
        scope: 'xcu',
        keys: ['IdleSpeed', 'StartSpeed'],
      },
      'Leerlauf und Startdrehzahl für den Kaltstart',
    )
  return p
}
// No import, persistence or role switch in the user's project. The example is made
// with real domain commands and can be replayed independently from its JSON file.
export async function winterExample() {
  let p = empty()
  const step = async (cmd: Command, note: string, user: User = 'pilot') => {
    p = await apply(
      p,
      cmd,
      user,
      note,
      new Date(Date.UTC(2026, 1, 1, 9, p.log.length)).toISOString(),
    )
  }
  await step({ kind: 'rename', name: 'Winterversuch' }, 'Synthetische Versuchsreihe', 'admin')
  const units = [
    ['Motor', 'ECM_01', sample],
    ['Getriebe', 'TCM_01', box],
    ['Bordnetz', 'BCM_01', [['LightTimer', 'Nachlaufzeit', 's', 0, 120, 20, 'Licht']]],
    ['Thermik', 'THM_01', [['FanTarget', 'Lüfterziel', '%', 0, 100, 35, 'Thermik']]],
    ['Anzeige', 'DIS_01', [['Brightness', 'Helligkeit', '%', 0, 100, 70, 'Display']]],
  ] as const
  const mark = async (code: string) => {
    await step(
      {
        kind: 'metadata',
        v: 'Motor',
        key: 'EgrLimit',
        label: 'critical',
        attributes: { RXSWIN: code, 'Regulation Number': 'Demo' },
      },
      'Beispielkennung dokumentiert',
    )
    await step({ kind: 'approve', v: 'Motor' }, 'Prüfung der synthetischen Änderung', 'authority')
  }
  const variants = units.map(([v]) => v)
  for (const [v, xcu, params] of units) {
    await step({ kind: 'create', v, xcu, source: a2l(xcu, params) }, 'Versuchsmodul anlegen')
    await step(
      { kind: 'write', v, patch: Object.fromEntries(params.map((x) => [x[0], x[5]])) },
      'Referenzwerte laden',
    )
    if (v === 'Motor') await mark('SIM-001')
    await step({ kind: 'release', v }, 'Referenz freigeben')
  }
  await step({ kind: 'vehicle', id: 'Serie_01', variants }, 'Versuchsbasis festhalten')
  await step(
    { kind: 'write', v: 'Motor', patch: { EgrLimit: 26 } },
    'Geänderten Beispielwert prüfen',
  )
  await mark('SIM-002')
  await step({ kind: 'release', v: 'Motor' }, 'Geprüften Motorstand übernehmen')
  await step(
    { kind: 'write', v: 'Getriebe', patch: { ShiftUp: 3300 } },
    'Schaltpunkt im Winterversuch',
  )
  await step({ kind: 'release', v: 'Getriebe' }, 'Getriebe für Versuch freigeben')
  await step(
    { kind: 'vehicle', id: 'Winter_02', baseline: 'Serie_01', variants },
    'Versuchsstand dokumentieren',
  )
  return p
}

export const actions = {
  seriesRule: 'Serienregel aktiviert',
  series: 'Sammeländerung gebucht',
  benchPolicy: 'Prüfbericht verpflichtend',
  benchReport: 'Prüfbericht gebunden',
  revokeBench: 'Prüfbericht widerrufen',
  createTask: 'Aufgabe angelegt',
  assignTask: 'Aufgabe neu zugewiesen',
  taskAction: 'Aufgabenstatus geändert',
  create: 'Schema angelegt',
  rename: 'Projekt benannt',
  write: 'Werte geändert',
  cdf: 'CDFX importiert',
  metadata: 'Attribute geändert',
  migrate: 'Schema gewechselt',
  branch: 'Variante angelegt',
  merge: 'Varianten vereint',
  template: 'Vorlage erstellt',
  applyTemplate: 'Vorlage übernommen',
  capture: 'Komponente erstellt',
  use: 'Komponente angewendet',
  grant: 'Rechte geändert',
  approve: 'Review bestätigt',
  release: 'Freigegeben',
  integration: 'Integrationsmodell aktiviert',
  vehicle: 'Fahrzeug gebündelt',
} as const satisfies Record<Command['kind'], string>
export function audit(p: Project, format: 'csv' | 'md' | 'audit') {
  if (format === 'audit')
    return JSON.stringify(
      { project: p.name, head: tip(p), events: p.log, vehicles: p.vehicles },
      null,
      2,
    )
  const columns = [
    'UTC',
    'Rolle',
    'Vorgang',
    'Variante',
    'Details',
    'Kommentar',
    'Hinweis',
    'SHA-256',
    'Vorgänger',
    'Basis',
  ]
  const rows = p.log.map((e) => {
    const { kind, ...rest } = e.cmd
    const details =
      kind === 'create' || kind === 'migrate'
        ? JSON.stringify(e.changes ?? {})
        : JSON.stringify(rest)
    return [
      e.at,
      roles[e.user],
      actions[kind],
      'v' in e.cmd ? e.cmd.v : '',
      details,
      e.note,
      e.warning ? 'CB Warning' : '',
      e.hash,
      e.prev,
      e.parent ?? '',
    ]
  })
  if (format === 'csv') return [columns, ...rows].map(csvLine).join('\r\n')
  const esc = (x: string) =>
    x
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('|', '&#124;')
      .replaceAll('[', '&#91;')
      .replace(/[\r\n]+/g, ' ')
  return (
    '# ' +
    esc(p.name) +
    ' · SUMS\n\n' +
    [columns, columns.map(() => '---'), ...rows]
      .map((row) => '| ' + row.map(esc).join(' | ') + ' |')
      .join('\n')
  )
}

export function csvLine(row: (string | number)[]) {
  return row
    .map((field) => {
      const x = String(field)
      const guard = typeof field === 'string' && /^\s*[=+@-]/.test(x) ? "'" : ''
      return '"' + guard + x.replaceAll('"', '""') + '"'
    })
    .join(',')
}

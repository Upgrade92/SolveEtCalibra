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
const gears = [
  ...box,
  ['ShiftSport', 'Sport-Schaltpunkt', 'rpm', 1800, 6200, 4600, 'Getriebe'],
  ['LockupSpeed', 'Wandlerüberbrückung', 'km/h', 20, 130, 62, 'Getriebe'],
  ['GearOilMax', 'Getriebeölgrenze', '°C', 85, 145, 118, 'Thermik'],
  ['ClutchFill', 'Kupplungsfüllzeit', 'ms', 60, 350, 155, 'Getriebe'],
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
// Keep the versioned winter exercise and benchmark fixtures independent of the editable sample.
const engineSource = a2l('ECM_01', sample).replace(
  '/end MODULE',
  `
/begin COMPU_METHOD Celsius "" LINEAR "%4.0" "°C" COEFFS_LINEAR 1 0 /end COMPU_METHOD
/begin COMPU_METHOD Speed "" LINEAR "%4.0" "rpm" COEFFS_LINEAR 1 0 /end COMPU_METHOD
/begin COMPU_METHOD Percent "" LINEAR "%4.0" "%" COEFFS_LINEAR 1 0 /end COMPU_METHOD
/begin CHARACTERISTIC FanDuty "Lüfteransteuerung" CURVE 0x1040 Word 0 NO_COMPU_METHOD 0 100 PHYS_UNIT "%" MATRIX_DIM 6
/begin AXIS_DESCR FIX_AXIS CoolantTemp Celsius 6 70 120 FIX_AXIS_PAR_DIST 70 10 6 /end AXIS_DESCR
/end CHARACTERISTIC
/begin CHARACTERISTIC TorqueMap "Drehmomentanforderung" MAP 0x1060 Word 0 NO_COMPU_METHOD 0 400 PHYS_UNIT "Nm" MATRIX_DIM 4 3
/begin AXIS_DESCR FIX_AXIS EngineSpeed Speed 4 1000 5500 FIX_AXIS_PAR_DIST 1000 1500 4 /end AXIS_DESCR
/begin AXIS_DESCR FIX_AXIS Accelerator Percent 3 0 100 FIX_AXIS_PAR_DIST 0 50 3 /end AXIS_DESCR
/end CHARACTERISTIC
/begin FUNCTION Kuehlkurve "" /begin DEF_CHARACTERISTIC FanDuty /end DEF_CHARACTERISTIC /end FUNCTION
/begin FUNCTION Fahrpedal "" /begin DEF_CHARACTERISTIC TorqueMap /end DEF_CHARACTERISTIC /end FUNCTION
/end MODULE`,
)
const transmissionSource = a2l('TCM_01', gears)
const exampleSources = new Set([
  a2l('ECM_01', sample),
  a2l('TCM_01', box),
  engineSource,
  transmissionSource,
])
const cells = (id: string, values: number[]) =>
  Object.fromEntries(values.map((x, i) => [id + '[' + i + ']', x]))
const gridValues = {
  ...cells('FanDuty', [0, 10, 24, 46, 74, 100]),
  ...cells('TorqueMap', [0, 0, 0, 0, 80, 155, 168, 127, 148, 290, 335, 265]),
}
export function isExampleSource(source: string) {
  return exampleSources.has(source)
}
export async function demo(extended = true) {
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
    { kind: 'create', xcu: 'ECM_01', v, source: extended ? engineSource : a2l('ECM_01', sample) },
    'Motorsteuerung · Software 3.4',
  )
  await step(
    {
      kind: 'write',
      v,
      patch: {
        ...Object.fromEntries(sample.map((a) => [a[0], a[5]])),
        IdleSpeed: 760,
        ...(extended
          ? { ...gridValues, TorqueLimit: 320, BoostTarget: 1750, FuelPressure: 170, FanStart: 102 }
          : {}),
      },
    },
    'Referenzwerte importiert',
  )
  await step(
    {
      kind: 'write',
      v,
      patch: {
        IdleSpeed: 780,
        ...(extended
          ? {
              TorqueLimit: 330,
              BoostTarget: 1800,
              FuelPressure: 175,
              FanStart: 100,
              'FanDuty[3]': 49,
              'TorqueMap[6]': 172,
            }
          : {}),
      },
    },
    'Warmlauf abgestimmt',
  )
  if (extended)
    await step(
      {
        kind: 'write',
        v,
        patch: {
          TorqueLimit: 340,
          BoostTarget: 1850,
          FuelPressure: 180,
          FanStart: 98,
          'FanDuty[3]': 52,
          'TorqueMap[6]': 176,
        },
      },
      'Ladedruck, Drehmoment und Kühlkurve abgestimmt',
    )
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
    {
      kind: 'create',
      xcu: 'TCM_01',
      v: 'Getriebe',
      source: extended ? transmissionSource : a2l('TCM_01', box),
    },
    'Getriebesteuerung',
  )
  await step(
    {
      kind: 'write',
      v: 'Getriebe',
      patch: Object.fromEntries((extended ? gears : box).map((a) => [a[0], a[5]])),
    },
    'Schaltpunkte importiert',
  )
  await step({ kind: 'release', v: 'Getriebe' }, 'Schaltpunkte geprüft')
  await step(
    { kind: 'grant', keys: ['BoostTarget'], groups: ['Motor'] },
    'Motor und Ladedruck zugewiesen',
    'admin',
  )
  if (extended)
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
  if (extended) {
    // All four examples follow the same permission checks and transitions as a manual assignment.
    const add = async (
      id: string,
      variant: string,
      group: string,
      owner: 'pilot' | 'engineer',
      title: string,
      note: string,
    ) => step({ kind: 'createTask', v: variant, id, group, owner, title }, note)
    const advance = async (id: string, action: 'start' | 'submit' | 'accept', note: string) => {
      const task = p.tasks[id]!
      await step(
        { kind: 'taskAction', id, v: task.v, task: task.hash, action },
        note,
        action === 'accept' ? 'authority' : task.owner,
      )
    }
    await add(
      'GT-104',
      'Getriebe',
      'Getriebe',
      'pilot',
      'Schaltpunkte abgleichen',
      'Hoch- und Rückschaltpunkt im Referenzstand abgleichen.',
    )
    await advance('GT-104', 'start', 'Schaltpunkte ausgewählt.')
    await advance('GT-104', 'submit', 'Schaltpunkte bei 3200 und 1250 rpm geprüft.')
    await advance('GT-104', 'accept', 'Abgleich der Schaltpunkte nachvollzogen.')
    await add(
      'GT-103',
      v,
      'Abgas',
      'pilot',
      'Abgasgrenze dokumentieren',
      'Zuordnung von EgrLimit und RXSWIN dokumentieren.',
    )
    await advance('GT-103', 'start', 'Prüfattribute geöffnet.')
    await advance('GT-103', 'submit', 'RXSWIN und R83 sind hinterlegt. Bitte die Zuordnung prüfen.')
    await add(
      'GT-102',
      v,
      'Kuehlkurve',
      'pilot',
      'Lüfterkennlinie prüfen',
      'Lüfteransteuerung zwischen 90 und 110 °C vergleichen.',
    )
    await advance('GT-102', 'start', 'Sechs Stützstellen der Kühlkurve ausgewählt.')
    await add(
      'GT-101',
      v,
      'Motor',
      'engineer',
      'Startdrehzahl abgleichen',
      'StartSpeed zwischen Basis und Winter vergleichen.',
    )
  }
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
  reject: 'Review abgelehnt',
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

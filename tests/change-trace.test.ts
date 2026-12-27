import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import { sha, canonical } from '../src/digest'
import { parseA2L, physical } from '../src/formats'
import { readCDF } from '../src/cdf'
import {
  inspectChangeTrace,
  readChangeTrace,
  changeSchema,
  changes,
  vehiclesForReport,
  maxBytes,
  type ChangeTrace,
} from '../contracts/e7/change-trace'
import reference from '../examples/e7/cold/trace.json'
import plan from '../contracts/e7/change-plan.json'
import schema from '../contracts/e7/change-trace.schema.json'

const fixture = 'examples/e7/cold/'
const file = (name: string) => readFileSync(fixture + name, 'utf8')
const sample = (): ChangeTrace => changeSchema.parse(reference)
const bytes = Buffer.from(file('trace.json'))
async function rejects(edit: (doc: ChangeTrace) => void, code: string, field?: string) {
  const doc = sample()
  edit(doc)
  const result = await inspectChangeTrace(doc)
  expect(result).toMatchObject({ ok: false, issue: { code, ...(field ? { field } : {}) } })
  expect(result).not.toHaveProperty('history')
  expect(result).not.toHaveProperty('paths')
}
describe('P4.29 · one order, two vehicle configurations', () => {
  it('traces both physical changes forward to the exact PLM vehicles', async () => {
    const out = await readChangeTrace(bytes)
    expect(out).toMatchObject({
      ok: true,
      checkpoint: 'release',
      traceSha256: await sha(bytes),
      forward: {
        orderId: 'CR-291',
        from: 'Serie_01',
        to: 'Winter_02',
        targets: ['B', 'C'],
        excluded: ['A'],
      },
      delta: [
        { key: 'IdleSpeed', from: 800, to: 900, fromRaw: 1600, toRaw: 1800, unit: 'rpm' },
        {
          key: 'StartSpeed[0]',
          from: 950,
          to: 1050,
          axes: [
            { input: 'Coolant', value: -20, unit: '°C' },
            { input: 'Battery', value: 10, unit: 'V' },
          ],
        },
      ],
      recheck: [],
    })
    expect(schema).toEqual(z.toJSONSchema(changeSchema))
  })
  it('stops at a perfectly valid but unauthorised EgrLimit even if the claimed delta omits it', async () => {
    const p = parseA2L(file('engine.a2l')).params.EgrLimit!
    expect(physical(p, 36)).toBeGreaterThanOrEqual(p.min)
    expect(physical(p, 36)).toBeLessThanOrEqual(p.max)
    await rejects(
      (d) => {
        d.states[1]!.values.EgrLimit = 36
      },
      'SCOPE',
      'EgrLimit',
    )
  })
  it('applies the order in rpm, including both endpoints, before checking archived digests', async () => {
    for (const raw of [1500, 2200]) {
      const doc = sample()
      doc.states[1]!.values.IdleSpeed = raw
      expect(changes(doc)).toMatchObject({ delta: [{ to: raw / 2 }, {}] })
      expect(await inspectChangeTrace(doc)).toMatchObject({ issue: { code: 'REVISION' } })
    }
    for (const raw of [1499, 2201])
      await rejects(
        (d) => {
          d.states[1]!.values['StartSpeed[0]'] = raw
        },
        'RANGE',
        'StartSpeed[0]',
      )
  })
  it('matches exact cells even with a valid family name and no new raw outlier', async () => {
    await rejects(
      (d) => {
        d.states[1]!.values['StartSpeed[1]'] = 1800
      },
      'SCOPE',
      'StartSpeed[1]',
    )
    await rejects((d) => {
      d.states[1]!.values.IdleSpeedCopy = 1800
    }, 'CELLS')
    await rejects((d) => {
      delete d.states[1]!.values.EgrLimit
    }, 'CELLS')
    await rejects((d) => {
      d.order.parameters.push('EgrLimit')
      d.states[1]!.values.EgrLimit = 36
    }, 'ORDER')
  })
  it('derives impact in reverse from the exact bench receipt and ECM revision, never the companion or RXSWIN', async () => {
    const out = await readChangeTrace(bytes, 'revoked')
    expect(out).toMatchObject({
      ok: false,
      issue: { code: 'REVOKED', field: 'BENCH-02' },
      recheck: ['B', 'C'],
    })
    if (!('paths' in out)) throw Error('missing reverse trace')
    expect(out.paths).toMatchObject([
      {
        id: 'A',
        stand: 'Serie_01',
        companion: 'TCM_01',
        orderId: null,
        reportId: 'BENCH-01',
        status: 'unaffected',
      },
      {
        id: 'B',
        stand: 'Winter_02',
        companion: 'TCM_01',
        orderId: 'CR-291',
        reportId: 'BENCH-02',
        status: 'recheck',
      },
      {
        id: 'C',
        stand: 'Winter_02',
        companion: 'THM_01',
        orderId: 'CR-291',
        reportId: 'BENCH-02',
        status: 'recheck',
      },
    ])
    for (const [index, vehicles] of [
      ['0', ['A']],
      ['1', ['B', 'C']],
    ] as const) {
      const receipt = reference.reports[Number(index)]!
      const query = {
        reportId: receipt.report.id,
        reportSha256: receipt.sha256,
        revision: receipt.report.revision,
      }
      expect(vehiclesForReport(out.paths, query)).toEqual(vehicles)
      for (const key of Object.keys(query))
        expect(vehiclesForReport(out.paths, { ...query, [key]: 'wrong' })).toEqual([])
    }
  })
  it('preserves the original decision, evidence bytes and vehicle A across withdrawal and a fresh replay', async () => {
    const initial = await readChangeTrace(bytes)
    const now = await readChangeTrace(bytes, 'revoked')
    if (!('paths' in initial && 'paths' in now)) throw Error('missing history')
    expect(initial.history).toEqual(reference.decision)
    expect(now.history).toEqual(initial.history)
    expect(now.paths[0]).toEqual(initial.paths[0])
    expect(now.traceSha256).toBe(initial.traceSha256)
    expect(now.asOf).toBe(plan.withdrawal.at)
    expect(await readChangeTrace(Buffer.from(file('trace.json')))).toEqual(initial)
    expect(await sha(canonical(initial.history))).toBe(plan.decisionSha256)
  })
  it('checks original software, A2L and two distinct CDFX files against the same target', async () => {
    const d = sample()
    const definition = file('engine.a2l')
    expect(await sha(definition)).toBe(d.build.a2lSha256)
    expect(await sha(file('controller.txt'))).toBe(d.build.softwareSha256)
    expect(d.exchange.handoffSha256).not.toEqual(d.exchange.returnSha256)
    for (const [name, digest] of [
      ['winter.cdfx', d.exchange.handoffSha256],
      ['return.cdfx', d.exchange.returnSha256],
    ] as const) {
      const imported = await readCDF(file(name), parseA2L(definition), 'ECM_01', {})
      expect(imported.fileSha256).toBe(digest)
      expect(imported.patch).toEqual(d.states[1]!.values)
    }
  })
  const counterexamples: [string, string, (d: ChangeTrace) => void][] = [
    ['another project', 'CONTEXT', (d) => (d.exchange.projectId = 'Other')],
    ['another tenant', 'CONTEXT', (d) => (d.tenantId = 'Other')],
    ['software switched with unchanged RXSWIN', 'BUILD', (d) => (d.build.software = 'ECM-SW-8')],
    ['a foreign A2L', 'BUILD', (d) => (d.build.a2lSha256 = '1'.repeat(64))],
    ['a different order version', 'ORDER', (d) => d.order.version++],
    ['changed series values', 'REVISION', (d) => (d.states[0]!.values.IdleSpeed = 1550)],
    ['duplicate stand', 'STATES', (d) => (d.states[1]!.id = 'Serie_01')],
    ['wrong import despite the same revision', 'IMPORT', (d) => d.exchange.importVersion++],
    ['another tool configuration', 'IMPORT', (d) => (d.exchange.configuration = 'other')],
    [
      'return replaced by handoff',
      'CDFX',
      (d) => (d.exchange.returnSha256 = d.exchange.handoffSha256),
    ],
    [
      'equal value, axes transposed',
      'AXES',
      (d) => d.exchange.cells.find((c) => c.key === 'StartSpeed[0]')!.axes.reverse(),
    ],
    [
      'equal text, different raw',
      'RAW',
      (d) => d.exchange.cells.find((c) => c.key === 'Mode')!.raw++,
    ],
    ['missing maturity', 'METADATA', (d) => (d.exchange.cells[0]!.maturity = null)],
    ['wrong unit', 'MEANING', (d) => (d.exchange.cells[0]!.unit = 'Hz')],
    ['absent cell', 'CELLS', (d) => d.exchange.cells.pop()],
    ['duplicate observation', 'CELLS', (d) => (d.exchange.cells[1] = d.exchange.cells[0]!)],
    ['changed reporting date', 'BENCH', (d) => (d.reports[1]!.report.until = '2026-01-01')],
    ['failed run', 'BENCH', (d) => (d.reports[1]!.report.result = 'fail')],
    [
      'report for previous revision',
      'BENCH',
      (d) => (d.reports[1]!.report.revision = d.states[0]!.revision),
    ],
    ['missing test', 'BENCH', (d) => d.reports.pop()],
    ['wrong companion', 'PLM', (d) => (d.plm.vehicles[2]!.companion = 'TCM_01')],
    ['missing vehicle', 'PLM', (d) => d.plm.vehicles.pop()],
    ['duplicate vehicle', 'PLM', (d) => (d.plm.vehicles[2]!.id = 'A')],
    ['wrong revision in PLM', 'PLM', (d) => (d.plm.vehicles[0]!.revision = d.states[1]!.revision)],
    ['substituted reviewer', 'DECISION', (d) => (d.decision.reviewer = d.order.owner)],
    ['rewritten decision', 'DECISION', (d) => (d.decision.archiveSha256 = 'a'.repeat(64))],
  ]
  it.each(counterexamples)('blocks %s', async (_, code, edit) => rejects(edit, code))
  it('rejects a rewritten history even if the submitter rehashes the complete archive', async () => {
    const d = sample()
    d.reports[1]!.report.summary = 'Different result'
    d.reports[1]!.sha256 = await sha(canonical(d.reports[1]!.report))
    d.decision.reportSha256 = d.reports[1]!.sha256
    const { decision, ...archive } = d
    decision.archiveSha256 = await sha(canonical(archive))
    expect(await inspectChangeTrace(d)).toMatchObject({ ok: false, issue: { code: 'DECISION' } })
  })
  it('rejects injected rules, revocation time, ambiguous JSON and unsafe sizes', async () => {
    for (const input of [
      { ...reference, withdrawal: plan.withdrawal },
      { ...reference, delta: [] },
      { ...reference, asOf: reference.decision.at },
    ])
      expect(await inspectChangeTrace(input)).toMatchObject({ ok: false, issue: { code: 'INPUT' } })
    for (const b of [
      Buffer.of(0xff),
      Buffer.alloc(maxBytes + 1),
      Buffer.from('{"order":1,"order":2}'),
      Buffer.from('{"x":3.00000000000000001}'),
    ])
      expect(await readChangeTrace(b)).toMatchObject({ ok: false, issue: { code: 'INPUT' } })
  })
  it('rejects every single-field substitution in the archived case', async () => {
    const source = bytes.toString()
    let total = 0
    JSON.parse(source, (_key, value) => {
      if (typeof value !== 'object') total++
      return value
    })
    for (let index = 0; index < total; index++) {
      let n = 0
      const changed = JSON.parse(source, (_key, value) => {
        if (typeof value === 'object' || n++ !== index) return value
        if (typeof value === 'number') return value + 1
        return (value.startsWith('a') ? 'b' : 'a') + value.slice(1)
      })
      const result = await inspectChangeTrace(changed)
      expect(result.ok, 'field ' + index).toBe(false)
      expect(result).not.toHaveProperty('history')
    }
    expect(total).toBeGreaterThan(150)
  })
  it('returns 0, 2 and 1 from the file checker', () => {
    for (const [status, args] of [
      [0, [fixture + 'trace.json']],
      [2, ['--after-revocation', fixture + 'trace.json']],
      [1, [fixture + 'controller.txt']],
      [1, ['--other']],
    ] as const) {
      const run = spawnSync(process.execPath, ['scripts/check-trace.mjs', ...args], {
        encoding: 'utf8',
        timeout: 15000,
      })
      expect(run.status, run.stderr + run.stdout).toBe(status)
      expect(JSON.parse(run.stdout).ok).toBe(status === 0)
      expect(run.stdout).not.toContain(fixture)
    }
  }, 30000)
})

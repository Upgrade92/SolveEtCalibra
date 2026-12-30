import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { canonical, sha } from '../src/digest'
import { readChangeTrace } from '../contracts/e7/change-trace'
import {
  inspectEvidencePlan,
  readEvidencePlan,
  evidencePlanSchema,
  sourcesSchema,
  maxBytes,
  type Sources,
  type EvidencePlan,
} from '../contracts/e7/evidence-plan'

const bytes = (data: unknown) => Buffer.from(JSON.stringify(data))
const root = 'examples/e7/plans/'
const names = ['plan.sha256', 'plan.json', 'sources.json'] as const
function sample(name = 'boreal') {
  const paths = names.map((file) => root + name + '/' + file)
  const [pin, definition, input] = paths.map((p) => readFileSync(p)) as [Buffer, Buffer, Buffer]
  const sources: Sources = JSON.parse(input.toString())
  const plan: EvidencePlan = JSON.parse(definition.toString())
  return { pin, definition, input, plan, sources, paths }
}
const examples = [
  ['boreal', 'Boreal', 'WO-17', ['V-17A', 'V-17B'], 11, 'Torque[4]', 280, 300],
  ['solstice', 'Solstice', 'FLOW-8', ['P-08'], 2, 'PumpFlow', 144, 225],
] as const
describe('E7.2a · independent plans and sources', () => {
  it.each(examples)(
    'walks %s in both directions',
    async (name, projectId, orderId, vehicles, cells, key, from, to) => {
      const { pin, definition, input, sources } = sample(name)
      const result = await inspectEvidencePlan(pin, definition, input)
      expect(result.report).toMatchObject({
        ok: true,
        fieldAcceptance: 'open',
        cells,
        vehicles: vehicles.length,
        checked: 6 + vehicles.length,
      })
      expect(result.trace).toMatchObject({
        projectId,
        orderId,
        vehicles,
        changes: [{ key, from, to }],
      })
      for (const id of vehicles) {
        const path = result.trace!.paths.find((p) => p.vehicle === id)!
        expect(path.forward.map((n) => n.kind)).toEqual([
          'order',
          'build',
          'a2l',
          'delta',
          'readback',
          'bench',
          'vehicle',
        ])
        expect(path.reverse).toEqual([...path.forward].reverse())
        expect(path.reverse.at(-1)?.id).toBe(orderId)
      }
      sources.records.reverse()
      expect((await inspectEvidencePlan(pin, definition, bytes(sources))).trace).toEqual(
        result.trace,
      )
    },
  )
  it.each(['boreal', 'solstice'])(
    'rejects a same-name bench report from the other project in %s',
    async (name) => {
      const { pin, definition, sources } = sample(name)
      const foreign = sample(name === 'boreal' ? 'solstice' : 'boreal').sources.records.find(
        (r) => r.kind === 'bench',
      )!
      const index = sources.records.findIndex((r) => r.kind === 'bench')
      expect(sources.records[index]!.id).toBe(foreign.id)
      sources.records[index] = foreign
      const result = await inspectEvidencePlan(pin, definition, bytes(sources))
      expect(result.report).toMatchObject({ ok: false, issue: { code: 'CONTEXT', stage: 'bench' } })
      expect(result.trace).toBeUndefined()
    },
  )
})

// Refresh all record pins and the external plan pin in negative controls.
// A green digest alone must not be enough to accept a contradictory record.
type RecordOf<K extends Sources['records'][number]['kind']> = Extract<
  Sources['records'][number],
  { kind: K }
>
function trial() {
  const { plan, sources } = sample()
  const part = <K extends Sources['records'][number]['kind']>(kind: K) =>
    sources.records.find((r): r is RecordOf<K> => r.kind === kind)!
  async function verify() {
    const updated = new Map<string, string>()
    for (const record of sources.records) {
      const ref = plan.requirements.find((r) => r.kind === record.kind && r.id === record.id)!
      if ('parentSha256' in record)
        record.parentSha256 = updated.get(record.parentSha256) ?? record.parentSha256
      if (record.kind === 'build') {
        const buildSha256 = await sha(canonical(record))
        if (buildSha256 !== ref.sha256) {
          const revision = await sha(
            canonical({
              tenantId: plan.tenantId,
              projectId: plan.projectId,
              buildSha256,
              imageSha256: part('delta').imageSha256,
            }),
          )
          part('delta').revision = revision
          part('bench').document.revision = revision
          for (const row of sources.records) if (row.kind === 'vehicle') row.revision = revision
        }
      }
      const hash = await sha(canonical(record))
      updated.set(ref.sha256, hash)
      ref.sha256 = hash
    }
    const definition = bytes(plan)
    return inspectEvidencePlan(Buffer.from(await sha(definition)), definition, bytes(sources))
  }
  return { sources, plan, part, verify }
}
describe('E7.2a · no fallback or ambiguous assignment', () => {
  it('opens a previously unknown project only after its own readback has been bound', async () => {
    const { plan, sources, part, verify } = trial()
    const project = 'Project-' + crypto.randomUUID()
    plan.projectId = sources.projectId = project
    for (const row of sources.records) row.projectId = project
    expect((await verify()).report.issue).toMatchObject({ code: 'CONTEXT', stage: 'readback' })
    const files = sources.originals,
      record = part('readback')
    files.readbackPlan = JSON.stringify({ ...JSON.parse(files.readbackPlan), project })
    const planSha256 = (record.planSha256 = await sha(files.readbackPlan))
    files.capture = JSON.stringify({ ...JSON.parse(files.capture), planSha256 })
    const captureSha256 = (record.captureSha256 = await sha(files.capture))
    files.receipt = JSON.stringify({
      ...JSON.parse(files.receipt),
      project,
      planSha256,
      captureSha256,
    })
    record.receiptSha256 = await sha(files.receipt)
    const result = await verify()
    expect(result.report.ok).toBe(true)
    expect(result.trace?.projectId).toBe(project)
  })

  it('uses the pinned bytes and publishes strict schemas for both documents', async () => {
    const { pin, definition, input } = sample()
    for (const [name, schema] of [
      ['plan', evidencePlanSchema],
      ['sources', sourcesSchema],
    ] as const)
      expect(
        JSON.parse(readFileSync('contracts/e7/evidence-' + name + '.schema.json', 'utf8')),
      ).toEqual(z.toJSONSchema(schema))
    expect(
      (await readEvidencePlan(pin, Buffer.concat([definition, Buffer.from(' ')]), input)).issue
        ?.code,
    ).toBe('PIN')
    for (const invalid of [
      Buffer.of(255),
      Buffer.alloc(maxBytes + 1),
      Buffer.from(input.toString().replace('{', '{"format":0,')),
      Buffer.from(input.toString().replace('sources/1', 'sources/2')),
      Buffer.from(
        input.toString().replace('"planVersion": 2', '"planVersion": 2.0000000000000001'),
      ),
    ])
      expect((await readEvidencePlan(pin, definition, invalid)).issue?.code).toBe('INPUT')
    const result = inspectEvidencePlan(pin, definition, input)
    input.fill(0)
    expect((await result).report.ok).toBe(true)
  })
  it('requires every link exactly once, including all listed vehicle revisions', async () => {
    const { pin, definition, sources } = sample()
    for (const record of sources.records) {
      for (const [code, records] of [
        ['MISSING', sources.records.filter((r) => r !== record)],
        ['DUPLICATE', [...sources.records, record]],
        ['EXTRA', [...sources.records, { ...record, id: 'NEW' }]],
        [
          'CONTEXT',
          sources.records.map((r) => (r === record ? { ...record, version: r.version + 1 } : r)),
        ],
      ] as const) {
        const result = await inspectEvidencePlan(pin, definition, bytes({ ...sources, records }))
        expect(result.report.issue).toMatchObject({ code, stage: record.kind })
        expect(result.trace).toBeUndefined()
        expect(result.report.routes).toBeUndefined()
      }
    }
  })
  it('checks cardinality even if requirements in the plan itself are missing or duplicated', async () => {
    const { plan, input } = sample()
    const first = plan.requirements[0]!
    for (const [code, requirements] of [
      ['DUPLICATE', [...plan.requirements, first]],
      ['MISSING', plan.requirements.slice(1)],
    ] as const) {
      const definition = bytes({ ...plan, requirements })
      expect(
        (await readEvidencePlan(Buffer.from(await sha(definition)), definition, input)).issue?.code,
      ).toBe(code)
    }
  })
  it('binds a plan version, tenant and project separately and rejects extra fields', async () => {
    const { pin, definition, sources } = sample()
    for (const field of ['tenantId', 'projectId', 'planId', 'planVersion'] as const) {
      const changed = { ...sources, [field]: field === 'planVersion' ? 99 : 'OTHER' }
      expect((await readEvidencePlan(pin, definition, bytes(changed))).issue).toMatchObject({
        code: 'CONTEXT',
        field,
      })
    }
    expect(
      (await readEvidencePlan(pin, definition, bytes({ ...sources, ok: true }))).issue?.code,
    ).toBe('INPUT')
    const bench = sources.records.find((r) => r.kind === 'bench')!
    bench.document.summary = 'foreign report under local identifiers'
    expect((await readEvidencePlan(pin, definition, bytes(sources))).issue?.code).toBe('DIGEST')
  })
  it('checks every original and never substitutes the lab sample', async () => {
    const { pin, definition, sources } = sample()
    for (const [field, text] of Object.entries(sources.originals)) {
      const changed = bytes({
        ...sources,
        originals: { ...sources.originals, [field]: text + ' ' },
      })
      expect((await readEvidencePlan(pin, definition, changed)).issue?.code).toBe(
        ['readbackPlan', 'handoff'].includes(field) ? 'READBACK' : 'ORIGINAL',
      )
      const missing = bytes({ ...sources, originals: { ...sources.originals, [field]: undefined } })
      expect((await readEvidencePlan(pin, definition, missing)).issue?.code).toBe('INPUT')
    }
  })
  it('rejects a vehicle attached to an earlier stage even with a new plan', async () => {
    const { part, verify } = trial()
    part('vehicle').parentSha256 = part('bench').parentSha256
    expect((await verify()).report.issue).toMatchObject({ code: 'LINK', stage: 'vehicle' })
  })
  it('catches a hidden second edit by re-reading both images under the same A2L', async () => {
    const { sources, part, verify } = trial()
    const edit = sources.originals.baseline.replace(
      '000A0014001E00280118003C3B',
      '000B0014001E00280118003C3A',
    )
    expect(edit).not.toBe(sources.originals.baseline)
    sources.originals.baseline = edit
    part('delta').baselineSha256 = await sha(edit)
    expect((await verify()).report.issue?.code).toBe('SCOPE')
  })
  it('checks the actual readback even with a new receipt and matching digests', async () => {
    const { sources, part, verify } = trial()
    const { originals } = sources,
      rb = part('readback')
    originals.capture = readFileSync('examples/e7/readback/swapped.capture.json', 'utf8')
    originals.receipt = readFileSync('examples/e7/readback/swapped.receipt.json', 'utf8')
    rb.receiptSha256 = await sha(originals.receipt)
    rb.captureSha256 = await sha(originals.capture)
    expect((await verify()).report.issue).toMatchObject({ code: 'READBACK', field: 'AXES' })
  })
  it.each([
    ['SCOPE', 'unit'],
    ['SCOPE', 'upper'],
    ['DELTA', 'raw'],
    ['DELTA', 'revision'],
    ['CONTEXT', 'run'],
    ['BENCH', 'result'],
    ['BENCH', 'date'],
    ['BENCH', 'until'],
    ['BENCH', 'setup'],
    ['BENCH', 'revision'],
    ['VEHICLE', 'hardware'],
    ['VEHICLE', 'stand'],
    ['VEHICLE', 'rxswin'],
    ['VEHICLE', 'revision'],
  ] as const)('rejects %s · %s despite valid checksums', async (code, field) => {
    const { part, plan, verify } = trial()
    const report = part('bench').document
    if (code === 'VEHICLE') part('vehicle')[field] = field === 'revision' ? '0'.repeat(64) : 'OTHER'
    else if (code === 'BENCH') {
      if (field === 'revision') report.revision = '0'.repeat(64)
      if (field === 'result') report.result = 'fail'
      if (field === 'setup') report.setup = 'OTHER'
      if (field === 'date' || field === 'until') report[field] = '2026-12-28'
    } else if (field === 'unit') part('order').allowed[0]!.unit = 'rpm'
    else if (field === 'upper') part('order').allowed[0]!.max = 299
    else if (field === 'raw') part('delta').changes[0]!.toRaw++
    else if (field === 'revision') part('delta').revision = '4'.repeat(64)
    else plan.run = 'OTHER'
    const result = await verify()
    expect(result.report.issue?.code).toBe(code)
    expect(result.trace).toBeUndefined()
  })
  it('keeps the fixed CR-291 release and revocation as an independent control', async () => {
    const file = readFileSync('examples/e7/cold/trace.json')
    const release = await readChangeTrace(file),
      revoked = await readChangeTrace(file, 'revoked')
    expect(release).toMatchObject({
      ok: true,
      forward: { orderId: 'CR-291', targets: ['B', 'C'], excluded: ['A'] },
    })
    if (!('history' in release)) throw Error('missing history')
    expect(revoked).toMatchObject({ ok: false, recheck: ['B', 'C'], history: release.history })
  })
  it('CLI distinguishes invalid files from contradictory evidence and discloses no record contents', async () => {
    const { paths, pin, definition, input } = sample()
    const run = (args: string[]) =>
      spawnSync(process.execPath, ['scripts/check-evidence-plan.mjs', ...args], {
        encoding: 'utf8',
      })
    const good = run(paths)
    expect(good.status).toBe(0)
    const report = await readEvidencePlan(pin, definition, input)
    expect(report.routes?.map((path) => path.length)).toEqual([7, 7])
    expect(JSON.parse(good.stdout)).toEqual({ version: 1, ...report })
    expect(good.stdout).not.toMatch(/Boreal|Torque|BENCH-02|V-17/)
    expect(run(paths.slice(1)).status).toBe(1)
    const mixed = run([...paths.slice(0, 2), sample('solstice').paths[2]!])
    expect(mixed.status).toBe(2)
    expect(JSON.parse(mixed.stdout)).toMatchObject({ ok: false, issue: { code: 'CONTEXT' } })
  }, 15000)
})

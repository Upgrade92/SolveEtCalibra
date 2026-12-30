import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { z } from 'zod'
import { sha, canonical } from '../src/digest'
import {
  createEvidencePackage,
  readEvidencePackage,
  type EvidencePackage,
  type Agreement,
  type Decisions,
  type Revocation,
  maxBytes,
  agreementSchema,
  decisionsSchema,
  revocationSchema,
  packageSchema,
} from '../contracts/e7/evidence-package'

const folder = 'examples/e7/packages/boreal/'
const current = 'examples/e7/plans/boreal/'
const read = (path: string) => readFileSync(path)
const bytes = (value: unknown) => Buffer.from(JSON.stringify(value))
const data = () => ({
  agreement: read(folder + 'agreement.json'),
  originals: [
    folder + 'previous.plan.json',
    folder + 'previous.sources.json',
    current + 'plan.json',
    current + 'sources.json',
    folder + 'decisions.json',
  ].map(read),
  pin: read(folder + 'revocation.sha256'),
  notice: read(folder + 'revocation.json'),
})
describe('E7.2b · portable evidence without the source project', () => {
  it('replays a limited delivery from a separate agreement and a single file', async () => {
    const { agreement, originals } = data()
    const packet = await createEvidencePackage(agreement, originals)
    expect(await createEvidencePackage(agreement, originals)).toEqual(packet)
    const result = await readEvidencePackage(agreement, packet)
    expect(result).toMatchObject({
      ok: true,
      profile: 'E7.2b/1',
      fieldAcceptance: 'open',
      checkpoint: 'history',
      files: 5,
      cells: 22,
    })
    expect(result.history?.map((h) => h.vehicle)).toEqual(['V-16', 'V-17A', 'V-17B'])
    expect(result.impact).toBeUndefined()
  })
  it('stops an added audit file before returning evidence', async () => {
    const { agreement, originals } = data()
    const packet: EvidencePackage = JSON.parse(
      Buffer.from(await createEvidencePackage(agreement, originals)).toString(),
    )
    packet.files.push({ name: 'audit.json', text: 'PRIVATE-LOG' })
    const result = await readEvidencePackage(agreement, bytes(packet))
    expect(result).toMatchObject({ ok: false, issue: { code: 'INVENTORY' } })
    expect(result.history).toBeUndefined()
    expect(JSON.stringify(result)).not.toContain('PRIVATE-LOG')
  })
  it('identifies only dependent orders, checks, releases and vehicles without rewriting history', async () => {
    const { agreement, originals, pin, notice } = data()
    const packet = await createEvidencePackage(agreement, originals)
    const then = await readEvidencePackage(agreement, packet)
    const now = await readEvidencePackage(agreement, packet, pin, notice)
    expect(now).toMatchObject({
      ok: false,
      issue: { code: 'REVOKED' },
      checkpoint: 'revocation',
      history: then.history,
      impact: {
        affected: {
          vehicles: ['V-17A', 'V-17B'],
          orders: ['WO-17'],
          checks: ['QA-17'],
          releases: ['REL-17A', 'REL-17B'],
        },
        excluded: {
          vehicles: ['V-16'],
          orders: ['WO-16'],
          checks: ['QA-16'],
          releases: ['REL-16'],
        },
      },
    })
    expect(await readEvidencePackage(agreement, packet)).toEqual(then)
  })
})

const parse = <T>(b: Uint8Array): T => JSON.parse(Buffer.from(b).toString())
const digest = (v: unknown) => sha(canonical(v))
async function setup() {
  const inputs = data()
  const packet = await createEvidencePackage(inputs.agreement, inputs.originals)
  return {
    ...inputs,
    packet,
    doc: parse<EvidencePackage>(packet),
    spec: parse<Agreement>(inputs.agreement),
    decisions: parse<Decisions>(inputs.originals.at(-1)!),
    event: parse<Revocation>(inputs.notice),
  }
}
async function reindex(doc: EvidencePackage) {
  for (const [i, file] of doc.files.entries()) {
    const row = doc.manifest[i]!
    row.sha256 = await sha(file.text)
    row.size = Buffer.byteLength(file.text)
  }
  doc.manifestSha256 = await digest({
    format: doc.format,
    scope: doc.scope,
    manifest: doc.manifest,
  })
}
const blocked = (result: Awaited<ReturnType<typeof readEvidencePackage>>, code: string) => {
  expect(result).toMatchObject({ ok: false, fieldAcceptance: 'open', issue: { code } })
  for (const field of ['impact', 'history', 'historySha256', 'scope'])
    expect(result).not.toHaveProperty(field)
}
describe('E7.2b · positive inventory and sealed decisions', () => {
  it('ships only agreed files, exact UTF-8 bytes and versioned JSON schemas', async () => {
    const { doc, originals, spec, decisions, event } = await setup()
    for (const [name, schema, input] of [
      ['agreement', agreementSchema, spec],
      ['decisions', decisionsSchema, decisions],
      ['revocation', revocationSchema, event],
      ['package', packageSchema, doc],
    ] as const) {
      expect(schema.parse(input)).toEqual(input)
      expect(JSON.parse(read('contracts/e7/evidence-' + name + '.schema.json').toString())).toEqual(
        z.toJSONSchema(schema),
      )
    }
    expect(doc.scope).toEqual(spec.scope)
    expect(doc.files.map((f) => f.name)).toEqual([
      '01.plan.json',
      '01.sources.json',
      '02.plan.json',
      '02.sources.json',
      'decisions.json',
    ])
    for (const [i, file] of doc.files.entries()) {
      expect(Buffer.from(file.text).equals(originals[i]!)).toBe(true)
      expect(doc.manifest[i]).toMatchObject({
        name: file.name,
        size: originals[i]!.length,
        sha256: await sha(originals[i]!),
      })
    }
    expect(doc.manifest[1]!.size).toBeGreaterThan(doc.files[1]!.text.length)
  })
  it('rejects every missing, duplicated, reordered or renamed entry, even with a re-sealed directory', async () => {
    const { doc, agreement } = await setup()
    for (const section of ['files', 'manifest'] as const) {
      for (const i of doc.files.keys()) {
        const less = structuredClone(doc)
        less[section].splice(i, 1)
        blocked(await readEvidencePackage(agreement, bytes(less)), 'INVENTORY')
      }
      const reordered = structuredClone(doc)
      reordered[section].reverse()
      blocked(await readEvidencePackage(agreement, bytes(reordered)), 'INVENTORY')
    }
    for (const name of [
      '../project.json',
      'audit.json',
      '01.plan.json',
      '/tmp/secrets',
      '02.PLAN.JSON',
    ]) {
      const changed = structuredClone(doc)
      changed.files[2]!.name = changed.manifest[2]!.name = name
      await reindex(changed)
      blocked(await readEvidencePackage(agreement, bytes(changed)), 'INVENTORY')
    }
  })
  it('cannot smuggle a project or extra fields by recalculating the internal digest', async () => {
    const { doc, agreement, spec, originals } = await setup()
    const files = doc.files
    for (const [index, file] of files.entries()) {
      const altered = structuredClone(doc)
      altered.files[index]!.text = file.text + ' '
      await reindex(altered)
      blocked(await readEvidencePackage(agreement, bytes(altered)), 'DIGEST')
    }
    const extra = bytes({ ...JSON.parse(files[1]!.text), project: 'secret' })
    spec.plans[0]!.sourcesSha256 = await sha(extra)
    originals[1] = extra
    await expect(createEvidencePackage(bytes(spec), originals)).rejects.toThrow('CHAIN')
    files[1]!.text = extra.toString()
    await reindex(doc)
    blocked(await readEvidencePackage(bytes(spec), bytes(doc)), 'CHAIN')
    blocked(await readEvidencePackage(agreement, bytes({ ...doc, audit: [] })), 'INPUT')
  })
  it('rejects altered scope, size, version and directory digests', async () => {
    const { doc, agreement, spec } = await setup()
    for (const field of ['tenantId', 'projectId', 'recipient', 'packageId'] as const) {
      const changed = structuredClone(doc)
      changed.scope[field] = 'ANOTHER'
      await reindex(changed)
      blocked(await readEvidencePackage(agreement, bytes(changed)), 'SCOPE')
    }
    for (const field of ['size', 'version'] as const) {
      const changed = structuredClone(doc)
      changed.manifest[0]![field]++
      blocked(await readEvidencePackage(agreement, bytes(changed)), 'MANIFEST')
    }
    blocked(
      await readEvidencePackage(agreement, bytes({ ...doc, manifestSha256: '0'.repeat(64) })),
      'MANIFEST',
    )
    spec.plans[0] = spec.plans[1]!
    blocked(await readEvidencePackage(bytes(spec), bytes(doc)), 'AGREEMENT')
  })
  it('requires exact input count and immutable snapshots on export and import', async () => {
    const { originals, agreement, packet, pin, notice } = await setup()
    for (const set of [originals.slice(1), [...originals, Buffer.from('private')]])
      await expect(createEvidencePackage(agreement, set)).rejects.toThrow('INVENTORY')
    await expect(createEvidencePackage(agreement, [...originals].reverse())).rejects.toThrow(
      'DIGEST',
    )
    const sent = createEvidencePackage(agreement, originals)
    const received = readEvidencePackage(agreement, packet, pin, notice)
    const expected = Buffer.from(packet)
    for (const b of [agreement, packet, pin, notice, ...originals]) b.fill(0)
    expect(Buffer.from(await sent)).toEqual(expected)
    expect((await received).impact?.affected.vehicles).toEqual(['V-17A', 'V-17B'])
  })
  it('stops malformed or ambiguous input, truncated notices and unsupported formats', async () => {
    const { agreement, packet, doc, pin } = await setup()
    for (const invalid of [
      Buffer.of(255),
      Buffer.alloc(0),
      Buffer.alloc(maxBytes + 1),
      bytes({ ...doc, format: 'solve-et-calibra/evidence-package/2' }),
      Buffer.from(Buffer.from(packet).toString().replace('{', '{"format":0,')),
    ])
      blocked(await readEvidencePackage(agreement, invalid), 'INPUT')
    blocked(await readEvidencePackage(agreement, packet, pin), 'INPUT')
    blocked(await readEvidencePackage(packet), 'INPUT')
    doc.files[1]!.text = '\ud800'
    blocked(await readEvidencePackage(agreement, bytes(doc)), 'INPUT')
  })
  it.each([
    ['missing check', 'CHECK'],
    ['extra check', 'CHECK'],
    ['wrong order', 'CHECK'],
    ['foreign bench', 'CHECK'],
    ['foreign revision', 'CHECK'],
    ['before readback', 'CHECK'],
    ['extra release', 'RELEASE'],
    ['missing release', 'RELEASE'],
    ['duplicate release', 'RELEASE'],
    ['reviewer releases', 'RELEASE'],
    ['wrong check', 'RELEASE'],
    ['too early', 'RELEASE'],
    ['after closure', 'RELEASE'],
    ['other recipient', 'SCOPE'],
  ] as const)('rejects %s with all file pins and directory hashes updated', async (which, code) => {
    const { doc, spec, decisions, originals } = await setup()
    const { checks, releases } = decisions,
      last = checks[1]!,
      approval = releases[1]!
    switch (which) {
      case 'missing check':
        checks.pop()
        break
      case 'extra check':
        checks.push({ ...last, id: 'QA-XX' })
        break
      case 'wrong order':
        last.orderSha256 = checks[0]!.orderSha256
        break
      case 'foreign bench':
        last.reportSha256 = checks[0]!.reportSha256
        break
      case 'foreign revision':
        last.revision = checks[0]!.revision
        break
      case 'before readback':
        last.checkedAt = '2026-12-29T08:00:00Z'
        break
      case 'extra release':
        releases.push({ ...approval, id: 'UNRELATED', vehicleSha256: '9'.repeat(64) })
        break
      case 'missing release':
        releases.pop()
        break
      case 'duplicate release':
        approval.id = releases[0]!.id
        break
      case 'reviewer releases':
        approval.authority = last.reviewer.toLowerCase()
        break
      case 'wrong check':
        approval.checkSha256 = await digest(checks[0])
        break
      case 'too early':
        approval.releasedAt = last.checkedAt
        break
      case 'after closure':
        approval.releasedAt = '2026-12-30T12:00:01Z'
        break
      case 'other recipient':
        decisions.scope.recipient = 'UNRELATED'
        break
    }
    doc.files.at(-1)!.text = JSON.stringify(decisions)
    await reindex(doc)
    spec.decisionsSha256 = doc.manifest.at(-1)!.sha256
    originals[4] = bytes(decisions)
    await expect(createEvidencePackage(bytes(spec), originals)).rejects.toThrow(code)
    blocked(await readEvidencePackage(bytes(spec), bytes(doc)), code)
  })
})
describe('E7.2b · notices are subsequent evidence', () => {
  it('derives the opposite impact from the old report, regardless of record order', async () => {
    const { agreement, packet, event } = await setup()
    const old = (await readEvidencePackage(agreement, packet)).history![0]!
    const swap = bytes({
      ...event,
      id: 'RV-16',
      reportId: old.report,
      reportVersion: old.reportVersion,
      reportSha256: old.reportSha256,
      revision: old.revision,
    })
    const result = await readEvidencePackage(
      agreement,
      packet,
      Buffer.from((await sha(swap)) + '\r\n'),
      swap,
    )
    expect(result.impact).toMatchObject({
      affected: { vehicles: ['V-16'], checks: ['QA-16'], orders: ['WO-16'], releases: ['REL-16'] },
      excluded: { vehicles: ['V-17A', 'V-17B'] },
    })
  })
  it('binds notice bytes, chronology, project, report version and revision before publishing affected sets', async () => {
    const { agreement, packet, event, pin, notice, spec } = await setup()
    blocked(
      await readEvidencePackage(agreement, packet, pin, Buffer.concat([notice, Buffer.from(' ')])),
      'NOTICE',
    )
    for (const patch of [
      { tenantId: 'South' },
      { projectId: 'Solstice' },
      { revokedAt: spec.scope.closedAt },
      { reportId: 'BENCH-01' },
      { reportVersion: 2 },
      { reportSha256: '0'.repeat(64) },
      { revision: 'f'.repeat(64) },
    ]) {
      const changed = bytes({ ...event, ...patch })
      blocked(
        await readEvidencePackage(agreement, packet, Buffer.from(await sha(changed)), changed),
        'NOTICE',
      )
    }
    const forged = bytes({ ...event, affected: ['V-16'] })
    blocked(
      await readEvidencePackage(agreement, packet, Buffer.from(await sha(forged)), forged),
      'INPUT',
    )
  })
  it('accepts a separate single-plan scope, with no affected set supplied by the sender', async () => {
    const { spec, decisions, originals, notice, pin } = await setup()
    spec.plans.shift()
    decisions.checks.shift()
    decisions.releases.shift()
    spec.decisionsSha256 = await sha(bytes(decisions))
    const agreement = bytes(spec)
    const packet = await createEvidencePackage(agreement, [
      originals[2]!,
      originals[3]!,
      bytes(decisions),
    ])
    const result = await readEvidencePackage(agreement, packet, pin, notice)
    expect(result.impact?.excluded).toEqual({ vehicles: [], checks: [], orders: [], releases: [] })
    expect(result.files).toBe(3)
  })
  it('validates another project with the same BENCH-02 label and refuses the Boreal notice', async () => {
    const { spec, decisions, pin, notice, event } = await setup()
    const folder = 'examples/e7/plans/solstice/'
    const plan = read(folder + 'plan.json'),
      source = read(folder + 'sources.json')
    const { projectId, tenantId, planId, planVersion, requirements } = JSON.parse(plan.toString())
    const hashOf = (kind: string) =>
      requirements.find((r: { kind: string }) => r.kind === kind).sha256
    const planSha256 = await sha(plan),
      revision = JSON.parse(source.toString()).records.find(
        (r: { kind: string }) => r.kind === 'delta',
      ).revision
    spec.scope = { ...spec.scope, tenantId, projectId, packageId: 'Pump-8' }
    spec.plans = [{ planId, planVersion, planSha256, sourcesSha256: await sha(source) }]
    decisions.scope = spec.scope
    const review = {
      ...decisions.checks[1]!,
      id: 'QA-8',
      planSha256,
      orderSha256: hashOf('order'),
      reportSha256: hashOf('bench'),
      revision,
    }
    decisions.checks = [review]
    decisions.releases = [
      {
        ...decisions.releases[1]!,
        id: 'REL-8',
        vehicleSha256: hashOf('vehicle'),
        checkSha256: await digest(review),
      },
    ]
    spec.decisionsSha256 = await sha(bytes(decisions))
    const a = bytes(spec),
      packet = await createEvidencePackage(a, [plan, source, bytes(decisions)])
    blocked(await readEvidencePackage(a, packet, pin, notice), 'NOTICE')
    const changed = bytes({
      ...event,
      tenantId,
      projectId,
      reportSha256: hashOf('bench'),
      revision,
    })
    expect(
      await readEvidencePackage(a, packet, Buffer.from(await sha(changed)), changed),
    ).toMatchObject({
      cells: 2,
      files: 3,
      impact: {
        affected: { vehicles: ['P-08'], orders: ['FLOW-8'], checks: ['QA-8'], releases: ['REL-8'] },
      },
    })
  })
  it('matches decisions by content even when the archive lists releases and checks in reverse', async () => {
    const { spec, decisions, originals, agreement, packet, pin, notice } = await setup()
    const before = await readEvidencePackage(agreement, packet, pin, notice)
    decisions.checks.reverse()
    decisions.releases.reverse()
    originals[4] = bytes(decisions)
    spec.decisionsSha256 = await sha(originals[4]!)
    const newPacket = await createEvidencePackage(bytes(spec), originals)
    const result = await readEvidencePackage(bytes(spec), newPacket, pin, notice)
    expect(result.historySha256).toBe(before.historySha256)
    expect(result.impact).toEqual(before.impact)
    expect(result.hashes.package).not.toBe(before.hashes.package)
  })

  it('exports through the CLI and checks in an empty directory with only portable inputs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-package-'))
    try {
      const run = (mode: string, ...paths: string[]) =>
        spawnSync(
          process.execPath,
          [resolve('scripts/' + mode + '-evidence-package.mjs'), ...paths],
          { cwd: dir, encoding: 'utf8' },
        )
      const paths = ['agreement.json', 'previous.plan.json', 'previous.sources.json']
        .map((n) => resolve(folder + n))
        .concat(
          resolve(current + 'plan.json'),
          resolve(current + 'sources.json'),
          resolve(folder + 'decisions.json'),
        )
      const sent = run('export', ...paths)
      expect(sent.status, sent.stderr).toBe(0)
      const { agreement, packet, pin, notice } = await setup()
      expect(sent.stdout).toBe(Buffer.from(packet).toString())
      const bad = run('export', ...paths, resolve(folder + 'revocation.json'))
      expect(bad.status).not.toBe(0)
      expect(bad.stdout).toBe('')
      for (const [name, input] of Object.entries({ agreement, packet, pin, notice }))
        writeFileSync(join(dir, name), input)
      const past = run('check', 'agreement', 'packet')
      expect(past.status, past.stderr).toBe(0)
      const now = run('check', 'agreement', 'packet', 'pin', 'notice')
      expect(now.status, now.stderr).toBe(2)
      expect(JSON.parse(now.stdout)).toMatchObject({
        history: JSON.parse(past.stdout).history,
        issue: { code: 'REVOKED' },
      })
      expect(now.stdout).not.toMatch(/SYNTHETIC BUILD|Torque\[|originals|PRIVATE|sources.json/)
      expect(run('check', 'agreement', 'packet', 'pin').status).toBe(1)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 20000)
})

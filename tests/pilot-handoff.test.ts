import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { canonical } from '../src/digest'
import { handoffSchema, readHandoff, maxBytes, type Handoff } from '../contracts/e8/pilot-handoff'
import plan from '../contracts/e8/handoff-plan.json'
import example from '../examples/e8/pilot-handoff.json'
import blank from '../examples/e8/pilot-handoff-template.json'
const file = (path: string) => readFileSync(path)
const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
const bytes = (value: unknown) => Buffer.from(JSON.stringify(value))
const run = (...paths: string[]) =>
  spawnSync(process.execPath, ['scripts/check-handoff.mjs', ...paths], { encoding: 'utf8' })
const sample = () => handoffSchema.parse(example)
const boundary = {
  purpose: 'rehearsal-only',
  operatingApproval: null,
  license: null,
  independentSignature: null,
}

describe('P4.32 · hand over a synthetic read-only pilot', () => {
  it('starts with six open items, no linked evidence and an unresolved observation', async () => {
    const r = await readHandoff(file('examples/e8/pilot-handoff-template.json'))
    expect(r).toMatchObject({ ...boundary, ok: false, complete: 0, required: 6, recovery: null })
    expect(blank.items.every((x) => x.status === 'open' && x.evidence === null)).toBe(true)
    expect(blank.deviations[0]!.state).toBe('open')
  })
  it('checks CR-291 and the seven E7 pairs before reporting a complete exercise', async () => {
    const input = file('examples/e8/pilot-handoff.json')
    const r = await readHandoff(input)
    expect(r).toMatchObject({
      ...boundary,
      ok: true,
      complete: 6,
      required: 6,
      findings: [],
      inputSha256: digest(input),
      planSha256: digest(canonical(plan)),
      kitPairs: 7,
      recovery: { rtoSeconds: 1080, rpoSeconds: 120, drillId: 'DR-01' },
    })
    expect('rows' in r && r.rows.map((x) => x.id)).toEqual([
      'ORDER',
      'KIT',
      'DATA',
      'TERMS',
      'RESTORE',
      'EXIT',
    ])
  })
  it('exports the strict schema, without admitting signatures or extra fields', () => {
    expect(z.toJSONSchema(handoffSchema)).toEqual(
      JSON.parse(file('contracts/e8/pilot-handoff.schema.json').toString()),
    )
    expect(sample()).toEqual(example)
    expect(handoffSchema.parse(blank)).toEqual(blank)
  })
  it('binds original bytes and versioned sources independently of the submitted form', () => {
    expect(plan.context).toMatchObject({
      tenantId: 'DEMO-EU',
      projectId: 'OrionCold',
      orderId: 'CR-291',
      orderVersion: 3,
      mode: 'read-only',
    })
    expect(plan.targets).toEqual({ rtoSeconds: 1800, rpoSeconds: 300 })
    expect(plan.context.toolVersion).toBe(JSON.parse(file('package.json').toString()).version)
    for (const [id, path] of [
      ['ORDER', 'cold/trace'],
      ['KIT', 'qualification-kit'],
    ] as const)
      expect(example.items.find((i) => i.id === id)!.evidence.sha256).toBe(
        digest(file('examples/e7/' + path + '.json')),
      )
  })
  it.each([
    ['pilot-handoff', 0],
    ['pilot-handoff-template', 2],
  ] as const)('checks the %s CLI result and exit code', async (name, status) => {
    const path = 'examples/e8/' + name + '.json'
    const result = run(path)
    expect(result.status, result.stderr).toBe(status)
    expect(JSON.parse(result.stdout)).toEqual({ version: 1, ...(await readHandoff(file(path))) })
  })
  it('rejects invalid command arguments without disclosing paths', () => {
    const r = run()
    expect(r.status).toBe(1)
    expect(JSON.parse(r.stdout)).toEqual({ version: 1, ok: false, error: 'USAGE' })
  })
})

async function negative(edit: (d: Handoff) => void, code: string) {
  const d = sample()
  edit(d)
  const r = await readHandoff(bytes(d))
  expect(r).toMatchObject({ ...boundary, ok: false })
  if (!('rows' in r)) throw Error('Expected item findings for ' + code)
  expect(r.findings.map((f) => f.code)).toContain(code)
  return r
}
const drill = (d: Handoff, id: string) => {
  d.drillId = id
  d.items.find((i) => i.id === 'RESTORE')!.evidence = plan.proofs.find((p) => p.id === id)!
}

describe('E8 · no implicit approval or substitution', () => {
  it('ignores list order but never drops, merges or hides another row', async () => {
    const d = sample()
    d.items.reverse()
    expect(await readHandoff(bytes(d))).toMatchObject({ ok: true, complete: 6 })
    for (const [index, item] of plan.items.entries()) {
      const edits: [string, (d: Handoff) => void][] = [
        ['MISSING', (d) => d.items.splice(index, 1)],
        ['DUPLICATE', (d) => d.items.push(d.items[index]!)],
        ['OWNER', (d) => (d.items[index]!.owner = '')],
        ['SCOPE', (d) => (d.items[index]!.scope = 'production')],
        ['VERSION', (d) => d.items[index]!.version++],
        ['OPEN', (d) => (d.items[index]!.status = 'open')],
        ['EVIDENCE', (d) => (d.items[index]!.evidence = null)],
        ['LINK', (d) => (d.items[index]!.evidence = d.items[(index + 1) % 6]!.evidence)],
        ['STALE', (d) => d.items[index]!.evidence!.version--],
        ['DIGEST', (d) => (d.items[index]!.evidence!.sha256 = 'a'.repeat(64))],
      ]
      for (const [code, edit] of edits) {
        const r = await negative(edit, code)
        expect(r.rows.filter((x) => !x.ok).map((x) => x.id)).toEqual([item.id])
        expect(r.complete).toBe(5)
      }
    }
  })
  const cases: [string, (d: Handoff) => void, string][] = [
    ['other profile', (d) => (d.profile = 'orion-handoff/2'), 'PLAN'],
    ['local replacement plan', (d) => (d.planSha256 = 'f'.repeat(64)), 'PLAN'],
    ['other tenant', (d) => (d.context.tenantId = 'DEMO'), 'CONTEXT'],
    ['other project', (d) => (d.context.projectId = 'orion-gt'), 'CONTEXT'],
    ['other order', (d) => (d.context.orderId = 'CR-292'), 'CONTEXT'],
    ['newer order', (d) => d.context.orderVersion++, 'CONTEXT'],
    ['other build', (d) => (d.context.build = 'BLD-292'), 'CONTEXT'],
    ['another vehicle', (d) => (d.context.target = 'Serie_01'), 'CONTEXT'],
    ['increased permissions', (d) => (d.context.mode = 'write'), 'CONTEXT'],
    ['unassessed tool', (d) => (d.context.toolVersion = '1.0'), 'CONTEXT'],
    ['extra assertion', (d) => d.items.push({ ...d.items[0]!, id: 'LICENSED' }), 'EXTRA'],
    ['omitted deviation', (d) => (d.deviations = []), 'DEVIATION'],
    [
      'another deviation',
      (d) => d.deviations.push({ ...d.deviations[0]!, id: 'OBS-02', state: 'open' }),
      'DEVIATION',
    ],
    ['duplicate resolution', (d) => d.deviations.push(d.deviations[0]!), 'DEVIATION'],
    ['moved observation', (d) => (d.deviations[0]!.item = 'ORDER'), 'DEVIATION'],
    ['wrong observation', (d) => (d.deviations[0]!.id = 'OBS-02'), 'DEVIATION'],
    ['self-declared closure', (d) => (d.deviations[0]!.resolution = null), 'RESOLUTION'],
    [
      'unrelated resolution',
      (d) => (d.deviations[0]!.resolution = d.items[5]!.evidence),
      'RESOLUTION',
    ],
    ['obsolete resolution', (d) => d.deviations[0]!.resolution!.version--, 'RESOLUTION'],
    [
      'false closure proof',
      (d) => (d.deviations[0]!.resolution!.sha256 = 'b'.repeat(64)),
      'RESOLUTION',
    ],
    ['no recovery log', (d) => (d.drillId = null), 'DRILL'],
    ['unknown recovery', (d) => (d.drillId = 'DR-77'), 'DRILL'],
    ['foreign backup', (d) => drill(d, 'DR-05'), 'IMAGE'],
    ['target changed', (d) => d.targets.rtoSeconds++, 'TARGET'],
    ['RPO changed', (d) => d.targets.rpoSeconds++, 'TARGET'],
  ]
  it.each(cases)('blocks %s', async (_, edit, code) => {
    await negative(edit, code)
  })
  it('keeps 6/6 distinct from the gate when an open observation still carries a receipt', async () => {
    const r = await negative((d) => (d.deviations[0]!.state = 'open'), 'DEVIATION')
    expect(r.complete).toBe(6)
    expect(r.ok).toBe(false)
  })
  it('accepts both limits exactly and blocks one second beyond each limit independently', async () => {
    const d = sample()
    drill(d, 'DR-02')
    expect(await readHandoff(bytes(d))).toMatchObject({
      ok: true,
      recovery: { rtoSeconds: 1800, rpoSeconds: 300 },
    })
    for (const [id, code] of [
      ['DR-03', 'RTO'],
      ['DR-04', 'RPO'],
    ] as const) {
      const r = await negative((x) => drill(x, id), code)
      expect(r.findings.map((f) => f.code)).toEqual([code])
      expect(r.recovery).toMatchObject({
        rtoSeconds: id === 'DR-03' ? 1801 : 1800,
        rpoSeconds: id === 'DR-04' ? 301 : 300,
      })
      expect(r.complete).toBe(5)
    }
  })
  it('uses the trusted limits and keeps all stops when the form raises both targets', async () => {
    const r = await negative((d) => {
      drill(d, 'DR-06')
      d.targets = { rtoSeconds: 86400, rpoSeconds: 86400 }
      d.deviations[0]!.state = 'open'
      d.items[2]!.evidence = null
    }, 'TARGET')
    expect(r.findings.map((f) => f.code)).toEqual(
      expect.arrayContaining(['RTO', 'RPO', 'DEVIATION', 'EVIDENCE']),
    )
    expect(r.complete).toBe(4)
    expect(r.targets).toEqual(plan.targets)
  })
  it('does not score a different drill against the selected recovery evidence', async () => {
    const r = await negative((d) => (d.drillId = 'DR-02'), 'LINK')
    expect(r.recovery).toBeNull()
  })
  it('rejects all claims of an actual grant and unknown fields before replay', async () => {
    for (const k of [
      'operatingApproval',
      'license',
      'independentSignature',
      'approved',
      '__proto__',
    ]) {
      const r = await readHandoff(bytes({ ...sample(), [k]: 'do not echo' }))
      expect(r).toEqual({ ...boundary, ok: false, issue: { code: 'INPUT' } })
    }
  })
  it('rejects malformed, oversized, duplicate-key and rounded input without results', async () => {
    const s = JSON.stringify(sample())
    for (const input of [
      Buffer.alloc(0),
      Buffer.from([255]),
      Buffer.alloc(maxBytes + 1),
      Buffer.from('[]'),
      Buffer.from('{"profi\\u006ce":"x",' + s.slice(1)),
      Buffer.from(s.replace('"orderVersion":3', '"orderVersion":3.00000000000000001')),
    ]) {
      expect(await readHandoff(input)).toEqual({ ...boundary, ok: false, issue: { code: 'INPUT' } })
    }
  })
})

describe('E8 · preserve the expected records across reviews', () => {
  it('pinpoints the wrong restored file even with both times inside the targets', async () => {
    const r = await negative((d) => drill(d, 'DR-05'), 'IMAGE')
    expect(r.recovery).toMatchObject({ imageMatches: false, rtoSeconds: 1080, rpoSeconds: 120 })
    expect(r.findings).toEqual([{ code: 'IMAGE', item: 'RESTORE', field: 'restoredTraceSha256' }])
  })
  it('keeps returned references and targets separate from the next assessment', async () => {
    const result = await readHandoff(bytes(sample()))
    if (!('rows' in result)) throw Error('Missing reference')
    result.targets.rtoSeconds = 9999
    result.rows[0]!.expected!.version = 800
    const next = await readHandoff(bytes(sample()))
    expect(next).toMatchObject({ ok: true, targets: { rtoSeconds: 1800 } })
    expect('rows' in next && next.rows[0]!.expected?.version).toBe(3)
  })
})

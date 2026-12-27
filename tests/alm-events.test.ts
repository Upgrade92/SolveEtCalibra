import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import replies from '../examples/e6/orion-responses.json'
import { verifyResponses } from '../contracts/e6/conformance'
import sample from '../examples/e7/orion-events.json'
import { checkAlm, readAlm, type AlmDocument } from '../contracts/e7/alm-events'

const copy = (): AlmDocument => structuredClone(sample)
const bytes = (text: string) => new TextEncoder().encode(text)
const verify = (input: unknown) => checkAlm(input).report
const row = (index: number) => copy().events[index - 1]!
function edit(index: number, change: Record<string, unknown>) {
  const trace = copy()
  Object.assign(trace.events[index - 1]!, change)
  return trace
}
function reject(data: unknown, index: number, code: string) {
  const { report, steps } = checkAlm(data)
  expect(report).toMatchObject({ ok: false, checked: index - 1, issue: { index, code } })
  expect(steps).toHaveLength(index - 1)
  expect(report.applied + report.replays).toBe(index - 1)
}

describe('P4.26 · public Orion GT ALM event contract', () => {
  it('pins the historical E6 proof even though the current import has the same revision and evidence hash', () => {
    const result = verifyResponses(replies)
    if (!result.ok) throw Error('E6 fixture failed')
    const exported = result.replies.find((r) => r.step === 'export')!.body
    const current = result.replies.find((r) => r.step === 'current')!.body
    const { tenantId, projectId, revision, evidence } = row(1)
    expect(exported).toMatchObject({ tenantId, projectId, revision, ...evidence })
    expect(current).toMatchObject({ revision, evidenceSha256: evidence.evidenceSha256, version: 9 })
    expect(evidence.version).toBe(8)
    expect(current.importId).not.toBe(evidence.importId)
    expect(verify(sample).ok).toBe(true)
  })
  it('applies each change once and acknowledges the old result without going backwards', () => {
    const { report, steps } = checkAlm(sample)
    expect(report).toEqual({ ok: true, total: 7, checked: 7, applied: 4, replays: 3 })
    expect(steps.map((s) => s.original)).toEqual([1, 1, 3, 4, 1, 6, 6])
    expect(steps[4]).toMatchObject({
      effect: 'replay',
      original: 1,
      ack: { version: 41, status: 'in_review' },
      current: { version: 42, status: 'verified' },
    })
    expect(steps[4]!.ack).toEqual(steps[0]!.ack)
    expect(steps[6]!.current).toEqual({ version: 9, status: 'verified' })
    expect(steps[1]!.current).toEqual(steps[0]!.current)
  })
  it('accepts equivalent key order including the evidence object', () => {
    const data = copy()
    const first = row(1)
    data.events[1] = Object.fromEntries(
      Object.entries({
        ...first,
        evidence: Object.fromEntries(Object.entries(first.evidence).reverse()),
      }).reverse(),
    ) as typeof first
    expect(verify(data)).toEqual(verify(sample))
  })
  it('requires no retries and keeps independent sources independent of delivery order', () => {
    const data = copy()
    data.events = [row(3), row(6), row(1), row(4)]
    expect(verify(data)).toMatchObject({ ok: true, checked: 4, applied: 4, replays: 0 })
    expect(verify(sample)).toMatchObject({ ok: true, checked: 7, applied: 4 })
  })
  it('accepts all interleavings of two ordered pairs, with any one duplicate injected after its original', () => {
    let count = 0
    for (const order of [
      [1, 4, 3, 6],
      [1, 3, 4, 6],
      [1, 3, 6, 4],
      [3, 6, 1, 4],
      [3, 1, 6, 4],
      [3, 1, 4, 6],
    ]) {
      for (let origin = 0; origin < 4; origin++)
        for (let position = origin + 1; position <= 4; position++) {
          const events = order.map(row)
          events.splice(position, 0, structuredClone(events[origin]!))
          const data = { ...sample, events }
          const before = structuredClone(data)
          const { report, steps } = checkAlm(data)
          expect(report).toMatchObject({ ok: true, applied: 4, replays: 1 })
          expect(steps[position]).toMatchObject({
            effect: 'replay',
            original: origin + 1,
            ack: steps[origin]!.ack,
          })
          expect(data).toEqual(before)
          count++
        }
    }
    expect(count).toBe(60)
  })
  it('treats a new event identifier as a new claim even if the body otherwise matches', () => {
    reject(edit(2, { eventId: 'other-id' }), 2, 'VERSION_REUSE')
    reject(edit(5, { eventId: 'other-id' }), 5, 'STALE')
  })
  it.each([
    [2, { sourceVersion: 42 }, 'ID_REUSE'],
    [2, { to: 'verified' }, 'ID_REUSE'],
    [5, { from: 'verified' }, 'ID_REUSE'],
    [3, { eventId: row(1).eventId }, 'ID_REUSE'],
    [4, { sourceVersion: 43 }, 'GAP'],
    [4, { sourceVersion: 41 }, 'VERSION_REUSE'],
    [4, { sourceVersion: 39 }, 'STALE'],
    [1, { sourceVersion: 40 }, 'VERSION_REUSE'],
    [1, { to: 'verified' }, 'TRANSITION'],
    [4, { from: 'open' }, 'TRANSITION'],
    [6, { to: 'in_review' }, 'TRANSITION'],
    [4, { source: 'codebeamer' }, 'MAPPING'],
    [3, { itemId: row(1).itemId }, 'MAPPING'],
    [3, { tenantId: 'tenant-lyra' }, 'TENANT'],
    [2, { projectId: 'new-project' }, 'PROJECT'],
    [5, { revision: 'a'.repeat(64) }, 'REVISION'],
    [1, { source: 'other' }, 'SCHEMA'],
    [3, { releaseGranted: true }, 'SCHEMA'],
    [3, { to: 'released' }, 'SCHEMA'],
    [1, { eventId: ' ' }, 'SCHEMA'],
    [4, { sourceVersion: '42' }, 'SCHEMA'],
    [4, { sourceVersion: 42.5 }, 'SCHEMA'],
    [4, { sourceVersion: Number.MAX_SAFE_INTEGER + 1 }, 'SCHEMA'],
    [1, { evidence: null }, 'SCHEMA'],
  ] as const)('rejects step %d with %j as %s', (index, patch, code) =>
    reject(edit(index, patch), index, code),
  )
  it.each([
    ['importId', 'imp-043'],
    ['version', 9],
    ['decisionId', 'release-043'],
    ['proofId', 'proof-099'],
    ['evidenceSha256', 'f'.repeat(64)],
  ] as const)(
    'compares evidence.%s with the independent reference before replay lookup',
    (field, value) => {
      const data = edit(2, { evidence: { ...row(2).evidence, [field]: value } })
      reject(data, 2, 'EVIDENCE')
      expect(verify(data).issue?.field).toBe('evidence.' + field)
    },
  )
  it('rejects a consistent rewrite of the entire evidence reference', () => {
    const data = copy()
    for (const event of data.events) event.evidence.proofId = 'other'
    reject(data, 1, 'EVIDENCE')
  })
  it('checks cardinality, strict fields and all required event properties', () => {
    const event = row(1)
    for (const key of Object.keys(event)) reject(edit(1, { [key]: undefined }), 1, 'SCHEMA')
    for (const key of Object.keys(event.evidence))
      reject(edit(1, { evidence: { ...event.evidence, [key]: undefined } }), 1, 'SCHEMA')
    reject(
      edit(1, { evidence: { ...event.evidence, url: 'https://example.invalid' } }),
      1,
      'SCHEMA',
    )
    for (const bad of [
      { ...sample, format: 'other' },
      { ...sample, scenario: 'other' },
      { ...sample, authority: 'admin' },
      { ...sample, events: Array(129).fill(event) },
      null,
    ]) {
      reject(bad, 1, 'INPUT')
    }
  })
  it('stops at a gap even if the missing version arrives immediately afterwards', () => {
    const data = copy()
    data.events = [row(1), row(4), row(6), row(3)]
    reject(data, 3, 'GAP')
    expect(verify(data).applied).toBe(2)
  })
  it('refuses incomplete coverage and a conflicting tail after two terminal states', () => {
    reject({ ...sample, events: [row(1), row(4)] }, 3, 'INCOMPLETE')
    reject({ ...sample, events: sample.events.slice(0, 5) }, 6, 'INCOMPLETE')
    reject(edit(7, { to: 'in_review' }), 7, 'ID_REUSE')
    reject(
      {
        ...sample,
        events: [
          ...sample.events,
          { ...row(6), eventId: 'extra', sourceVersion: 10, from: 'verified', to: 'open' },
        ],
      },
      8,
      'TRANSITION',
    )
  })
})

describe('Bounded ALM input and CLI reports', () => {
  it('rejects invalid raw inputs including escaped duplicate fields', () => {
    const raw = JSON.stringify(sample)
    for (const data of [
      bytes(raw.replace('"eventId":', '"event\\u0049d":"extra","eventId":')),
      bytes('\ufeff' + raw),
      bytes('bad json'),
      new Uint8Array([0xff]),
      new Uint8Array(262145),
    ]) {
      expect(readAlm(data)).toMatchObject({ ok: false, checked: 0, issue: { code: 'INPUT' } })
    }
    expect(readAlm(bytes(raw))).toEqual(verify(sample))
  })
  it('rejects fractions lost to numeric precision and accepts equivalent integer notation', () => {
    const raw = JSON.stringify(sample)
    const claim = (token: string) =>
      readAlm(bytes(raw.replace('"sourceVersion":41', '"sourceVersion":' + token)))
    for (const token of [
      '41.000000000000000000001',
      '41000000000000001e-15',
      '4.0999999999999999e1',
    ])
      expect(claim(token)).toMatchObject({
        ok: false,
        checked: 0,
        issue: { code: 'INPUT', field: 'precision' },
      })
    for (const token of ['41', '41.000', '4.1e1', '4100E-2'])
      expect(claim(token)).toEqual(verify(sample))
    expect(claim('41.5').issue?.code).toBe('SCHEMA')
  })
  it('returns one redacted JSON line with exits 0, 1 or 2', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-alm-'))
    try {
      const path = join(dir, 'private-events.json')
      for (const [data, exit] of [
        [sample, 0],
        [{}, 1],
        [edit(3, { itemId: 'secret-item' }), 2],
      ] as const) {
        writeFileSync(path, JSON.stringify(data))
        const cli = spawnSync(process.execPath, ['scripts/check-alm.mjs', path], {
          encoding: 'utf8',
        })
        expect(cli.status, cli.stderr).toBe(exit)
        expect(cli.stdout.trim().split('\n')).toHaveLength(1)
        expect(cli.stdout + cli.stderr).not.toMatch(
          /secret-item|private-events|tenant-orion|proof-042/,
        )
        expect(JSON.parse(cli.stdout)).toMatchObject({ version: 1, ok: exit === 0 })
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 20000)
})

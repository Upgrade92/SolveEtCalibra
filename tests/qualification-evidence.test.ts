import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import {
  inspectEvidence,
  readEvidence,
  evidenceSchema,
  maxBytes,
  type EvidenceIndex,
} from '../contracts/e7/qualification-evidence'
import plan from '../contracts/e7/orion-evidence-plan.json'
import example from '../examples/e7/orion-evidence.json'
import schema from '../contracts/e7/qualification-evidence.schema.json'
import policy from '../examples/e3/orion-model.json'
import replies from '../examples/e6/orion-responses.json'
import { assets } from '../contracts/e6/orion-plan'
import { checkAlm } from '../contracts/e7/alm-events'
import { readRoundtrip } from '../contracts/e7/exchange-roundtrip'

const file = 'examples/e7/orion-evidence.json'
const sample = (): EvidenceIndex => evidenceSchema.parse(example)
const encode = (data: unknown) => Buffer.from(JSON.stringify(data))
const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
const all = ['TQ-01', 'SUMS-01', 'SUMS-02', 'SUMS-03', 'SUMS-04']
const vehicle = all.slice(1)
async function reject(change: (d: EvidenceIndex) => void, code: string, affected: string[]) {
  const doc = sample()
  change(doc)
  const report = await readEvidence(encode(doc))
  expect(report).toMatchObject({
    ok: false,
    issue: { code },
    affected,
    total: 5,
    matched: 5 - affected.length,
  })
  return report
}

describe('P4.28 · qualification and SUMS evidence are separate claims', () => {
  it('binds the published schema, independent plan, actual files and historical E6 decision', async () => {
    expect(z.toJSONSchema(evidenceSchema)).toEqual(schema)
    expect(sample()).toEqual(example)
    expect(plan.requirements.map((r) => r.id)).toEqual(all)
    for (const r of plan.requirements) {
      expect(digest(readFileSync(r.artifact))).toBe(r.sha256)
    }
    expect(plan.requirements[2]!.sha256).toBe(assets.evidenceSha256)
    const [past, current] = replies.responses.slice(16).map((r) => r.body)
    expect(past).toMatchObject(example.subject)
    expect(current).toMatchObject({
      revision: example.subject.revision,
      evidenceSha256: example.subject.evidenceSha256,
      version: 9,
    })
    expect(example.units).toEqual(
      JSON.parse(readFileSync('examples/e3/orion-pass.json', 'utf8')).units,
    )
    expect(
      checkAlm(JSON.parse(readFileSync('examples/e7/orion-events.json', 'utf8'))).report.ok,
    ).toBe(true)
    const bytes = readFileSync(file)
    expect(await readEvidence(bytes)).toEqual({
      ok: true,
      purpose: 'completeness-only',
      checkpoint: 'recorded',
      total: 5,
      matched: 5,
      affected: [],
      findings: [],
      indexSha256: digest(bytes),
    })
  })
  it('accepts reordered rows without changing the controls or source object', async () => {
    const doc = sample()
    doc.units.reverse()
    doc.links.reverse()
    const before = structuredClone(doc)
    expect((await inspectEvidence(doc)).ok).toBe(true)
    expect(doc).toEqual(before)
  })
  it('rejects a valid ECU_02 tool observation as evidence for GT_EU', async () => {
    expect(
      (
        await readRoundtrip(
          readFileSync('examples/e7/bench.cdfx'),
          readFileSync('examples/e7/bench-return.json'),
        )
      ).ok,
    ).toBe(true)
    await reject(
      (d) => {
        const { scope, artifact, sha256 } = d.links[0]!
        Object.assign(d.links[2]!, { scope, artifact, sha256 })
      },
      'SCOPE',
      vehicle.slice(1),
    )
  })
  it('invalidates all dependent links on a software change even with equal RXSWIN', async () => {
    const sw2 = policy.model.slots[0]!.choices[1]!
    expect(sw2.rxswin).toBe(example.units[0]!.rxswin)
    const result = await reject(
      (d) => {
        Object.assign(d.units[0]!, sw2)
      },
      'SOFTWARE',
      vehicle,
    )
    expect(result.findings).toContainEqual(
      expect.objectContaining({ code: 'DEPENDENCY', field: 'GT-02', requirement: 'SUMS-01' }),
    )
  })
  it('cannot attach a later import to the earlier proof, even with both digests unchanged', async () => {
    await reject(
      (d) => {
        d.subject.version = 9
        d.subject.importId = 'imp-043'
      },
      'IMPORT',
      vehicle.slice(2),
    )
  })
  it('replays the same bytes across a withdrawal without erasing the preceding result', async () => {
    const bytes = readFileSync(file)
    const past = await readEvidence(bytes)
    expect(await readEvidence(bytes, 'revoked')).toMatchObject({
      ok: false,
      checkpoint: 'revoked',
      issue: { code: 'REVOKED', field: 'proofId' },
      affected: vehicle.slice(2),
      matched: 3,
      indexSha256: past.indexSha256,
    })
    expect(await readEvidence(bytes)).toEqual(past)
    expect(past.ok).toBe(true)
  })
  it('reports independent defects together in stable plan order', async () => {
    const doc = sample()
    doc.links[0]!.result = 'fail'
    doc.units[1]!.rxswin = 'OR-GT-001'
    const report = await inspectEvidence(doc)
    expect(report.affected).toEqual(all)
    expect(report.findings.map((f) => f.code)).toEqual(['FAILED', 'RXSWIN'])
    doc.links.reverse()
    doc.units.reverse()
    expect(await inspectEvidence(doc)).toEqual(report)
  })
  it.each([
    [
      'missing link',
      'MISSING',
      (d: EvidenceIndex) => {
        d.links.splice(1, 1)
      },
    ],
    [
      'duplicated requirement',
      'DUPLICATE',
      (d: EvidenceIndex) => {
        d.links.push(d.links[1]!)
      },
    ],
    [
      'missing xCU',
      'MISSING',
      (d: EvidenceIndex) => {
        d.units.pop()
      },
    ],
    [
      'two identical xCUs',
      'DUPLICATE',
      (d: EvidenceIndex) => {
        d.units.push(d.units[0]!)
      },
    ],
    [
      'RXSWIN',
      'RXSWIN',
      (d: EvidenceIndex) => {
        d.units[0]!.rxswin = 'OR-GT-002'
      },
    ],
    [
      'firmware bytes',
      'HASH',
      (d: EvidenceIndex) => {
        d.units[0]!.sha256 = '0'.repeat(64)
      },
    ],
    [
      'stale revision',
      'STALE',
      (d: EvidenceIndex) => {
        d.units[0]!.revision = '1'.repeat(64)
      },
    ],
  ] as const)('blocks the vehicle chain for %s', async (_, code, mutate) => {
    await reject(mutate, code, vehicle)
  })
  it.each(['scope', 'failure', 'detection', 'test', 'artifact', 'sha256', 'result'] as const)(
    'detects changed %s for every required link',
    async (field) => {
      for (const [i, entry] of example.links.entries()) {
        const doc = sample()
        const link = doc.links[i]!
        Object.assign(link, {
          [field]:
            field === 'result'
              ? 'fail'
              : doc.links.find((other) => other[field] !== entry[field])![field],
        })
        expect(link[field]).not.toBe(entry[field])
        const r = await inspectEvidence(doc)
        expect(r.ok).toBe(false)
        expect(r.affected).toEqual(i === 0 ? [all[0]] : all.slice(i))
        expect(r.issue).toMatchObject({ field, requirement: all[i] })
      }
    },
  )
  it('detects every changed subject pin and every stripped requirement', async () => {
    for (const [k, v] of Object.entries(example.subject)) {
      const doc = sample()
      Object.assign(doc.subject, {
        [k]: typeof v === 'number' ? v + 1 : v.length === 64 ? 'f'.repeat(64) : 'OTHER',
      })
      expect((await inspectEvidence(doc)).ok, k).toBe(false)
    }
    for (let mask = 0; mask < 31; mask++) {
      const doc = sample()
      doc.links = doc.links.filter((_, i) => mask & (1 << i))
      expect((await inspectEvidence(doc)).ok).toBe(false)
    }
  })
  it('does not trust an incoming policy, approval, clock or replacement plan', async () => {
    for (const extra of [
      { approved: true },
      { qualified: true },
      { checkpoint: 'recorded' },
      { requirements: [] },
      { profile: 'other' },
      { format: 'x' },
      { useCase: 'other' },
    ]) {
      expect((await readEvidence(encode({ ...example, ...extra }))).ok).toBe(false)
    }
    const doc = sample()
    doc.links.push({ ...doc.links[0]!, requirement: 'EXTRA' })
    expect((await inspectEvidence(doc)).issue?.code).toBe('EXTRA')
  })
  it('rejects ambiguous JSON, missing fields, invalid UTF-8 and rounded versions', async () => {
    const raw = JSON.stringify(example)
    for (const bytes of [
      Buffer.of(0xff),
      Buffer.alloc(maxBytes + 1),
      Buffer.from(raw.replace('"format":', '"fo\\u0072mat":"x","format":')),
      Buffer.from(raw.replace('"version":8', '"version":8.00000000000000001')),
      encode({ ...example, subject: {} }),
    ]) {
      expect(await readEvidence(bytes)).toMatchObject({ ok: false, issue: { code: 'INPUT' } })
    }
  })
  it('returns CLI codes 0/2/1 without echoing paths or submitted strings', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-evidence-'))
    try {
      const path = join(dir, 'private.json')
      const doc = sample()
      doc.subject.proofId = 'PRIVATE'
      writeFileSync(path, JSON.stringify(doc))
      const cli = (expected: number, ...args: string[]) => {
        const run = spawnSync(process.execPath, ['scripts/check-qualification.mjs', ...args], {
          encoding: 'utf8',
          timeout: 15000,
        })
        expect(run.status, run.stderr + run.stdout).toBe(expected)
        expect(run.stderr + run.stdout).not.toContain(dir)
        expect(run.stdout).not.toContain('PRIVATE')
        return JSON.parse(run.stdout)
      }
      expect(cli(0, file)).toMatchObject({ version: 1, matched: 5 })
      expect(cli(2, path).issue.code).toBe('BINDING')
      expect(cli(2, '--after-revocation', file).issue.code).toBe('REVOKED')
      expect(cli(1, '--wrong', file).error).toBe('USAGE')
      writeFileSync(path, '{}')
      expect(cli(1, path).issue.code).toBe('INPUT')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30000)
})

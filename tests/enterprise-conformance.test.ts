import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isDeepStrictEqual } from 'node:util'
import { join } from 'node:path'
import observations from '../examples/e6/orion-responses.json'
import { checkSequence, readSequence } from '../contracts/e6/conformance'
import { plan } from '../contracts/e6/orion-plan'
import { validator, type SchemaName } from '../contracts/e6/schema'

function copyTrace() {
  const trace: { responses: { step: string; status: number; body: Record<string, unknown> }[] } =
    structuredClone(observations)
  return trace
}
function changed(step: string, patch: Record<string, unknown>, status?: number) {
  const copy = structuredClone(observations)
  const item = copy.responses.find((r) => r.step === step)!
  if (status !== undefined) item.status = status
  Object.assign(item.body, patch)
  return copy
}
function wrong(value: unknown, step: string, code: string) {
  const index = plan.findIndex((p) => p.step === step)
  expect(index).toBeGreaterThanOrEqual(0)
  expect(checkSequence(value)).toMatchObject({
    ok: false,
    checked: index,
    issue: { index: index + 1, step, code },
  })
}

describe('P4.24 · cross-message conformance', () => {
  it('accepts all 18 observations, including legitimate 403, 409 and 422 outcomes', () => {
    expect(plan).toHaveLength(18)
    expect(checkSequence(observations)).toMatchObject({ ok: true, total: 18, checked: 18 })
    expect(observations.responses.map((r) => r.step)).toEqual(plan.map((p) => p.step))
  })
  it('checks every pair of response positions even when the expected step label is preserved', () => {
    const { responses } = observations
    for (const [index, target] of responses.entries()) {
      for (const donor of responses) {
        if (donor === target) continue
        const rows = responses.slice()
        rows[index] = { ...donor, step: target.step }
        const unchanged =
          target.status === donor.status && isDeepStrictEqual(target.body, donor.body)
        const result = checkSequence({ ...observations, responses: rows })
        expect(result, donor.step + ' → ' + target.step).toMatchObject({
          ok: unchanged,
          checked: unchanged ? responses.length : index,
        })
      }
    }
  }, 20000)
  it('detects an exchange of two individually valid responses with the same project and import ID', () => {
    const trace = copyTrace()
    const a = trace.responses[0]!,
      b = trace.responses[1]!
    expect(a.body).toMatchObject({ projectId: b.body.projectId, importId: b.body.importId })
    ;[a.body, b.body] = [b.body, a.body]
    for (const entry of [a, b])
      expect(validator('Imported').safeParse(entry.body).success).toBe(true)
    wrong(trace, 'graz', 'TENANT')
  })
  it.each([
    ['retry', { buildId: 'other' }, 'Imported'],
    ['late-retry', { version: 9 }, 'Imported'],
    ['lyra-retry', { version: 8 }, 'Imported'],
    ['late-offline', { currentVersion: 9 }, 'Conflict'],
    ['receipt', { proofId: 'new-proof' }, 'Receipt'],
  ] as const)(
    'compares %s with the original reply, including after a new version',
    (step, patch, name) => {
      const trace = changed(step, patch)
      const body = trace.responses.find((item) => item.step === step)!.body
      expect(validator(name).safeParse(body).success).toBe(true)
      wrong(trace, step, 'REPLAY')
    },
  )
  it('detects a silent overwrite even if the new response is a valid 201', () => {
    const trace = copyTrace()
    const item = trace.responses.find((r) => r.step === 'offline')!
    item.status = 201
    item.body = {
      ...trace.responses[0]!.body,
      siteId: 'Ingolstadt',
      buildId: 'GT.2026.042',
      importId: 'imp-042',
      version: 9,
    }
    expect(validator('Imported').safeParse(item.body).success).toBe(true)
    wrong(trace, 'offline', 'OFFLINE_WRITE')
  })
  it('detects an incorrect version in a conflict, the reconciliation and the final check', () => {
    wrong(changed('offline', { currentVersion: 7 }), 'offline', 'CONFLICT')
    wrong(changed('reconciled', { version: 10 }), 'reconciled', 'VERSION')
    wrong(changed('current', { version: 8 }), 'current', 'VERSION')
  })
})

describe('Bindings across the two sites', () => {
  it('pins repeat targets and validates all planned commands against the same interface', () => {
    const schemas: Record<string, SchemaName> = {
      importProject: 'Import',
      requestChallenge: 'ChallengeRequest',
      decideRelease: 'Release',
    }
    const previous = new Map<string, (typeof plan)[number]>()
    for (const action of plan) {
      expect(previous.has(action.step)).toBe(false)
      if ('repeat' in action) {
        const { step: _, repeat, ...rest } = action
        const { step: original, ...request } = previous.get(repeat)!
        expect(original).toBe(repeat)
        expect(rest).toEqual(request)
      }
      const schema = schemas[action.operation]
      if (schema) expect(validator(schema).parse(action.input)).toEqual(action.input)
      previous.set(action.step, action)
    }
  })
  it.each([
    ['graz', { projectId: 'other' }, 'PROJECT'],
    ['lyra', { version: 9 }, 'VERSION'],
    ['graz', { projectSha256: '0'.repeat(64) }, 'ARTIFACT'],
    ['collision', { code: 'VERSION_CONFLICT', expectedVersion: 7, currentVersion: 8 }, 'COLLISION'],
    ['rules', { revision: 'f'.repeat(64) }, 'ARTIFACT'],
    ['rules', { passed: false }, 'RULES'],
    [
      'rules',
      {
        rules: [
          { ruleId: 'GT-01', status: 'pass' },
          { ruleId: 'GT-01', status: 'blocked' },
        ],
      },
      'RULES',
    ],
    ['challenge', { actorId: 'engineer-01' }, 'CHALLENGE'],
    ['challenge', { expiresAt: '2026-03-01T10:01:00Z' }, 'EXPIRED'],
    ['challenge', { modelSha256: 'f'.repeat(64) }, 'CHALLENGE'],
    ['release', { challengeId: 'wrong' }, 'DECISION'],
    ['release', { signerSiteId: 'Graz' }, 'DECISION'],
    ['release', { proofId: 'another' }, 'DECISION'],
    ['spent', { code: 'PROOF_INVALID' }, 'REUSE'],
    ['export', { version: 9 }, 'EXPORT'],
    ['export', { evidenceSha256: 'e'.repeat(64) }, 'EXPORT'],
    ['export', { buildId: 'GT.2026.042' }, 'EXPORT'],
  ] as const)('rejects a shifted binding at %s · %j', (step, patch, issue) => {
    wrong(changed(step, patch), step, issue)
  })
  it('accepts a fresh consistent challenge reference and ignores JSON key order', () => {
    const trace = copyTrace()
    for (const entry of trace.responses) {
      if ('challengeId' in entry.body) entry.body.challengeId = 'issued-per-run'
      entry.body = Object.fromEntries(Object.entries(entry.body).reverse())
      if (Array.isArray(entry.body.rules)) entry.body.rules.reverse()
    }
    expect(checkSequence(trace).ok).toBe(true)
  })
  it('never accepts a success for an unauthorized read, revoked retry or second use of the challenge', () => {
    for (const [step, source, code] of [
      ['foreign', 'rules', 'ACCESS'],
      ['revoked', 'release', 'ACCESS'],
      ['spent', 'release', 'REUSE'],
    ] as const) {
      const trace = copyTrace()
      const valid = trace.responses.find((r) => r.step === source)!
      Object.assign(
        trace.responses.find((r) => r.step === step)!,
        { status: valid.status, body: valid.body },
      )
      wrong(trace, step, code)
    }
  })
  it('stops at the first incorrect observation and does not let later records repair it', () => {
    const trace = changed('retry', { version: 9 })
    trace.responses.pop()
    wrong(trace, 'retry', 'REPLAY')
    expect(checkSequence(observations).ok).toBe(true)
  })
})

const bytes = (text: string) => new TextEncoder().encode(text)
const encoded = JSON.stringify(observations)
describe('Complete and unambiguous transcripts', () => {
  it('checks status and body against the operation even on a previously seen ID', () => {
    wrong(changed('graz', {}, 202), 'graz', 'STATUS')
    wrong(changed('retry', { extra: 'forged' }), 'retry', 'SCHEMA')
    wrong(changed('foreign', { currentVersion: 8 }), 'foreign', 'SCHEMA')
    wrong(changed('export', { decision: 'reject' }), 'export', 'SCHEMA')
  })
  it('rejects truncated, inserted, mislabeled and out-of-order steps', () => {
    const trace = copyTrace()
    trace.responses.pop()
    wrong(trace, 'current', 'MISSING')
    const extra = copyTrace()
    extra.responses.push(extra.responses[0]!)
    expect(checkSequence(extra)).toMatchObject({ ok: false, checked: 18, issue: { code: 'EXTRA' } })
    for (const wrongStep of ['graz', 'retry', 'not-a-step']) {
      const copy = copyTrace()
      copy.responses[1]!.step = wrongStep
      wrong(copy, 'lyra', 'ORDER')
    }
    expect(checkSequence({ ...observations, responses: [] })).toMatchObject({
      ok: false,
      checked: 0,
      issue: { code: 'MISSING' },
    })
  })
  it('keeps exact HTTP codes and import versions unambiguous in the shared file reader', () => {
    for (const raw of [
      encoded.replace('"status":201', '"status":201.0000000000000001'),
      encoded.replace('"version":8', '"version":7.99999999999999999'),
    ]) {
      expect(JSON.parse(raw)).toEqual(observations)
      expect(readSequence(bytes(raw))).toMatchObject({
        ok: false,
        checked: 0,
        issue: { code: 'INPUT', field: 'precision' },
      })
    }
    expect(readSequence(bytes(encoded.replace('"status":201', '"status":2.01e2'))).ok).toBe(true)
  })
  it('accepts UTF-8 with formatting but no duplicate properties even with escaped spelling', () => {
    expect(readSequence(bytes(JSON.stringify(observations, null, 2))).ok).toBe(true)
    for (const alias of ['tenantId', 'tenant\\u0049d']) {
      const raw = encoded.replace('"tenantId":', '"' + alias + '":"hidden","tenantId":')
      expect(JSON.parse(raw)).toEqual(observations)
      expect(readSequence(bytes(raw))).toMatchObject({
        ok: false,
        issue: { code: 'INPUT', field: 'duplicate' },
      })
    }
  })
  it('rejects invalid bytes, incompatible or over-sized envelopes and unexpected authority claims', () => {
    for (const raw of [
      new Uint8Array([0xff]),
      new Uint8Array(262145),
      bytes('[]'),
      bytes(encoded.slice(0, -2)),
      bytes(JSON.stringify({ ...observations, contractVersion: '1.0.1' })),
      bytes(JSON.stringify({ ...observations, scenario: 'another' })),
      bytes(JSON.stringify({ ...observations, authorized: true })),
    ]) {
      expect(readSequence(raw)).toMatchObject({ ok: false, issue: { code: 'INPUT' } })
    }
  })
  it('emits one redacted JSON result with separate CLI exits for success, bad file and deviation', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-conformance-'))
    try {
      const path = join(dir, 'private-transcript.json')
      for (const [raw, status] of [
        [encoded, 0],
        ['{', 1],
        [JSON.stringify(changed('retry', { buildId: 'private-build' })), 2],
      ] as const) {
        writeFileSync(path, raw)
        const r = spawnSync(process.execPath, ['scripts/check-conformance.mjs', path], {
          encoding: 'utf8',
        })
        expect(r.status, r.stderr).toBe(status)
        expect(r.stdout.trim().split('\n')).toHaveLength(1)
        expect(r.stdout + r.stderr).not.toMatch(
          /private-transcript|private-build|tenant-orion|engineer-01/,
        )
        expect(JSON.parse(r.stdout)).toMatchObject({ version: 1, ok: status === 0 })
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 20000)
})

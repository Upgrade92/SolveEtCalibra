import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import spec from '../contracts/e6/openapi.json'
import { canonical } from '../src/digest'
import { apply, sha } from '../src/core'
import { demo } from '../src/reports'
import { fromJSON, toJSON } from '../src/database'
import { manifest, encodeManifest } from '../src/vehicleEvidence'
import { checkVehicle } from '../src/checkProject'
import { policySchema } from '../src/integrationRules'
import model from '../examples/e3/orion-model.json'
import observed from '../examples/e3/orion-pass.json'

// Regenerate rather than trusting example checksums from the interface document.
async function orion() {
  const at = '2026-03-01T10:00:00.000Z'
  let p = await demo()
  p = await apply(p, { kind: 'approve', v: 'Basis' }, 'authority', 'Review', at)
  p = await apply(p, { kind: 'release', v: 'Basis' }, 'pilot', 'Release', at)
  p = await apply(
    p,
    { kind: 'integration', policy: policySchema.parse(model) },
    'authority',
    'Orion EU',
    at,
  )
  p = await apply(
    p,
    { kind: 'vehicle', id: 'GT_EU', variants: ['Basis', 'Getriebe'], observed },
    'pilot',
    'GT EU',
    at,
  )
  const file = toJSON(p)
  const m = await manifest(await fromJSON(file), 'GT_EU')
  const proof = encodeManifest(m)
  expect((await checkVehicle(file, 'GT_EU', proof, undefined, model.sha256)).ok).toBe(true)
  const checks = m.integration!.checks.filter((check) => !check.rule.startsWith('@'))
  expect(ex.Checked.value.rules).toEqual(
    checks.map((check) => ({
      ruleId: check.rule,
      status: check.reason === 'OK' ? 'pass' : 'blocked',
    })),
  )
  expect(m.integration!.passed).toBe(ex.Checked.value.passed)
  return {
    vehicleId: m.vehicle.id,
    revision: m.vehicle.hash,
    projectSha256: await sha(file),
    modelSha256: m.integration!.modelSha256,
    evidenceSha256: await sha(proof),
  }
}

describe('P4.23 · public E6 contract', () => {
  it('pins real synthetic E3 project and manifest bytes, not a local role or filename', async () => {
    const pins = await orion()
    for (const sample of [ex.Import, ex.Imported, ex.Export])
      expect(sample.value).toMatchObject(pins)
    for (const sample of [ex.Checked, ex.Challenge, ex.Receipt])
      expect(sample.value).toMatchObject({
        revision: pins.revision,
        modelSha256: pins.modelSha256,
        evidenceSha256: pins.evidenceSha256,
      })
  })
})

const { examples: ex, schemas } = spec.components
type SchemaName = keyof typeof schemas

// The contract only uses local, acyclic references. Validate the very document
// that is offered for download, without a network resolver or a deployed API.
function resolve(value: unknown, seen: string[] = []): unknown {
  if (Array.isArray(value)) return value.map((v) => resolve(v, seen))
  if (!value || typeof value !== 'object') return value
  if ('$ref' in value) {
    const ref = String(value.$ref)
    if (
      !/^#\/components\/(schemas|parameters|responses|examples)\/\w+$/.test(ref) ||
      seen.includes(ref)
    )
      throw Error(ref)
    let target: unknown = spec
    for (const key of ref.slice(2).split('/')) {
      if (!target || typeof target !== 'object' || !Object.hasOwn(target, key)) throw Error(ref)
      target = (target as Record<string, unknown>)[key]
    }
    return resolve(target, [...seen, ref])
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, seen)]))
}
const validator = (name: SchemaName) =>
  z.fromJSONSchema(resolve(schemas[name]) as z.core.JSONSchema.JSONSchema)
const schemaFor = {
  Import: 'Import',
  Changed: 'Import',
  Offline: 'Import',
  Imported: 'Imported',
  VersionConflict: 'Conflict',
  Reused: 'Conflict',
  Checked: 'Check',
  ChallengeRequest: 'ChallengeRequest',
  Challenge: 'Challenge',
  Release: 'Release',
  Receipt: 'Receipt',
  Export: 'Export',
} as const satisfies Record<keyof typeof ex, SchemaName>

describe('OpenAPI 3.1 · operator boundary', () => {
  it('pins paths, HTTP statuses, required operator scopes and documented examples', () => {
    expect(spec.openapi).toBe('3.1.0')
    expect(spec.info.version).toBe('1.0.0')
    expect(spec.servers).toHaveLength(1)
    expect(new URL(spec.servers[0]!.url).hostname.endsWith('.invalid')).toBe(true)
    const oidc = spec.components.securitySchemes.operator
    expect(oidc.type).toBe('openIdConnect')
    expect(new URL(oidc.openIdConnectUrl).hostname.endsWith('.invalid')).toBe(true)
    expect(() => resolve(spec.paths)).not.toThrow()
    const operations = [
      ['post', 'imports', 'importProject', 'imports:write', 'Import', 'Imported'],
      ['get', 'imports/{importId}/check', 'checkImport', 'checks:read', null, 'Check'],
      [
        'post',
        'release-challenges',
        'requestChallenge',
        'releases:sign',
        'ChallengeRequest',
        'Challenge',
      ],
      ['post', 'releases', 'decideRelease', 'releases:sign', 'Release', 'Receipt'],
      ['get', 'releases/{decisionId}/export', 'exportRelease', 'exports:read', null, 'Export'],
    ] as const
    expect(Object.keys(spec.paths)).toHaveLength(operations.length)
    const media = (schema: SchemaName) => ({
      content: { 'application/json': { schema: { $ref: '#/components/schemas/' + schema } } },
    })
    const used = new Set<string>()
    for (const [method, suffix, operationId, scope, input, output] of operations) {
      const path = '/v1/tenants/{tenantId}/projects/{projectId}/' + suffix
      const item = spec.paths[path as keyof typeof spec.paths]
      expect(Object.keys(item).sort()).toEqual([method, 'parameters'].sort())
      expect(resolve(item.parameters)).toEqual(
        [...path.matchAll(/\{(\w+)\}/g)].map((m) =>
          expect.objectContaining({ name: m[1], in: 'path', required: true }),
        ),
      )
      const op = 'post' in item ? item.post : item.get
      expect(op.operationId).toBe(operationId)
      expect(op.security).toEqual([{ operator: [scope] }])
      if (input) expect(op).toMatchObject({ requestBody: { required: true, ...media(input) } })
      else expect(op).not.toHaveProperty('requestBody')
      const responses = op.responses
      const success = input ? 201 : 200
      expect(responses).toMatchObject({ [success]: media(output) })
      for (const status of [400, 401, 403, 404, 503])
        expect(responses).toHaveProperty(String(status))
      if (input)
        expect(responses).toMatchObject({ 409: { $ref: '#/components/responses/Conflict' } })
      for (const [code, entry] of Object.entries(responses)) {
        if (Number(code) !== success)
          expect(resolve(entry)).toMatchObject({ 'x-status': Number(code) })
      }
      for (const [, name] of JSON.stringify(op).matchAll(/#\/components\/examples\/(\w+)/g))
        used.add(name!)
    }
    expect(used).toEqual(
      new Set(Object.keys(ex).filter((k) => !['Reused', 'VersionConflict'].includes(k))),
    )
    expect(spec.components.responses.Conflict.content['application/json'].examples).toEqual({
      Reused: { $ref: '#/components/examples/Reused' },
      VersionConflict: { $ref: '#/components/examples/VersionConflict' },
    })
  })
  it.each(Object.keys(ex) as (keyof typeof ex)[])(
    'validates %s and rejects missing fields or client authority',
    (name) => {
      const check = validator(schemaFor[name])
      const value = ex[name].value
      expect(check.parse(value)).toEqual(value)
      expect(check.safeParse({ ...value, localRole: 'admin' }).success).toBe(false)
      for (const key of Object.keys(value)) {
        const incomplete: Record<string, unknown> = { ...value }
        delete incomplete[key]
        expect(check.safeParse(incomplete).success, key).toBe(false)
      }
    },
  )
  it('rejects invalid hashes, identifiers, version numbers and injected credentials', () => {
    const check = validator('Import')
    for (const patch of [
      { expectedVersion: -1 },
      { expectedVersion: 0.1 },
      { expectedVersion: 2 ** 53 },
      { expectedVersion: '7' },
      { importId: '' },
      { importId: '../another' },
      { buildId: '\n' },
      { siteId: 'a'.repeat(97) },
      { tenantId: 'tenant-other' },
      { actorId: 'pilot' },
      { role: 'authority' },
      { released: true },
      { projectSha256: 'F'.repeat(64) },
      { revision: 'bad' },
      { modelSha256: '0'.repeat(65) },
      { evidenceSha256: '0'.repeat(63) },
    ]) {
      expect(check.safeParse({ ...ex.Import.value, ...patch }).success).toBe(false)
    }
    expect(check.safeParse({ ...ex.Import.value, expectedVersion: 0 }).success).toBe(true)
    expect(validator('Forbidden').safeParse({ code: 'FORBIDDEN', currentVersion: 8 }).success).toBe(
      false,
    )
    expect(validator('Conflict').safeParse({ code: 'VERSION_CONFLICT' }).success).toBe(false)
  })
})

// A test oracle over synthetic, already observed messages. Nothing here opens
// a connection, verifies an identity, consumes a nonce or persists a decision.
const scope = { tenantId: 'tenant-orion', projectId: 'orion-gt' }
const graz = { ...scope, siteId: 'Graz', actorId: 'engineer-01', authorized: true }
const ingolstadt = { ...graz, siteId: 'Ingolstadt', actorId: 'engineer-02' }
type Context = typeof graz
type Import = typeof ex.Import.value
type Outcome = { status: number; body: unknown; writes: number }
const deny = (status: number, code: string): Outcome => ({ status, body: { code }, writes: 0 })
const ledgerEntry = {
  scope,
  actor: graz,
  request: ex.Import.value,
  status: 201,
  body: ex.Imported.value,
}
type Entry = Omit<typeof ledgerEntry, 'body'> & { body: unknown }
const sameScope = (a: typeof scope, b: typeof scope) =>
  a.tenantId === b.tenantId && a.projectId === b.projectId

function expectedImport(
  ctx: Context,
  path: typeof scope,
  request: Import,
  version: number,
  history: Entry[],
): Outcome {
  if (!ctx.authorized || !sameScope(ctx, path) || ctx.siteId !== request.siteId)
    return deny(403, 'FORBIDDEN')
  const prior = history.find(
    (e) => sameScope(e.scope, path) && request.importId === e.request.importId,
  )
  if (prior) {
    if (
      prior.actor.actorId !== ctx.actorId ||
      prior.actor.siteId !== ctx.siteId ||
      canonical(prior.request) !== canonical(request)
    )
      return deny(409, 'ID_REUSE')
    return { status: prior.status, body: prior.body, writes: 0 }
  }
  if (request.expectedVersion !== version)
    return {
      status: 409,
      body: {
        code: 'VERSION_CONFLICT',
        expectedVersion: request.expectedVersion,
        currentVersion: version,
      },
      writes: 0,
    }
  for (const key of [
    'vehicleId',
    'revision',
    'projectSha256',
    'modelSha256',
    'evidenceSha256',
  ] as const) {
    if (request[key] !== ex.Import.value[key]) return deny(422, 'ARTIFACT_MISMATCH')
  }
  const { expectedVersion, ...other } = request
  return { status: 201, body: { ...path, ...other, version: expectedVersion + 1 }, writes: 1 }
}

describe('G14 and G16 · import transcripts', () => {
  const input = ex.Import.value
  it('records only one change across a lost response and later versions', () => {
    const op = spec.paths['/v1/tenants/{tenantId}/projects/{projectId}/imports'].post
    expect(op['x-idempotency']).toEqual({
      key: ['tenantId', 'projectId', 'importId'],
      bind: ['actorId', 'siteId', 'request'],
      replay: 'original-response',
      different: 'ID_REUSE',
    })
    const first = expectedImport(graz, scope, input, 7, [])
    expect(first).toEqual({ status: 201, body: ex.Imported.value, writes: 1 })
    const reverse = Object.fromEntries(Object.entries(input).reverse()) as Import
    for (const version of [8, 9, 35]) {
      const repeated = expectedImport(graz, scope, reverse, version, [ledgerEntry])
      expect(repeated).toEqual({ ...first, writes: 0 })
    }
  })
  it('binds every payload field, site and originator before considering a newer head', () => {
    const duplicate = { status: 409, body: ex.Reused.value, writes: 0 }
    const mutations = [
      ex.Changed.value,
      { ...input, expectedVersion: 8 },
      { ...input, vehicleId: 'GT2' },
      ...['revision', 'projectSha256', 'modelSha256', 'evidenceSha256'].map((key) => ({
        ...input,
        [key]: 'f'.repeat(64),
      })),
    ]
    for (const request of mutations)
      expect(expectedImport(graz, scope, request, 8, [ledgerEntry])).toEqual(duplicate)
    expect(expectedImport({ ...graz, actorId: 'another' }, scope, input, 8, [ledgerEntry])).toEqual(
      duplicate,
    )
    expect(
      expectedImport(ingolstadt, scope, { ...input, siteId: ingolstadt.siteId }, 8, [ledgerEntry]),
    ).toEqual(duplicate)
  })
  it('rejects a fresh import that points to a different artifact or vehicle', () => {
    for (const key of ['vehicleId', 'revision', 'projectSha256', 'modelSha256', 'evidenceSha256']) {
      const altered = { ...input, [key]: key === 'vehicleId' ? 'Other' : 'b'.repeat(64) }
      expect(validator('Import').safeParse(altered).success).toBe(true)
      const result = expectedImport(graz, scope, altered, 7, [])
      expect(result).toEqual(deny(422, 'ARTIFACT_MISMATCH'))
      expect(validator('Artifact').parse(result.body)).toEqual(result.body)
    }
  })
  it('scopes equal IDs to tenant and project, and checks revoked access even on retries', () => {
    for (const path of [
      { ...scope, tenantId: 'tenant-beta' },
      { ...scope, projectId: 'orion-rs' },
    ]) {
      expect(expectedImport(graz, path, input, 8, [ledgerEntry])).toEqual(deny(403, 'FORBIDDEN'))
      expect(expectedImport({ ...graz, ...path }, path, input, 7, [ledgerEntry])).toEqual({
        status: 201,
        body: { ...ex.Imported.value, ...path },
        writes: 1,
      })
    }
    for (const actor of [
      ingolstadt,
      { ...graz, authorized: false },
      { ...graz, tenantId: 'tenant-beta' },
    ])
      expect(expectedImport(actor, scope, input, 8, [ledgerEntry])).toEqual(deny(403, 'FORBIDDEN'))
  })
  it('rejects a stale second site in either serialization order and preserves the conflict for retry', () => {
    for (const [a, b] of [
      [
        [graz, input],
        [ingolstadt, ex.Offline.value],
      ],
      [
        [ingolstadt, ex.Offline.value],
        [graz, input],
      ],
    ] as const) {
      const win = expectedImport(a[0], scope, a[1], 7, [])
      const history = [{ ...ledgerEntry, actor: a[0], request: a[1], body: win.body }]
      const lost = expectedImport(b[0], scope, b[1], 8, history)
      expect(win.writes + lost.writes).toBe(1)
      expect(lost).toEqual({ status: 409, body: ex.VersionConflict.value, writes: 0 })
      const completed = [
        ...history,
        { scope, actor: b[0], request: b[1], status: lost.status, body: lost.body },
      ]
      expect(expectedImport(b[0], scope, b[1], 9, completed)).toEqual(lost)
      const merged = { ...b[1], expectedVersion: 8, importId: 'imp-merged' }
      expect(expectedImport(b[0], scope, merged, 8, completed)).toMatchObject({
        status: 201,
        writes: 1,
        body: { version: 9 },
      })
    }
  })
})

// A true flag below denotes an external verifier's stipulated verdict for a
// synthetic case, never the result of cryptographic verification in this repo.
const challenge = ex.Challenge.value
const command = ex.Release.value
const operator = {
  ...scope,
  actorId: 'pilot-02',
  authorId: graz.actorId,
  siteId: 'Ingolstadt',
  role: 'calibration-pilot',
  identityAvailable: true,
  authenticated: true,
  authorized: true,
  proofAvailable: true,
  passed: true,
  proofVerified: true,
  consumed: false,
  version: 8,
  now: '2026-03-01T10:01:00Z',
}
type Binding = typeof challenge
function expectedDecision(
  op: typeof operator,
  request: typeof command,
  verifiedBinding: Binding,
  prior = false,
): Outcome {
  if (!op.identityAvailable) return deny(503, 'VERIFICATION_UNAVAILABLE')
  if (!op.authenticated) return deny(401, 'UNAUTHENTICATED')
  if (
    !op.authorized ||
    !sameScope(op, challenge) ||
    op.actorId === op.authorId ||
    op.actorId !== challenge.actorId ||
    op.role !== challenge.role ||
    op.siteId !== challenge.signerSiteId
  )
    return deny(403, 'FORBIDDEN')
  if (prior && request.decisionId === command.decisionId) {
    return canonical(request) === canonical(command)
      ? { status: 201, body: ex.Receipt.value, writes: 0 }
      : deny(409, 'ID_REUSE')
  }
  if (op.version !== request.expectedVersion)
    return {
      status: 409,
      body: {
        code: 'VERSION_CONFLICT',
        expectedVersion: request.expectedVersion,
        currentVersion: op.version,
      },
      writes: 0,
    }
  if (!op.passed && request.decision === 'approve') return deny(422, 'CHECK_FAILED')
  if (
    op.consumed ||
    Date.parse(op.now) >= Date.parse(challenge.expiresAt) ||
    request.challengeId !== challenge.challengeId ||
    request.decisionId !== challenge.decisionId ||
    request.importId !== challenge.importId ||
    request.expectedVersion !== challenge.version ||
    request.profile !== challenge.profile ||
    request.decision !== challenge.decision
  )
    return deny(422, 'CHALLENGE_INVALID')
  if (!op.proofAvailable) return deny(503, 'VERIFICATION_UNAVAILABLE')
  if (
    !op.proofVerified ||
    request.proofId !== command.proofId ||
    canonical(verifiedBinding) !== canonical(challenge)
  )
    return deny(422, 'PROOF_INVALID')
  const { expiresAt, ...fields } = challenge
  expect(expiresAt).toMatch(/Z$/)
  return { status: 201, body: { ...fields, proofId: request.proofId }, writes: 1 }
}
describe('G15 · synthetic release boundary', () => {
  it('links the operator binding to the checked version, decision, proof and immutable export', () => {
    const api = spec.paths['/v1/tenants/{tenantId}/projects/{projectId}/releases'].post
    expect(api['x-idempotency'].key).toEqual(['tenantId', 'projectId', 'decisionId'])
    expect([...api['x-decision-binding']].sort()).toEqual(Object.keys(challenge).sort())
    expect(challenge).toMatchObject({
      ...scope,
      importId: ex.Checked.value.importId,
      version: ex.Checked.value.version,
      decisionId: command.decisionId,
      role: 'calibration-pilot',
    })
    expect(command).toMatchObject(ex.ChallengeRequest.value)
    expect(expectedDecision(operator, command, challenge)).toEqual({
      status: 201,
      body: ex.Receipt.value,
      writes: 1,
    })
    expect(ex.Export.value).toMatchObject(ex.Receipt.value)
    expect(ex.Export.value).toMatchObject(ex.Imported.value)
    expect(
      validator('Receipt').safeParse({ ...ex.Receipt.value, decision: 'reject' }).success,
    ).toBe(true)
    expect(validator('Export').safeParse({ ...ex.Export.value, decision: 'reject' }).success).toBe(
      false,
    )
    expect(validator('Release').safeParse({ ...command, profile: 'hsm' }).success).toBe(true)
    for (const patch of [
      { actorId: 'admin' },
      { role: 'pilot' },
      { profile: 'password' },
      { verified: true },
    ])
      expect(validator('Release').safeParse({ ...command, ...patch }).success).toBe(false)
  })
  it('rejects a proof for any other binding, even if the login and proof were otherwise valid', () => {
    for (const field of Object.keys(challenge) as (keyof Binding)[]) {
      const value = challenge[field]
      const other = { ...challenge, [field]: typeof value === 'number' ? value + 1 : value + 'x' }
      expect(expectedDecision(operator, command, other), field).toEqual(deny(422, 'PROOF_INVALID'))
    }
    for (const request of [
      { ...command, profile: 'hsm' },
      { ...command, decision: 'reject' },
      { ...command, importId: 'another' },
    ])
      expect(expectedDecision(operator, request, challenge)).toEqual(deny(422, 'CHALLENGE_INVALID'))
    expect(expectedDecision({ ...operator, version: 9 }, command, challenge)).toEqual({
      status: 409,
      body: { code: 'VERSION_CONFLICT', expectedVersion: 8, currentVersion: 9 },
      writes: 0,
    })
  })
  it.each([
    [{ authorId: 'pilot-02' }, 403, 'FORBIDDEN'],
    [{ actorId: graz.actorId }, 403, 'FORBIDDEN'],
    [{ tenantId: 'tenant-beta' }, 403, 'FORBIDDEN'],
    [{ projectId: 'other' }, 403, 'FORBIDDEN'],
    [{ role: 'engineer' }, 403, 'FORBIDDEN'],
    [{ authorized: false }, 403, 'FORBIDDEN'],
    [{ authenticated: false }, 401, 'UNAUTHENTICATED'],
    [{ proofVerified: false }, 422, 'PROOF_INVALID'],
    [{ passed: false }, 422, 'CHECK_FAILED'],
    [{ identityAvailable: false }, 503, 'VERIFICATION_UNAVAILABLE'],
    [{ proofAvailable: false }, 503, 'VERIFICATION_UNAVAILABLE'],
    [{ consumed: true }, 422, 'CHALLENGE_INVALID'],
    [{ now: challenge.expiresAt }, 422, 'CHALLENGE_INVALID'],
  ] as const)('prevents a release for %j', (patch, status, code) => {
    const actual = expectedDecision({ ...operator, ...patch }, command, challenge)
    expect(actual).toEqual(deny(status, code))
    const error = Object.values(spec.components.responses).find(
      (r) => r['x-status'] === status && r !== spec.components.responses.Artifact,
    )!
    const schema = error.content['application/json'].schema.$ref.split('/').at(-1) as SchemaName
    expect(validator(schema).parse(actual.body)).toEqual(actual.body)
  })
  it('distinguishes receipt retrieval from a second use of a challenge', () => {
    const used = { ...operator, consumed: true }
    expect(expectedDecision(used, command, challenge, true)).toEqual({
      status: 201,
      body: ex.Receipt.value,
      writes: 0,
    })
    expect(
      expectedDecision(used, { ...command, decisionId: 'release-043' }, challenge, true),
    ).toEqual(deny(422, 'CHALLENGE_INVALID'))
    expect(expectedDecision(used, { ...command, proofId: 'proof-043' }, challenge, true)).toEqual(
      deny(409, 'ID_REUSE'),
    )
    expect(expectedDecision({ ...used, authorized: false }, command, challenge, true)).toEqual(
      deny(403, 'FORBIDDEN'),
    )
  })
})

import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import replies from '../examples/e6/orion-responses.json'
import snapshots from '../examples/e6/orion-recovery.json'
import { checkSequence } from '../contracts/e6/conformance'
import { checkRecovery, readRecovery, type RecoveryDocument } from '../contracts/e6/recovery'

const copy = (): RecoveryDocument => structuredClone(snapshots)
const project = (states: RecoveryDocument, phase = 1, tenant = 0) =>
  states.checkpoints[phase]!.projects[tenant]!
type Project = ReturnType<typeof project>
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value))

// Change one scalar at a time, or remove or duplicate a single list entry.
// Keep every other field intact, including all of the valid API responses.
function* alteredStates(value: unknown): Generator<unknown> {
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      yield value.toSpliced(index, 1)
      yield value.toSpliced(index, 0, item)
      for (const changed of alteredStates(item)) yield value.with(index, changed)
    }
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      for (const changed of alteredStates(item)) yield { ...value, [key]: changed }
    }
  } else if (typeof value === 'number') yield value + 1
  else if (typeof value === 'string')
    yield value.length === 64 ? '0'.repeat(64) : value + '-changed'
  else throw Error('Extend the field mutation test for this value type')
}

describe('P4.25 · reconcile independent recovery observations', () => {
  it('accepts a restored release, a receipt retry and an import retry after a new booking', async () => {
    const states = copy()
    expect(states.checkpoints.map((c) => [c.phase, c.afterStep])).toEqual([
      ['before', 9],
      ['restored', 9],
      ['retried', 11],
      ['final', 18],
    ])
    expect(states.checkpoints.map((c) => c.projects.map((p) => p.version))).toEqual([
      [8, 3],
      [8, 3],
      [8, 3],
      [9, 3],
    ])
    expect(project(states, 3).imports.map((r) => r.importId)).toEqual(['imp-041', 'imp-043'])
    expect(project(states, 3).decisions).toEqual(project(states, 0).decisions)
    expect(project(states, 3).conflicts).toEqual(project(states, 0).conflicts)
    expect(await checkRecovery(replies, states)).toEqual({
      ok: true,
      checked: 4,
      total: 4,
      responsesChecked: 18,
    })
  })

  it('accepts any order inside a checkpoint and does not mutate the supplied data', async () => {
    const states = copy()
    project(states, 3).imports.reverse()
    for (const point of states.checkpoints) point.projects.reverse()
    const original = structuredClone(states)
    expect((await readRecovery(bytes(replies), bytes(states))).ok).toBe(true)
    expect((await checkRecovery(replies, states)).ok).toBe(true)
    expect(states).toEqual(original)
  })

  const edits: [string, number, (scope: Project) => void, string, string][] = [
    ['restored import missing', 1, (p) => p.imports.pop(), 'MISSING_ENTRY', 'imports'],
    [
      'import written twice',
      3,
      (p) => p.imports.push({ ...p.imports[0]! }),
      'DUPLICATE',
      'imports',
    ],
    [
      'new import on restore',
      1,
      (p) => p.imports.push({ ...p.imports[0]!, importId: 'imp-099' }),
      'EXTRA_ENTRY',
      'imports',
    ],
    ['acknowledged version rolled back', 1, (p) => (p.version = 7), 'ROLLBACK', 'version'],
    ['unexplained advance', 2, (p) => p.version++, 'ADVANCE', 'version'],
    ['lost final booking', 3, (p) => p.imports.pop(), 'MISSING_ENTRY', 'imports'],
    [
      'newer import referred to by receipt',
      3,
      (p) => (p.decisions[0]!.importId = 'imp-043'),
      'BINDING',
      'importId',
    ],
    [
      'changed persisted outcome',
      1,
      (p) => (p.imports[0]!.replySha256 = 'f'.repeat(64)),
      'BINDING',
      'replySha256',
    ],
    ['lost release', 1, (p) => (p.decisions = []), 'MISSING_ENTRY', 'decisions'],
    [
      'decision counted twice',
      2,
      (p) => p.decisions.push({ ...p.decisions[0]! }),
      'DUPLICATE',
      'decisions',
    ],
    [
      'spent challenge used for another release',
      2,
      (p) => p.decisions.push({ ...p.decisions[0]!, decisionId: 'release-043' }),
      'CHALLENGE_REUSE',
      'challengeId',
    ],
    ['lost consumption marker', 1, (p) => (p.consumed = []), 'MISSING_ENTRY', 'consumed'],
    [
      'two consumption markers',
      2,
      (p) => p.consumed.push({ ...p.consumed[0]! }),
      'CHALLENGE_REUSE',
      'challengeId',
    ],
    [
      'marker assigned to a different decision',
      1,
      (p) => (p.consumed[0]!.decisionId = 'release-043'),
      'BINDING',
      'decisionId',
    ],
    [
      'substituted release proof',
      1,
      (p) => (p.decisions[0]!.proofId = 'other-proof'),
      'BINDING',
      'proofId',
    ],
    ['lost offline result', 1, (p) => (p.conflicts = []), 'MISSING_ENTRY', 'conflicts'],
    [
      'rewritten historic conflict',
      3,
      (p) => (p.conflicts[0]!.currentVersion = 9),
      'BINDING',
      'currentVersion',
    ],
    [
      'denied import also recorded as a success',
      3,
      (p) => p.imports.push({ ...p.imports[0]!, importId: 'imp-042' }),
      'DUPLICATE',
      'imports',
    ],
  ]
  it.each(edits)('%s while the entire API transcript passes', async (_, idx, edit, code, field) => {
    const states = copy()
    edit(project(states, idx))
    expect(checkSequence(replies).ok).toBe(true)
    expect(await checkRecovery(replies, states)).toMatchObject({
      ok: false,
      checked: idx,
      responsesChecked: 18,
      issue: { phase: states.checkpoints[idx]!.phase, code, field, tenantId: 'tenant-orion' },
    })
  })

  it('binds every stored outcome to the original reply, including failures and both tenants', async () => {
    let checked = 0
    for (const [index, point] of snapshots.checkpoints.entries()) {
      for (const [tenant, scope] of point.projects.entries()) {
        for (const group of ['imports', 'conflicts', 'decisions'] as const) {
          for (let row = 0; row < scope[group].length; row++) {
            const states = copy()
            project(states, index, tenant)[group][row]!.replySha256 = '0'.repeat(64)
            expect(await checkRecovery(replies, states)).toMatchObject({
              ok: false,
              checked: index,
              issue: {
                code: 'BINDING',
                field: 'replySha256',
                phase: point.phase,
                tenantId: scope.tenantId,
              },
            })
            checked++
          }
        }
      }
    }
    expect(checked).toBe(17)
  })

  it('locates every one-field change, missing entry and duplicate at the affected checkpoint', async () => {
    const transcript = bytes(replies)
    let checked = 0
    for (const [index, point] of snapshots.checkpoints.entries()) {
      for (const mutation of alteredStates(point)) {
        const checkpoints = snapshots.checkpoints.map((c, i) => (i === index ? mutation : c))
        const result = await readRecovery(transcript, bytes({ ...snapshots, checkpoints }))
        expect(result).toMatchObject({ ok: false, checked: index, issue: { phase: point.phase } })
        checked++
      }
    }
    expect(checked).toBe(165)
  }, 20000)

  it('rejects matching omissions before and after the outage even if the snapshots agree', async () => {
    const states = copy()
    for (const c of states.checkpoints) c.projects[0]!.decisions = []
    expect(await checkRecovery(replies, states)).toMatchObject({
      checked: 0,
      issue: { code: 'MISSING_ENTRY', phase: 'before' },
    })
  })
  it('checks Lyra separately, despite equal project and import identifiers', async () => {
    const states = copy()
    project(states, 1, 1).imports = structuredClone(project(states).imports)
    expect(await checkRecovery(replies, states)).toMatchObject({
      issue: { code: 'BINDING', tenantId: 'tenant-lyra' },
    })
    project(states, 1, 1).version = 2
    expect(await checkRecovery(replies, states)).toMatchObject({
      issue: { code: 'ROLLBACK', tenantId: 'tenant-lyra' },
    })
  })
  it('rejects duplicated, missing and substituted scopes', async () => {
    for (const kind of ['duplicate', 'missing', 'other', 'project']) {
      const states = copy()
      const groups = states.checkpoints[1]!.projects
      if (kind === 'duplicate') groups.push(groups[0]!)
      if (kind === 'missing') groups.shift()
      if (kind === 'other') groups[1]!.tenantId = 'tenant-other'
      if (kind === 'project') groups[1]!.projectId = 'other'
      expect(await checkRecovery(replies, states)).toMatchObject({
        checked: 1,
        issue: { code: 'SCOPE', phase: 'restored' },
      })
    }
  })
  it('stops at the earliest state error even if repaired later', async () => {
    const states = copy()
    project(states).version = 7
    project(states, 2).decisions = []
    expect(await checkRecovery(replies, states)).toMatchObject({
      checked: 1,
      issue: { code: 'ROLLBACK' },
    })
  })
  it('requires all four observations in order at the prescribed cuts', async () => {
    for (const kind of ['omit', 'insert', 'swap', 'shift']) {
      const states = copy()
      const c = states.checkpoints
      if (kind === 'omit') c.pop()
      if (kind === 'insert') c.push(c[3]!)
      if (kind === 'swap') [c[0], c[1]] = [c[1]!, c[0]!]
      if (kind === 'shift') c[1]!.afterStep++
      expect(await checkRecovery(replies, states)).toMatchObject({
        ok: false,
        issue: { code: 'ORDER' },
      })
    }
  })
})

describe('Recovery input boundaries', () => {
  it.each([
    [9, 'proofId', 'swapped'],
    [12, 'version', 9],
    [13, 'currentVersion', 9],
    [14, 'version', 8],
  ] as const)(
    'checks retry at step index %d before trusting the snapshots',
    async (index, field, value) => {
      const trace = structuredClone(replies)
      Object.assign(trace.responses[index]!.body, { [field]: value })
      expect(await checkRecovery(trace, copy())).toMatchObject({
        ok: false,
        checked: 0,
        responsesChecked: index,
        issue: { phase: 'responses', code: 'REPLAY', field },
      })
    },
  )
  it('does not trust a receipt from a different, individually valid run', async () => {
    const trace = structuredClone(replies)
    for (const row of trace.responses)
      if ('challengeId' in row.body) row.body.challengeId = 'issued-anew'
    expect(checkSequence(trace).ok).toBe(true)
    expect(await checkRecovery(trace, copy())).toMatchObject({
      ok: false,
      issue: { phase: 'before', code: 'BINDING' },
    })
  })
  it('rejects incorrect envelopes, unknown claims and invalid row types', async () => {
    for (const bad of [
      { ...copy(), format: 'other' },
      { ...copy(), scenario: 'other' },
      { ...copy(), contractVersion: '2.0.0' },
      { ...copy(), override: true },
      null,
    ]) {
      expect(await checkRecovery(replies, bad)).toMatchObject({ issue: { code: 'INPUT' } })
    }
    const states = copy()
    Object.assign(project(states), { version: '8' })
    expect(await checkRecovery(replies, states)).toMatchObject({
      checked: 1,
      issue: { code: 'SCHEMA' },
    })
  })
  it('refuses duplicate JSON keys, invalid UTF-8 and oversize inputs on either side', async () => {
    for (const data of [
      new Uint8Array([0xff]),
      new Uint8Array(262145),
      new TextEncoder().encode('{"one":1,"o\\u006ee":1}'),
    ]) {
      for (const report of [
        await readRecovery(data, bytes(snapshots)),
        await readRecovery(bytes(replies), data),
      ]) {
        expect(report).toMatchObject({ ok: false, issue: { code: 'INPUT' } })
      }
    }
  })
  it('uses separate CLI exits for success, bad input and mismatch without echoing private data', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-recovery-'))
    try {
      const path = join(dir, 'private-states.json')
      const states = copy()
      project(states).decisions[0]!.proofId = 'private-proof'
      for (const [data, exit] of [
        [snapshots, 0],
        [{}, 1],
        [states, 2],
      ] as const) {
        writeFileSync(path, JSON.stringify(data))
        const cli = spawnSync(
          process.execPath,
          ['scripts/check-conformance.mjs', '--recovery', 'examples/e6/orion-responses.json', path],
          { encoding: 'utf8' },
        )
        expect(cli.status, cli.stderr).toBe(exit)
        expect(cli.stdout.trim().split('\n')).toHaveLength(1)
        expect(cli.stdout + cli.stderr).not.toMatch(
          /private-states|private-proof|engineer-01|proof-042/,
        )
        expect(JSON.parse(cli.stdout)).toMatchObject({ version: 1, ok: exit === 0 })
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 20000)
})

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import { canonical, sha } from '../src/digest'
import {
  deck,
  runSchema,
  tasksFor,
  vehicles,
  submit,
  submissionSchema,
  parseSubmission,
  type Entry,
  type Submission,
  type Team,
} from '../contracts/e7/pilot-cases'
import { evaluatePilot, verifyDesign, readPilot, median } from '../contracts/e7/pilot-review'
import answers from '../contracts/e7/pilot-key.json'
import schema from '../contracts/e7/pilot-submission.schema.json'

const filename = (team: Team) => 'examples/e7/pilot-' + team + '.json'
const bytes = (team: Team) => readFileSync(filename(team))
const sample = (team: Team): Submission => JSON.parse(bytes(team).toString())
const encode = (value: unknown) => Buffer.from(JSON.stringify(value))
const teams = ['north', 'south'] as const
const key = new Map(answers.map((row) => [row.id, row]))
async function changed(edit: (rows: Entry[]) => void) {
  const rows = sample('north').entries
  edit(rows)
  return submit('north', 'DEMO-30', rows)
}
async function invalid(edit: (s: Submission) => void) {
  const doc = sample('north')
  edit(doc)
  const out = await readPilot(encode(doc), bytes('south'))
  expect(out.ok).toBe(false)
  expect(out).not.toHaveProperty('results')
  expect(out).not.toHaveProperty('comparison')
}
describe('P4.30 · six pilot pairs and a balanced crossover', () => {
  it('starts from twelve neutral, distinct tasks without labels or verdicts', async () => {
    expect(new Set(deck.tasks.map((t) => t.id)).size).toBe(12)
    for (const t of deck.tasks) {
      expect(t.id).toMatch(/^K-[0-9]{3}$/)
      expect(JSON.stringify(t)).not.toMatch(
        /answer|expected|correct|pair|control|counter|verdict|reason|REVOKED|BUILD|pass|issue/i,
      )
    }
    expect(await verifyDesign(deck)).toEqual(answers)
    expect([...key.keys()].sort()).toEqual(deck.tasks.map((t) => t.id).sort())
  })
  it('has six independent controls, each with just one changed fact', () => {
    const negative = answers.filter((x) => x.decision === 'stop')
    expect(negative.map((x) => x.reason).sort()).toEqual([
      'axes',
      'import',
      'project',
      'raw',
      'revoked',
      'software',
    ])
    const orders = new Set(deck.tasks.map((x) => x.orderId))
    expect(orders.size).toBe(6)
    for (const order of orders) {
      const rows = deck.tasks.filter((x) => x.orderId === order)
      expect(rows).toHaveLength(2)
      const [a, b] = rows
      expect([key.get(a!.id)!.decision, key.get(b!.id)!.decision].sort()).toEqual([
        'accept',
        'stop',
      ])
      const facts = ({ id: _, delivery, withdrawnAt, ...fixed }: (typeof deck.tasks)[number]) => ({
        fixed,
        observed: { ...delivery, withdrawnAt },
      })
      const x = facts(a!),
        y = facts(b!)
      expect(x.fixed).toEqual(y.fixed)
      expect(
        Object.keys(x.observed).filter(
          (k) =>
            canonical(x.observed[k as keyof typeof x.observed]) !==
            canonical(y.observed[k as keyof typeof y.observed]),
        ),
      ).toHaveLength(1)
    }
  })
  it('matches the independent key for both stands, mixed vehicle sets and the exact excluded complement', () => {
    expect(new Set(answers.map((x) => x.stand))).toEqual(new Set(['Serie_01', 'Winter_02']))
    expect(new Set(answers.map((x) => x.vehicles.join(''))).size).toBeGreaterThan(2)
    for (const t of deck.tasks) {
      const answer = key.get(t.id)!
      expect(
        t.fleet
          .filter((v) => v.revision === t.revision && v.reportId === t.reportId)
          .map((v) => v.vehicle)
          .sort(),
      ).toEqual(answer.vehicles)
      expect(
        t.fleet
          .filter((v) => !answer.vehicles.includes(v.vehicle))
          .every((v) => v.stand !== answer.stand),
      ).toBe(true)
    }
  })
  it('assigns opposite methods for every task with three controls and three counterexamples per method', () => {
    const n = tasksFor('north'),
      s = tasksFor('south')
    for (const seq of [n, s]) {
      expect(new Set(seq.map((x) => x.id)).size).toBe(12)
      for (const method of ['baseline', 'solve']) {
        const half = seq.filter((x) => x.method === method)
        expect(half).toHaveLength(6)
        expect(half.filter((x) => key.get(x.id)!.decision === 'accept')).toHaveLength(3)
      }
      for (let i = 1; i < seq.length; i++)
        expect(seq[i]!.task.orderId).not.toBe(seq[i - 1]!.task.orderId)
    }
    n.forEach((v, i) => {
      expect(s[i]!.id).not.toBe(v.id)
      expect(s.find((w) => w.id === v.id)!.method).not.toBe(v.method)
    })
  })
  const edits: [string, (d: typeof deck) => void][] = [
    ['missing control', (d) => d.tasks.pop()],
    ['duplicate', (d) => (d.tasks[1]!.id = d.tasks[0]!.id)],
    ['visible key', (d) => Object.assign(d.tasks[0]!, { answer: 'accept' })],
    [
      'unbalanced allocation',
      (d) =>
        (d.schedule.north[0]!.method =
          d.schedule.north[0]!.method === 'solve' ? 'baseline' : 'solve'),
    ],
    ['hidden second fault', (d) => (d.tasks[1]!.delivery.software = 'ECM-SW-90')],
    ['relabelled evidence', (d) => (d.tasks[0]!.fleet[1]!.revision = 'other')],
  ]
  it.each(edits)('refuses a changed protocol with %s', async (_, edit) => {
    const copy = structuredClone(deck)
    edit(copy)
    expect(await verifyDesign(copy)).toBeNull()
  })
  it('regenerates the two sealed examples and the public input schema', async () => {
    expect(z.toJSONSchema(submissionSchema)).toEqual(schema)
    for (const team of teams) {
      const d = sample(team)
      expect(d.deckSha256).toBe(await sha(canonical(deck)))
      expect(await submit(team, 'DEMO-30', d.entries)).toEqual(d)
      expect(await parseSubmission(bytes(team))).toEqual(d)
      expect(bytes(team).toString()).not.toMatch(/"expected"|"correct"|"score"|"comparison"/)
    }
  })
  it('only resumes an ordered prefix of this team and preserves earlier aborts', () => {
    const { team, trial, entries, deckSha256 } = sample('south')
    entries[0]!.response = { kind: 'abort', cause: 'missing' }
    const progress = { team, trial, entries: entries.slice(0, 4), deckSha256, openedAt: 123 }
    expect(runSchema.parse(progress)).toEqual(progress)
    expect(runSchema.safeParse({ ...progress, entries: entries.slice(1, 4) }).success).toBe(false)
    expect(runSchema.safeParse({ ...progress, team: 'north' }).success).toBe(false)
    expect(runSchema.safeParse({ ...progress, entries }).success).toBe(false)
  })
  it('scores all 24 decisions, accounting for time and effort by method in either file order', async () => {
    const result = await readPilot(bytes('north'), bytes('south'))
    expect(result).toEqual(await readPilot(bytes('south'), bytes('north')))
    expect(result).toMatchObject({
      ok: true,
      purpose: 'training-only',
      correct: 24,
      aborted: 0,
      falseAccepts: 0,
      comparison: {
        baselineMedianMs: 100000,
        solveMedianMs: 70000,
        savingPercent: 30,
        meetsTarget: true,
      },
    })
    if (!('results' in result)) throw Error('missing results')
    expect(result.results).toHaveLength(24)
    expect(result.byMethod.baseline).toMatchObject({
      count: 12,
      manual: 24,
      questions: 12,
      waitSeconds: 60,
      setupSeconds: 36,
    })
    expect(result.byMethod.solve).toMatchObject({ count: 12, manual: 12 })
    expect(result.results.every((x) => x.correct)).toBe(true)
    expect(median([102, 100, 2, 1])).toBe(51)
  })
  it('does not round a missed time target into a success or ignore extra manual transfers', async () => {
    for (const edit of [(r: Entry) => (r.elapsedMs += 100), (r: Entry) => (r.manual += 5)]) {
      const n = await changed((rows) => rows.filter((x) => x.method === 'solve').forEach(edit))
      const result = await evaluatePilot(n, sample('south'))
      expect(result).toMatchObject({ ok: true, comparison: { meetsTarget: false } })
    }
  })
  for (const [name, edit] of [
    [
      'wrong stand',
      (r) => {
        if (r.response.kind === 'decision')
          r.response.stand = r.response.stand === 'Serie_01' ? 'Winter_02' : 'Serie_01'
      },
    ],
    [
      'extra or missing vehicles',
      (r) => {
        if (r.response.kind === 'decision') r.response.vehicles = ['A', 'B', 'C']
      },
    ],
    [
      'wrong reason',
      (r) => {
        if (r.response.kind === 'decision')
          r.response.reason = r.response.reason === 'raw' ? 'axes' : 'raw'
      },
    ],
    [
      'blanket rejection',
      (r) => {
        if (r.response.kind === 'decision') {
          r.response.decision = 'stop'
          r.response.reason = 'software'
        }
      },
    ],
  ] as [string, (r: Entry) => void][]) {
    it('withholds time comparisons for ' + name, async () => {
      const n = await changed((rows) =>
        edit(rows.find((x) => key.get(x.id)!.decision === 'accept')!),
      )
      const result = await evaluatePilot(n, sample('south'))
      expect(result).toMatchObject({ ok: false, correct: 23 })
      expect(result).not.toHaveProperty('comparison')
    })
  }
  it('counts false confirmations and retains aborted work including elapsed time and cause', async () => {
    const n = await changed((rows) => {
      const bad = rows.find((x) => key.get(x.id)!.decision === 'stop')!
      if (bad.response.kind === 'decision') {
        bad.response.decision = 'accept'
        bad.response.reason = 'none'
      }
      rows.find((x) => key.get(x.id)!.decision === 'accept')!.response = {
        kind: 'abort',
        cause: 'missing',
      }
    })
    const result = await evaluatePilot(n, sample('south'))
    expect(result).toMatchObject({ ok: false, correct: 22, aborted: 1, falseAccepts: 1 })
    if (!('results' in result)) throw Error('missing results')
    expect(result.results).toHaveLength(24)
    const aborted = result.results.find((r) => r.entry.response.kind === 'abort')!
    expect(aborted.entry.response).toEqual({ kind: 'abort', cause: 'missing' })
    expect(aborted.entry.elapsedMs).toBeGreaterThan(0)
    expect(result).not.toHaveProperty('comparison')
  })
  it('accepts a vehicle set in arbitrary order but never with duplicates', async () => {
    const n = await changed((rows) =>
      rows.forEach((x) => {
        if (x.response.kind === 'decision') x.response.vehicles.reverse()
      }),
    )
    expect(await evaluatePilot(n, sample('south'))).toMatchObject({ ok: true })
    await invalid((d) => {
      const r = d.entries[0]!.response
      if (r.kind === 'decision') r.vehicles = ['A', 'A']
    })
  })
  it('isolates a single fault at every position in both teams without dropping the other rows', async () => {
    for (const team of teams) {
      const partner = sample(team === 'north' ? 'south' : 'north')
      for (const [index, original] of sample(team).entries.entries()) {
        const answer = original.response
        if (answer.kind !== 'decision') throw Error('expected a completed sample')
        const falseAccept = answer.decision === 'stop'
        const changes: Entry['response'][] = [
          { kind: 'abort', cause: 'missing' },
          { ...answer, stand: answer.stand === 'Serie_01' ? 'Winter_02' : 'Serie_01' },
          { ...answer, vehicles: vehicles.filter((v) => !answer.vehicles.includes(v)) },
          { ...answer, reason: answer.reason === 'revoked' ? 'raw' : 'revoked' },
          falseAccept
            ? { ...answer, decision: 'accept', reason: 'none' }
            : { ...answer, decision: 'stop', reason: 'project' },
        ]
        for (const response of changes) {
          const { entries, trial } = sample(team)
          entries[index]!.response = response
          const doc = await submit(team, trial, entries)
          const result = await evaluatePilot(doc, partner)
          expect(result).not.toHaveProperty('comparison')
          if (!('results' in result)) throw Error('lost trial')
          expect(result.results).toHaveLength(24)
          expect(result.correct).toBe(23)
          expect(result.aborted).toBe(Number(response.kind === 'abort'))
          expect(result.falseAccepts).toBe(
            Number(falseAccept && response.kind === 'decision' && response.decision === 'accept'),
          )
          expect(result.results.filter((r) => !r.correct)).toMatchObject([
            { team, entry: entries[index] },
          ])
        }
        const partial = sample(team)
        partial.entries.splice(index, 1)
        expect(await evaluatePilot(partial, partner)).not.toHaveProperty('results')
      }
    }
  })
  it('refuses resealed incomplete, reordered, wrong-method, duplicate and foreign records', async () => {
    for (const edit of [
      (r: Entry[]) => r.pop(),
      (r: Entry[]) => r.reverse(),
      (r: Entry[]) => (r[1] = r[0]!),
      (r: Entry[]) => (r[0]!.method = r[0]!.method === 'solve' ? 'baseline' : 'solve'),
      (r: Entry[]) => (r[0]!.id = 'K-000'),
    ])
      await expect(changed(edit)).rejects.toThrow()
  })
  it('will not reveal results for the same team or mixed trial codes', async () => {
    const north = sample('north')
    for (const other of [north, await submit('south', 'OTHER', sample('south').entries)]) {
      const out = await evaluatePilot(north, other)
      expect(out.ok).toBe(false)
      expect(out).not.toHaveProperty('results')
    }
  })
  const invalidInputs: [string, (s: Submission) => void][] = [
    ['entry omitted', (d) => d.entries.pop()],
    ['elapsed time', (d) => (d.entries[0]!.elapsedMs = 0)],
    ['impossible wait', (d) => (d.entries[0]!.waitSeconds = 50000)],
    ['negative count', (d) => (d.entries[0]!.manual = -1)],
    ['changed time after submission', (d) => d.entries[0]!.elapsedMs++],
    ['wrong deck', (d) => (d.deckSha256 = '0'.repeat(64))],
    ['forged solution', (d) => Object.assign(d.entries[0]!, { correct: true })],
    ['missing response', (d) => Object.assign(d.entries[0]!, { response: null })],
  ]
  it.each(invalidInputs)('rejects %s before grading', async (_, edit) => invalid(edit))
  it('rejects ambiguous, invalid, oversized or rounded JSON', async () => {
    for (const b of [
      Buffer.of(0xff),
      Buffer.alloc(262145),
      Buffer.from('{"id":2,"id":2}'),
      Buffer.from('{"x":1.0000000000000001}'),
    ]) {
      expect(await readPilot(b, bytes('south'))).toMatchObject({
        ok: false,
        issue: { code: 'INPUT' },
      })
    }
  })
  it('replays the sample from the CLI and rejects a repeated team or missing input', () => {
    for (const [status, args] of [
      [0, [filename('north'), filename('south')]],
      [2, [filename('north'), filename('north')]],
      [1, [filename('north')]],
    ] as const) {
      const run = spawnSync(process.execPath, ['scripts/check-pilot.mjs', ...args], {
        encoding: 'utf8',
      })
      expect(run.status, run.stdout + run.stderr).toBe(status)
      expect(JSON.parse(run.stdout).ok).toBe(status === 0)
    }
  }, 30000)
})

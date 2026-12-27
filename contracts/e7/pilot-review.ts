import { canonical, sha } from '../../src/digest'
import { decodeDocument } from '../json'
import {
  deck,
  deckSchema,
  deckSha256,
  validateSubmission,
  vehicles,
  type reasons,
  type Task,
  type Team,
  type Entry,
} from './pilot-cases'
export { maxBytes } from '../json'

// Only the supervisor's reference digest ships with the grader. The answer file
// and completed examples are separate from the participant application.
const keySha256 = '0141bc5199a650d37c28aa46eec7e3f8edc3fd0a8c7b97e8e0a09164ba9973db'
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)
function derive(t: Task) {
  const a = t.record,
    b = t.delivery
  const scope = t.fleet.filter((v) => v.revision === t.revision && v.reportId === t.reportId)
  if (
    !scope.length ||
    !same(t.fleet.map((v) => v.vehicle).sort(), vehicles) ||
    !t.fleet.every((v) => scope.includes(v) === (v.stand === scope[0]!.stand))
  )
    return null
  const problems: (typeof reasons)[number][] = []
  if (a.software !== b.software || a.rxswin !== b.rxswin) problems.push('software' as const)
  if (a.importId !== b.importId || a.version !== b.version) problems.push('import' as const)
  if (a.project !== b.project) problems.push('project' as const)
  if (!same(a.axes, b.axes)) problems.push('axes' as const)
  if (a.modeRaw !== b.modeRaw) problems.push('raw' as const)
  if (t.withdrawnAt <= t.asOf) problems.push('revoked' as const)
  if (a.modeLabel !== b.modeLabel || a.rpm !== b.rpm || problems.length > 1) return null
  return {
    id: t.id,
    stand: scope[0]!.stand,
    vehicles: scope.map((v) => v.vehicle).sort(),
    decision: problems.length ? ('stop' as const) : ('accept' as const),
    reason: problems[0] ?? ('none' as const),
  }
}

export async function verifyDesign(input: unknown) {
  const parsed = deckSchema.safeParse(input)
  if (!parsed.success) return null
  const d = parsed.data
  if ((await sha(canonical(d))) !== deckSha256) return null
  const key = []
  for (const task of d.tasks) {
    const row = derive(task)
    if (!row) return null
    key.push(row)
  }
  if ((await sha(canonical(key))) !== keySha256) return null
  return key
}

export function median(values: number[]) {
  if (!values.length) throw Error('EMPTY')
  const sorted = values.toSorted((a, b) => a - b)
  const i = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[i]! : (sorted[i - 1]! + sorted[i]!) / 2
}
const purpose = 'training-only' as const
function invalid(code: 'INPUT' | 'PROTOCOL' | 'TEAM' | 'TRIAL') {
  return { purpose, ok: false as const, issue: { code } }
}
export async function evaluatePilot(left: unknown, right: unknown) {
  const a = await validateSubmission(left),
    b = await validateSubmission(right)
  if (!a || !b) return invalid('INPUT')
  if (a.team === b.team) return invalid('TEAM')
  if (a.trial !== b.trial) return invalid('TRIAL')
  const key = await verifyDesign(deck)
  if (!key) return invalid('PROTOCOL')
  const expected = new Map(key.map((x) => [x.id, x]))
  function grade(team: Team, entry: Entry) {
    const answer = entry.response
    const goal = expected.get(entry.id)!
    const correct =
      answer.kind === 'decision' &&
      answer.reason === goal.reason &&
      answer.decision === goal.decision &&
      answer.stand === goal.stand &&
      same(answer.vehicles.toSorted(), goal.vehicles)
    const falseAccept =
      answer.kind === 'decision' && answer.decision === 'accept' && goal.decision === 'stop'
    return { team, entry, expected: goal, correct, falseAccept }
  }
  const [north, south] = a.team === 'north' ? ([a, b] as const) : ([b, a] as const)
  const results = [north, south].flatMap((s) => s.entries.map((e) => grade(s.team, e)))
  function tally(rows: typeof results) {
    function total(field: 'manual' | 'questions' | 'waitSeconds' | 'setupSeconds' | 'elapsedMs') {
      return rows.reduce((sum, r) => sum + r.entry[field], 0)
    }
    return {
      count: rows.length,
      correct: rows.filter((r) => r.correct).length,
      aborted: rows.filter((r) => r.entry.response.kind === 'abort').length,
      falseAccepts: rows.filter((r) => r.falseAccept).length,
      elapsedMs: total('elapsedMs'),
      manual: total('manual'),
      questions: total('questions'),
      waitSeconds: total('waitSeconds'),
      setupSeconds: total('setupSeconds'),
    }
  }
  const baseline = results.filter((r) => r.entry.method === 'baseline')
  const solve = results.filter((r) => r.entry.method === 'solve')
  const byMethod = { baseline: tally(baseline), solve: tally(solve) }
  const totals = tally(results)
  const summary = {
    purpose,
    trial: a.trial,
    deckSha256,
    submissions: { north: north.submissionSha256, south: south.submissionSha256 },
    ...totals,
    byMethod,
    byTeam: {
      north: tally(results.filter((r) => r.team === 'north')),
      south: tally(results.filter((r) => r.team === 'south')),
    },
    results,
  }
  // A complete but failed trial keeps every row and all effort. No speed claim survives.
  if (totals.correct !== 24)
    return { ...summary, ok: false as const, issue: { code: 'DECISIONS' as const } }
  const baselineMedianMs = median(baseline.map((r) => r.entry.elapsedMs))
  const solveMedianMs = median(solve.map((r) => r.entry.elapsedMs))
  const savingPercent = (100 * (baselineMedianMs - solveMedianMs)) / baselineMedianMs
  const meetsTarget =
    solveMedianMs * 10 <= baselineMedianMs * 7 && byMethod.solve.manual <= byMethod.baseline.manual
  return {
    ...summary,
    ok: true as const,
    comparison: { baselineMedianMs, solveMedianMs, savingPercent, meetsTarget },
  }
}

export async function readPilot(left: Uint8Array, right: Uint8Array) {
  const a = decodeDocument(left),
    b = decodeDocument(right)
  if (a.error || b.error) return invalid('INPUT')
  return evaluatePilot(a.value, b.value)
}
export type PilotReport = Awaited<ReturnType<typeof readPilot>>

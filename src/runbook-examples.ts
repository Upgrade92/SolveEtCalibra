import { sha } from './digest'
import { createPilotArchive } from '../contracts/e8/pilot-archive'
import { maxBytes, parseRunbook, readPilotRunbook } from '../contracts/e8/pilot-runbook'
import plan from '../contracts/e8/runbook-plan.json'
import reference from '../examples/e8/pilot-runbook.json?raw'
import form from '../examples/e8/pilot-handoff.json?raw'

export const cases = [
  'reference',
  'late',
  'stop',
  'owner',
  'time',
  'version',
  'evidence',
  'blocked',
] as const
export type RunbookCase = (typeof cases)[number]
export const encodeRunbook = (data: unknown) =>
  new TextEncoder().encode(JSON.stringify(data, null, 2) + '\n')
const original = parseRunbook(new TextEncoder().encode(reference))!
export const initialDelay = original.events[3]!.at - original.events[1]!.at
export const delayRange = { min: 60, max: 240 }
export function delayCase(seconds: number): 'late' | 'reference' {
  return seconds > plan.limits.escalateSeconds ? 'late' : 'reference'
}
export function selection(scenario: RunbookCase) {
  return { scenario, seconds: scenario === 'late' ? plan.limits.escalateSeconds + 1 : initialDelay }
}

async function example({ scenario, seconds }: ReturnType<typeof selection>) {
  const doc = structuredClone(original)
  const events = doc.events
  const failure = events[1]!.at
  switch (scenario) {
    case 'reference':
    case 'late':
      events[3]!.at = failure + seconds
      break
    case 'stop':
      events[2]!.at = failure + plan.limits.stopSeconds + 1
      break
    case 'owner':
      events[2]!.owner = null
      break
    case 'time':
      ;[events[2]!.at, events[3]!.at] = [events[3]!.at, events[2]!.at]
      break
    case 'version':
      events[4]!.version = plan.candidateVersion
      break
    case 'evidence':
      events[5]!.evidence = events[0]!.evidence
      break
    case 'blocked': {
      const open = JSON.parse(form)
      open.deviations[0].state = 'open'
      open.deviations[0].resolution = null
      const blocked = await createPilotArchive(encodeRunbook(open))
      doc.archive = new TextDecoder().decode(blocked)
      // Keep the blocked archive internally consistent. Its open finding alone must stop replay.
      const digest = await sha(blocked)
      for (const e of events) if (e.evidence) e.evidence.archiveSha256 = digest
      break
    }
  }
  return doc
}

// Never render or echo fields from an arbitrary file. Only accept byte-exact public exercises,
// including the bounded escalation control, before running the regular independent checks.
export type RunbookInput = ReturnType<typeof selection> | File
export async function rehearse(input: RunbookInput) {
  if (!('scenario' in input)) {
    if (!input.size || input.size > maxBytes) return null
    const bytes = new Uint8Array(await input.arrayBuffer())
    const log = parseRunbook(bytes)
    if (!log || log.events.length !== 6) return null
    const delay = log.events[3]!.at - log.events[1]!.at
    const choices = cases.slice(2).map(selection)
    if (delay >= delayRange.min && delay <= delayRange.max)
      choices.unshift({ scenario: delayCase(delay), seconds: delay })
    for (const choice of choices) {
      const doc = await example(choice)
      const expected = encodeRunbook(doc)
      if (expected.length === bytes.length && expected.every((v, i) => bytes[i] === v))
        return { ...choice, doc, bytes, report: await readPilotRunbook(bytes) }
    }
    return null
  }
  const doc = await example(input)
  const bytes = encodeRunbook(doc)
  return { ...input, doc, bytes, report: await readPilotRunbook(bytes) }
}
export type Rehearsal = NonNullable<Awaited<ReturnType<typeof rehearse>>>

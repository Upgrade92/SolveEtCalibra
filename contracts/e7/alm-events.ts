import { z } from 'zod'
import { canonical } from '../../src/digest'
import { decodeDocument } from '../json'
import { assets } from '../e6/orion-plan'
import schema from './alm-events.schema.json'
export { maxBytes } from '../json'

// Local test profile only. No delivery or event can define its own mapping,
// initial version, approval authority or evidence reference.
export const mapping = {
  jira: { itemId: 'GT-417', version: 40 },
  codebeamer: { itemId: 'CB-815', version: 7 },
} as const
const evidence = {
  importId: 'imp-041',
  version: 8,
  decisionId: 'release-042',
  proofId: 'proof-042',
  evidenceSha256: assets.evidenceSha256,
} as const
const states = ['open', 'in_review', 'verified'] as const
type Status = (typeof states)[number]
type Source = keyof typeof mapping
type State = { version: number; status: Status }
export type AlmEvent = {
  eventId: string
  source: string
  itemId: string
  tenantId: string
  projectId: string
  revision: string
  sourceVersion: number
  from: string
  to: string
  evidence: {
    importId: string
    version: number
    decisionId: string
    proofId: string
    evidenceSha256: string
  }
}
export type AlmDocument = { format: string; scenario: string; events: AlmEvent[] }
type IssueCode =
  | 'INPUT'
  | 'SCHEMA'
  | 'TENANT'
  | 'PROJECT'
  | 'REVISION'
  | 'EVIDENCE'
  | 'MAPPING'
  | 'ID_REUSE'
  | 'GAP'
  | 'STALE'
  | 'VERSION_REUSE'
  | 'TRANSITION'
  | 'INCOMPLETE'
type Issue = { code: IssueCode; field: string; index: number }
type Step = { effect: 'applied' | 'replay'; original: number; ack: State; current: State }
type Report = {
  ok: boolean
  total: number
  checked: number
  applied: number
  replays: number
  issue?: Issue
}
type Run = { report: Report; steps: Step[] }

// Check the envelope separately so the first invalid delivery can be located.
const { format, scenario, events } = schema.properties
const envelope = z.strictObject({
  format: z.literal(format.const),
  scenario: z.literal(scenario.const),
  events: z.array(z.unknown()).min(events.minItems).max(events.maxItems),
})
const eventSchema = z.fromJSONSchema(events.items as z.core.JSONSchema.JSONSchema)

export function checkAlm(value: unknown): Run {
  const input = envelope.safeParse(value)
  if (!input.success) return invalid('envelope')
  const rows = input.data.events
  const heads: Record<Source, State> = {
    jira: { version: mapping.jira.version, status: 'open' },
    codebeamer: { version: mapping.codebeamer.version, status: 'open' },
  }
  const seen = new Map<string, { content: string; original: number; ack: State }>()
  const steps: Step[] = []
  function finish(issue?: Issue): Run {
    const checked = steps.length
    return {
      report: {
        ok: !issue,
        total: rows.length,
        checked,
        applied: seen.size,
        replays: checked - seen.size,
        ...(issue ? { issue } : {}),
      },
      steps,
    }
  }
  const stop = (code: IssueCode, field: string) => finish({ index: steps.length + 1, code, field })
  for (const row of rows) {
    const parsed = eventSchema.safeParse(row)
    if (!parsed.success) return stop('SCHEMA', 'event')
    const event = parsed.data as AlmEvent
    if (event.tenantId !== 'tenant-orion') return stop('TENANT', 'tenantId')
    if (event.projectId !== 'orion-gt') return stop('PROJECT', 'projectId')
    if (!Object.hasOwn(mapping, event.source)) return stop('MAPPING', 'source')
    const source = event.source as Source
    if (event.itemId !== mapping[source].itemId) return stop('MAPPING', 'itemId')
    if (event.revision !== assets.revision) return stop('REVISION', 'revision')
    for (const key of Object.keys(evidence) as (keyof typeof evidence)[]) {
      if (event.evidence[key] !== evidence[key]) return stop('EVIDENCE', 'evidence.' + key)
    }

    // Only an exact replay can refer to an older version. A cached reply
    // acknowledges the original transition and never replaces the newer head.
    const current = heads[source]
    const content = canonical(event)
    const previous = seen.get(event.eventId)
    if (previous) {
      if (content !== previous.content) return stop('ID_REUSE', 'eventId')
      steps.push({ effect: 'replay', original: previous.original, ack: previous.ack, current })
      continue
    }
    if (event.sourceVersion < current.version) return stop('STALE', 'sourceVersion')
    if (event.sourceVersion === current.version) return stop('VERSION_REUSE', 'sourceVersion')
    if (event.sourceVersion !== current.version + 1) return stop('GAP', 'sourceVersion')
    if (event.from !== current.status) return stop('TRANSITION', 'from')
    const next = states[states.indexOf(current.status) + 1]
    if (!next || event.to !== next) return stop('TRANSITION', 'to')

    const ack = { version: event.sourceVersion, status: next }
    const original = steps.length + 1
    seen.set(event.eventId, { content, original, ack })
    heads[source] = ack
    steps.push({ effect: 'applied', original, ack, current: ack })
  }
  if (Object.values(heads).some((h) => h.status !== 'verified')) return stop('INCOMPLETE', 'events')
  return finish()
}
function invalid(field: string): Run {
  return {
    report: {
      ok: false,
      total: 0,
      checked: 0,
      applied: 0,
      replays: 0,
      issue: { code: 'INPUT', field, index: 1 },
    },
    steps: [],
  }
}
export function readAlm(bytes: Uint8Array): Report {
  const result = decodeDocument(bytes)
  return result.error ? invalid(result.error).report : checkAlm(result.value).report
}

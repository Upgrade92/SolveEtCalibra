import { z } from 'zod'
import { canonical, sha } from '../../src/digest'
import { decodeDocument } from '../json'
import tasks from './pilot-tasks.json'

export const vehicles = ['A', 'B', 'C'] as const
export const stands = ['Serie_01', 'Winter_02'] as const
export const causes = ['missing', 'technical', 'other'] as const
export const reasons = ['none', 'software', 'import', 'project', 'axes', 'raw', 'revoked'] as const
const id = z.string().regex(/^K-[0-9]{3}$/)
const method = z.enum(['baseline', 'solve'])
const team = z.enum(['north', 'south'])
const vehicle = z.enum(vehicles)
const stand = z.enum(stands)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const text = z.string().min(1).max(64)
const facts = z.strictObject({
  project: text,
  software: text,
  rxswin: text,
  importId: text,
  version: z.int().positive(),
  axes: z.tuple([text, text]),
  rpm: z.int(),
  modeRaw: z.int(),
  modeLabel: text,
})
const task = z.strictObject({
  id,
  orderId: text,
  asOf: z.iso.date(),
  withdrawnAt: z.iso.date(),
  reportId: text,
  revision: text,
  record: facts,
  delivery: facts,
  fleet: z.array(z.strictObject({ vehicle, stand, revision: text, reportId: text })).length(3),
})
const sequence = z.array(z.strictObject({ id, method })).length(12)
export const deckSchema = z.strictObject({
  profile: z.literal('orion-pilot/1'),
  tasks: z.array(task).length(12),
  schedule: z.strictObject({ north: sequence, south: sequence }),
})
export const deck = deckSchema.parse(tasks)
export const deckSha256 = 'ea91233a2ff7192fb4e4c6e8a4cb86286322f07c8e123a19c67be805c952a470'
export type Task = z.infer<typeof task>
export type Team = z.infer<typeof team>
export function tasksFor(team: Team) {
  return deck.schedule[team].map((assignment) => ({
    ...assignment,
    task: deck.tasks.find((row) => row.id === assignment.id)!,
  }))
}
export const decisionSchema = z.strictObject({
  kind: z.literal('decision'),
  stand,
  vehicles: z.array(vehicle).min(1).max(3),
  decision: z.enum(['accept', 'stop']),
  reason: z.enum(reasons),
})
const response = z.discriminatedUnion('kind', [
  decisionSchema,
  z.strictObject({ kind: z.literal('abort'), cause: z.enum(causes) }),
])
const count = z.int().min(0).max(9999)
export const trialCode = z.string().regex(/^[A-Z0-9][A-Z0-9_-]{2,23}$/)
export const entrySchema = z.strictObject({
  id,
  method,
  // Allow overnight sessions while keeping the sum of all 24 durations exact.
  elapsedMs: z
    .int()
    .min(1)
    .max(Math.floor(Number.MAX_SAFE_INTEGER / 24)),
  setupSeconds: z.int().min(0).max(86400),
  waitSeconds: z.int().min(0).max(86400),
  questions: count,
  manual: count,
  response,
})
const body = z.strictObject({
  format: z.literal('solve-et-calibra/pilot-submission/1'),
  trial: trialCode,
  team,
  deckSha256: digest,
  entries: z.array(entrySchema).length(12),
})
export const submissionSchema = body.extend({ submissionSha256: digest })
export const runSchema = body
  .omit({ format: true })
  .extend({
    deckSha256: z.literal(deckSha256),
    entries: z.array(entrySchema).max(12),
    openedAt: z.int().nonnegative().nullable(),
  })
  .refine((doc) => validOrder(doc) && (doc.entries.length < 12 || doc.openedAt === null))
export type Run = z.infer<typeof runSchema>
export type Entry = z.infer<typeof entrySchema>
export type Submission = z.infer<typeof submissionSchema>

function validOrder(doc: Pick<Submission, 'team' | 'entries'>) {
  return doc.entries.every((e, i) => {
    const task = deck.schedule[doc.team][i]!
    const answer = e.response
    return (
      e.id === task.id &&
      e.method === task.method &&
      e.waitSeconds * 1000 <= e.elapsedMs &&
      (answer.kind === 'abort' || new Set(answer.vehicles).size === answer.vehicles.length)
    )
  })
}

// A digest binds these exact observations to their protocol. It does not authenticate a team.
export async function submit(team: Team, trial: string, entries: Entry[]): Promise<Submission> {
  const doc = body.parse({
    format: 'solve-et-calibra/pilot-submission/1',
    trial,
    team,
    deckSha256,
    entries,
  })
  if (!validOrder(doc) || (await sha(canonical(deck))) !== deckSha256) throw Error('PROTOCOL')
  return { ...doc, submissionSha256: await sha(canonical(doc)) }
}

export async function validateSubmission(value: unknown) {
  const parsed = submissionSchema.safeParse(value)
  if (!parsed.success) return null
  const { submissionSha256, ...doc } = parsed.data
  if (
    doc.deckSha256 !== deckSha256 ||
    !validOrder(doc) ||
    (await sha(canonical(doc))) !== submissionSha256
  )
    return null
  return parsed.data
}

export async function parseSubmission(bytes: Uint8Array) {
  const input = decodeDocument(bytes)
  return input.error ? null : validateSubmission(input.value)
}

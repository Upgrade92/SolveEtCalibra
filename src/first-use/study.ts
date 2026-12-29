import { z } from 'zod'
import { decodeDocument } from '../../contracts/json'
export { maxBytes } from '../../contracts/json'

export const browsers = ['Chrome', 'Chromium', 'Firefox', 'Safari', 'Edge', 'other'] as const
export const methods = ['keyboard', 'pointer', 'touch', 'assistive', 'mixed'] as const
export const markers = ['evidence', 'detour', 'product', 'prompt'] as const
export const scopes = ['none', 'A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC'] as const
export const decisions = ['historical', 'unclear', 'releaseB', 'releaseC', 'releaseBC'] as const
export const maxEvents = 128
const revision = z.union([z.literal('local'), z.string().regex(/^[0-9a-f]{40}$/)])
const ms = z.number().int().nonnegative()
const note = z.string().max(600)
const event = z.strictObject({ kind: z.enum(markers), ms })
const session = z
  .strictObject({
    id: z.string().regex(/^P[1-5]$/),
    revision,
    confirmed: z.boolean(),
    language: z.enum(['de', 'en']),
    browser: z.enum(browsers),
    input: z.enum(methods),
    elapsed: ms,
    events: z.array(event).max(maxEvents),
    outcome: z.enum(['answer', 'abort']),
    scope: z.enum(scopes),
    reverse: z.enum(['B', 'C', 'missing']),
    decision: z.enum(decisions),
    path: note.trim().min(1),
    finding: note.trim().min(1),
    help: note,
    reason: note,
  })
  .refine((row) => {
    if (row.events.some((e, i) => e.ms > row.elapsed || (i > 0 && e.ms < row.events[i - 1]!.ms)))
      return false
    if (row.events.filter((e) => e.kind === 'evidence').length > 1) return false
    const helped = row.events.some((e) => e.kind === 'prompt' || e.kind === 'product')
    return (
      helped === Boolean(row.help.trim()) &&
      (row.outcome === 'abort') === Boolean(row.reason.trim())
    )
  })
export type Session = z.infer<typeof session>
export type Mark = z.infer<typeof event>
export const bookSchema = z
  .strictObject({
    format: z.literal('SolveEtCalibra/first-use/1'),
    order: z.literal('CR-291'),
    report: z.literal('BENCH-02'),
    revision,
    mode: z.enum(['practice', 'field']),
    sessions: z.array(session).max(5),
  })
  .refine((book) => {
    if (book.mode === 'field' && book.revision === 'local') return false
    return book.sessions.every(
      (row, i) =>
        row.id === 'P' + (i + 1) &&
        row.revision === book.revision &&
        row.confirmed === (book.mode === 'field'),
    )
  })
export type Book = z.infer<typeof bookSchema>
export function emptyBook(revision: string): Book {
  return {
    format: 'SolveEtCalibra/first-use/1',
    order: 'CR-291',
    report: 'BENCH-02',
    revision,
    mode: 'practice',
    sessions: [],
  }
}

export function assessment(row: Session) {
  const has = (kind: Mark['kind']) => row.events.some((e) => e.kind === kind)
  const firstEvidence = row.events.find((e) => e.kind === 'evidence')?.ms ?? null
  const moderated = has('prompt')
  return {
    firstEvidence,
    moderated,
    product: has('product'),
    detours: row.events.filter((e) => e.kind === 'detour').length,
    aborted: row.outcome === 'abort',
    falseRelease: row.decision.startsWith('release'),
    independent:
      row.outcome === 'answer' &&
      firstEvidence !== null &&
      row.scope === 'BC' &&
      row.reverse !== 'missing' &&
      row.decision === 'historical' &&
      !moderated,
  }
}

// Only include aggregate observations. Do not copy participants, notes or client details.
export function report(book: Book) {
  const { revision, order, report, mode, sessions } = bookSchema.parse(book)
  const rows = sessions.map(assessment)
  const count = rows.length
  const independent = rows.filter((r) => r.independent).length
  const falseReleases = rows.filter((r) => r.falseRelease).length
  const status =
    mode === 'practice'
      ? 'practice'
      : falseReleases
        ? 'stopped'
        : count < 5
          ? 'open'
          : independent >= 4
            ? 'reached'
            : 'missed'
  return {
    format: 'SolveEtCalibra/first-use-summary/1',
    order,
    report,
    revision,
    mode,
    status,
    count,
    independent,
    falseReleases,
    aborted: rows.filter((r) => r.aborted).length,
    product: rows.filter((r) => r.product).length,
    moderated: rows.filter((r) => r.moderated).length,
    detours: rows.reduce((n, r) => n + r.detours, 0),
  } as const
}

export function decodeBook(bytes: Uint8Array, expectedRevision?: string) {
  const raw = decodeDocument(bytes)
  if ('error' in raw) return null
  const parsed = bookSchema.safeParse(raw.value)
  if (
    !parsed.success ||
    (expectedRevision !== undefined && parsed.data.revision !== expectedRevision)
  )
    return null
  return parsed.data
}

// The CLI can check a past round even after the deployed revision has changed.
export function readFirstUse(bytes: Uint8Array) {
  const book = decodeBook(bytes)
  if (!book) return { ok: false, issue: { code: 'INPUT' } }
  const summary = report(book)
  return summary.status === 'reached'
    ? { ok: true, summary }
    : { ok: false, issue: { code: summary.status.toUpperCase() }, summary }
}

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { readRoute } from '../src/first-use/route'
import {
  assessment,
  bookSchema,
  decodeBook,
  emptyBook,
  readFirstUse,
  report,
  type Session,
  type Book,
} from '../src/first-use/study'
import { text } from '../src/first-use/copy'
import { maxBytes } from '../contracts/json'

const build = 'ac'.repeat(20)
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value))
function observation(n: number, patch: Partial<Session> = {}): Session {
  return {
    id: 'P' + n,
    revision: build,
    confirmed: true,
    language: 'de',
    browser: 'Firefox',
    input: 'keyboard',
    elapsed: 24000,
    events: [{ kind: 'evidence', ms: 2000 }],
    outcome: 'answer',
    scope: 'BC',
    reverse: 'B',
    decision: 'historical',
    path: 'Search, CR-291, back to vehicle B',
    finding: 'DEC-291, BENCH-02',
    help: '',
    reason: '',
    ...patch,
  }
}
function round(count: number, last: Partial<Session> = {}): Book {
  return {
    ...emptyBook(build),
    mode: 'field',
    sessions: Array.from({ length: count }, (_, i) =>
      observation(i + 1, i + 1 === count ? last : {}),
    ),
  }
}
describe('UX.06 · first use of CR-291', () => {
  it('keeps task links isolated and the two public prompts in sync with the printable brief', () => {
    const doc = readFileSync('docs/FIRST_USE.md', 'utf8')
    for (const l of ['de', 'en'] as const) {
      expect(doc.replaceAll('`', '')).toContain(text[l].prompt)
      expect(text[l].prompt).not.toMatch(/DEC-291|IMP-291|Winter_02|ECM_01|Fahrzeug B|vehicle B/)
    }
    for (const name of ['task', 'observe'])
      expect(readRoute(new URL('https://x/?first-use=' + name + '&lang=en'))).toBe(name)
    for (const tail of [
      'task&lang=xx',
      'observe&guide=CR-291',
      'task&first-use=observe',
      'task&lang=en&lang=de',
      'task#project=x',
      'training',
      'task&chapter=wrong',
      'observe&film=01',
    ])
      expect(readRoute(new URL('https://x/?first-use=' + tail))).toBeNull()
  })
  it('needs all five observations. Time and self-discovered product help do not cost a solution', () => {
    for (let n = 0; n < 5; n++) expect(report(round(n)).status).toBe('open')
    const withHelp = round(5, {
      reverse: 'C',
      elapsed: 9_000_000,
      events: [
        { kind: 'product', ms: 100 },
        { kind: 'detour', ms: 100 },
        { kind: 'evidence', ms: 1040 },
      ],
      help: 'Found chapter independently',
    })
    expect(report(withHelp)).toMatchObject({
      status: 'reached',
      independent: 5,
      product: 1,
      moderated: 0,
      detours: 1,
    })
    const assisted = {
      events: [
        { kind: 'prompt' as const, ms: 1000 },
        { kind: 'evidence' as const, ms: 1000 },
      ],
      help: 'Search suggested',
    }
    const four = round(5, assisted)
    expect(report(four)).toMatchObject({ status: 'reached', independent: 4, moderated: 1 })
    four.sessions[0] = observation(1, { outcome: 'abort', reason: 'Stopped' })
    expect(report(four)).toMatchObject({ status: 'missed', independent: 3, aborted: 1 })
  })
  it('a single false clearance overrides a partial round, four correct answers and an abort', () => {
    for (const decision of ['releaseB', 'releaseC', 'releaseBC'] as const)
      for (const n of [1, 5]) {
        const b = round(n, { decision, outcome: 'abort', reason: 'Ended after clearance' })
        expect(report(b)).toMatchObject({ status: 'stopped', independent: n - 1, falseReleases: 1 })
      }
  })
  it('scores evidence and the actual scope, return path and historical decision independently', () => {
    for (const patch of [
      { scope: 'ABC' },
      { scope: 'B' },
      { scope: 'none' },
      { reverse: 'missing' },
      { decision: 'unclear' },
      { events: [] },
    ] as const)
      expect(assessment(observation(1, { ...patch } as Partial<Session>)).independent).toBe(false)
    expect(assessment(observation(1))).toMatchObject({ firstEvidence: 2000, independent: true })
    expect(assessment(observation(1, { events: [] })).firstEvidence).toBeNull()
  })
  it('recomputes the CLI verdict from a complete record and never echoes private fields', () => {
    const input = round(5)
    expect(readFirstUse(encode(input))).toEqual({ ok: true, summary: report(input) })
    expect(readFirstUse(encode(report(input)))).toEqual({ ok: false, issue: { code: 'INPUT' } })
    for (const [b, code] of [
      [round(4), 'OPEN'],
      [round(1, { decision: 'releaseB' }), 'STOPPED'],
    ] as const) {
      const result = readFirstUse(encode(b))
      expect(result).toEqual({ ok: false, issue: { code }, summary: report(b) })
      expect(JSON.stringify(result)).not.toContain('Search')
    }
    expect(readFirstUse(encode(emptyBook('local')))).toMatchObject({
      ok: false,
      issue: { code: 'PRACTICE' },
    })
  })
  it('never counts practice as a field result and emits only aggregates in the report', () => {
    const b = round(5)
    b.mode = 'practice'
    expect(bookSchema.safeParse(b).success).toBe(false)
    for (const row of b.sessions) row.confirmed = false
    expect(report(b)).toMatchObject({ mode: 'practice', status: 'practice', count: 5 })
    expect(JSON.stringify(report(b))).not.toMatch(/Firefox|P5|DEC-291|Search|keyboard/)
    expect(decodeBook(encode(b), build)).toEqual(b)
    expect(decodeBook(encode(report(b)), build)).toBeNull()
  })
  it('rejects duplicate participants, mixed versions, manual scores and inconsistent timing or help', () => {
    for (const patch of [
      { id: 'P1' },
      { revision: 'f'.repeat(40) },
      { elapsed: -1 },
      { elapsed: 1.2 },
      { confirmed: false },
      { outcome: 'abort' },
      { path: '  ' },
      { finding: '' },
      { independent: true },
      { decision: '' },
      { events: [{ kind: 'evidence', ms: 24001 }] },
      { events: [{ kind: 'product', ms: 0 }] },
      { events: [{ kind: 'prompt', ms: 0 }] },
      {
        events: [
          { kind: 'evidence', ms: 1 },
          { kind: 'evidence', ms: 2 },
        ],
      },
      {
        events: [
          { kind: 'detour', ms: 20 },
          { kind: 'evidence', ms: 10 },
        ],
      },
    ]) {
      expect(decodeBook(encode(round(2, patch as Partial<Session>)), build)).toBeNull()
    }
    const b = round(5)
    for (const bad of [
      { ...b, mode: 'practice' },
      { ...b, order: 'CR-292' },
      { ...b, status: 'reached' },
      round(6),
      { ...round(1), revision: 'local', sessions: [observation(1, { revision: 'local' })] },
    ])
      expect(decodeBook(encode(bad), build)).toBeNull()
    expect(decodeBook(encode(b), 'd'.repeat(40))).toBeNull()
    expect(decodeBook(new Uint8Array(maxBytes + 1), build)).toBeNull()
    expect(decodeBook(new Uint8Array([0xff]), build)).toBeNull()
    expect(
      decodeBook(new TextEncoder().encode('{"order":"OTHER",' + JSON.stringify(b).slice(1)), build),
    ).toBeNull()
  })
})

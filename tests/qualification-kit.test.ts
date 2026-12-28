import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { canonical } from '../src/digest'
import {
  kitSchema,
  readKit,
  inspectKit,
  maxBytes,
  type Kit,
} from '../contracts/e7/qualification-kit'
import plan from '../contracts/e7/qualification-plan.json'
import example from '../examples/e7/qualification-kit.json'
import empty from '../examples/e7/qualification-template.json'

const file = (name: string) => 'examples/e7/qualification-' + name + '.json'
const cli = (...args: string[]) =>
  spawnSync(process.execPath, ['scripts/check-kit.mjs', ...args], { encoding: 'utf8' })

describe('P4.31 · a read-only qualification kit for CR-291', () => {
  it('starts with an unassessed template and no recorded outcomes', () => {
    const path = file('template')
    const result = cli(path)
    expect(result.status).toBe(2)
    const template = JSON.parse(readFileSync(path, 'utf8'))
    expect(template.evidence).toEqual([])
    expect(template.analysis).toHaveLength(7)
    expect(JSON.parse(result.stdout)).toMatchObject({
      ok: false,
      complete: 0,
      issue: { code: 'INCOMPLETE' },
    })
  })
  it('replays the filled kit without granting a qualification or a release', () => {
    const run = cli(file('kit'))
    expect(run.status, run.stderr).toBe(0)
    expect(JSON.parse(run.stdout)).toMatchObject({
      version: 1,
      ok: true,
      complete: 7,
      purpose: 'completeness-only',
      independentReview: null,
      tcl: null,
      approval: null,
    })
  })
})

const sample = () => kitSchema.parse(example)
const bytes = (input: unknown) => Buffer.from(JSON.stringify(input))
const digest = (input: string | Buffer) => createHash('sha256').update(input).digest('hex')
const blank = { de: '', en: '' }
async function reject(edit: (kit: Kit) => void, code: string) {
  const d = sample()
  edit(d)
  const r = await inspectKit(d)
  expect(r.ok).toBe(false)
  expect(r.findings.map((f) => f.code)).toContain(code)
  expect(r).toMatchObject({ tcl: null, approval: null, independentReview: null })
  return r
}

describe('E7 · scope, independent expectations and evidence binding', () => {
  it('pins the checker sources and CR-291 scope separately from a submitted kit', () => {
    expect(plan.tool).toMatchObject({
      orderId: 'CR-291',
      orderVersion: 3,
      mode: 'read-only',
      configuration: 'orion-cold/1',
      version: JSON.parse(readFileSync('package.json', 'utf8')).version,
    })
    expect(sample().planSha256).toBe(digest(canonical(plan)))
    expect(plan.traceSha256).toBe(digest(readFileSync('examples/e7/cold/trace.json')))
    expect(plan.rulesSha256).toBe(digest(readFileSync('contracts/e7/change-plan.json')))
    for (const [name, sha] of Object.entries(plan.sources))
      expect(digest(readFileSync('contracts/e7/' + name))).toBe(sha)
  })
  it('keeps the downloadable schema aligned with blank and filled documents', () => {
    expect(z.toJSONSchema(kitSchema)).toEqual(
      JSON.parse(readFileSync('contracts/e7/qualification-kit.schema.json', 'utf8')),
    )
    expect(kitSchema.parse(empty)).toEqual(empty)
    expect(sample()).toEqual(example)
  })
  it('requires all 7 controls and exact negative outcomes, preserving the original after revocation', async () => {
    const r = await readKit(readFileSync(file('kit')))
    if (!('rows' in r)) throw Error('missing replay')
    expect(r.findings).toEqual([])
    expect(r.rows.map((x) => [x.observed.challenge.code, x.observed.challenge.field])).toEqual([
      ['SCOPE', 'EgrLimit'],
      ['BUILD', 'build'],
      ['IMPORT', 'exchange'],
      ['CONTEXT', 'project'],
      ['AXES', 'StartSpeed[0]'],
      ['RAW', 'Mode'],
      ['REVOKED', 'BENCH-02'],
    ])
    expect(r.rows.map((x) => x.observed)).toEqual(example.evidence)
    for (const x of r.rows) {
      expect(x.observed.control).toMatchObject({
        code: 'ACCEPT',
        field: 'CR-291',
        inputSha256: plan.traceSha256,
      })
      expect(x.observed.control.reportSha256).not.toBe(x.observed.challenge.reportSha256)
    }
    expect(r.rows[6]!.observed.challenge.inputSha256).toBe(plan.traceSha256)
    expect(r.inputSha256).toBe(digest(readFileSync(file('kit'))))
  })
  it('accepts a single language with substantive entries, independent of list order', async () => {
    const d = sample()
    d.analysis.reverse()
    d.evidence.reverse()
    d.change.affected.reverse()
    for (const n of Object.values(d.assessment)) n.de = ''
    const r = await inspectKit(d)
    expect(r.ok).toBe(true)
    expect(r.rows.map((x) => x.requirement)).toEqual(plan.cases.map((p) => p.requirement))
  })
  const defects: [string, (d: Kit) => unknown, string][] = [
    ['other tool version', (d) => (d.tool.version = '0.1.1'), 'TOOL'],
    ['write access', (d) => (d.tool.mode = 'write'), 'TOOL'],
    ['other configuration', (d) => (d.tool.configuration = 'orion-gt/1'), 'TOOL'],
    ['later order', (d) => d.tool.orderVersion++, 'TOOL'],
    ['stale plan', (d) => (d.planSha256 = '0'.repeat(64)), 'PLAN'],
    ['missing failure effect', (d) => d.analysis.pop(), 'MISSING'],
    ['foreign requirement', (d) => (d.analysis[1]!.requirement = 'REQ-99'), 'EXTRA'],
    ['repeated effect', (d) => (d.analysis[2]!.effect = d.analysis[1]!.effect), 'LINK'],
    ['two copies of an analysis', (d) => d.analysis.push(d.analysis[0]!), 'DUPLICATE'],
    ['omitted test rationale', (d) => (d.analysis[5]!.detection = blank), 'INCOMPLETE'],
    [
      'whitespace-only impact rationale',
      (d) => (d.assessment.impact = { de: '  ', en: '\t' }),
      'INCOMPLETE',
    ],
    ['absent error detection', (d) => (d.assessment.detection = blank), 'INCOMPLETE'],
    ['missing control link', (d) => (d.analysis[3]!.control = ''), 'LINK'],
    [
      'swapped counterexample',
      (d) => (d.analysis[2]!.challenge = d.analysis[1]!.challenge),
      'LINK',
    ],
    ['missing proof', (d) => d.evidence.shift(), 'MISSING'],
    ['duplicate proof', (d) => d.evidence.push(d.evidence[0]!), 'DUPLICATE'],
    ['unplanned proof', (d) => (d.evidence[0]!.id = 'EV-99'), 'EXTRA'],
    ['other proof owner', (d) => (d.evidence[0]!.requirement = 'REQ-03'), 'LINK'],
    ['old evidence revision', (d) => (d.evidence[0]!.version = 0), 'STALE'],
    ['other checker version on evidence', (d) => (d.evidence[2]!.toolVersion = '0.0.9'), 'STALE'],
    ['other plan on evidence', (d) => (d.evidence[0]!.planSha256 = '0'.repeat(64)), 'STALE'],
    ['wrong input', (d) => (d.evidence[0]!.challenge.inputSha256 = plan.traceSha256), 'STALE'],
    ['false control result', (d) => (d.evidence[1]!.control.code = 'BUILD'), 'RESULT'],
    ['false acceptance', (d) => (d.evidence[1]!.challenge.code = 'ACCEPT'), 'RESULT'],
    ['right code but wrong field', (d) => (d.evidence[6]!.challenge.field = 'BENCH-01'), 'RESULT'],
    [
      'substituted output',
      (d) => (d.evidence[0]!.challenge.reportSha256 = 'a'.repeat(64)),
      'RESULT',
    ],
    ['unassessed change', (d) => (d.change.reason = blank), 'CHANGE'],
    ['lost requirement in change review', (d) => d.change.affected.pop(), 'CHANGE'],
    ['duplicate affected item', (d) => (d.change.affected[0] = 'REQ-02'), 'CHANGE'],
    ['unsubstantiated reuse', (d) => (d.change.action = 'reuse'), 'REUSE'],
  ]
  it.each(defects)('blocks %s', async (_, edit, code) => {
    await reject(edit, code)
  })
  it('keeps six unaffected rows inspectable when one challenge is reassigned', async () => {
    const r = await reject((d) => (d.evidence[2]!.challenge = d.evidence[3]!.challenge), 'LINK')
    expect(r.complete).toBe(6)
    expect(r.rows.filter((x) => !x.ok).map((x) => x.requirement)).toEqual(['REQ-03'])
  })
  it('blocks copying the original retest rationale into a reuse decision', async () => {
    const doc = sample()
    doc.change.action = 'reuse'
    doc.change.previousBasisSha256 = (await inspectKit(doc)).basisSha256
    const result = await inspectKit(doc)
    expect(result.ok).toBe(false)
    expect(result.findings).toContainEqual({ code: 'REUSE', field: 'change.reason' })
  })
  it('detects an omitted or mismatched record at each position even when the remaining pairs are correct', async () => {
    for (const [i, spec] of plan.cases.entries()) {
      for (const edit of [
        (d: Kit) => d.analysis.splice(i, 1),
        (d: Kit) => d.evidence.splice(i, 1),
        (d: Kit) => {
          d.analysis[i]!.evidence = plan.cases[(i + 1) % 7]!.evidence
        },
        (d: Kit) => {
          d.evidence[i]!.challenge.code = 'ACCEPT'
        },
        (d: Kit) => {
          d.evidence[i]!.control.reportSha256 = '0'.repeat(64)
        },
      ]) {
        const doc = sample()
        edit(doc)
        const r = await inspectKit(doc)
        expect(r.ok).toBe(false)
        expect(r.complete).toBe(6)
        expect(r.rows.filter((row) => !row.ok).map((row) => row.requirement)).toEqual([
          spec.requirement,
        ])
      }
    }
  }, 15000)
  it('refuses missing, substituted or unreasoned prior assessments even with recomputed hashes', async () => {
    const d = sample()
    const ref = await inspectKit(d)
    d.change.action = 'reuse'
    d.change.previousBasisSha256 = ref.basisSha256
    d.change.reason = {
      de: 'Unveränderter Prüfstand und vollständige Wiederholung aller Prüffälle.',
      en: '',
    }
    expect((await inspectKit(d)).ok).toBe(true)
    d.assessment.limits.de = 'anderer Anwendungsbereich'
    const other = await inspectKit(d)
    expect(other.ok).toBe(false)
    d.change.previousBasisSha256 = other.basisSha256
    expect((await inspectKit(d)).ok).toBe(false)
    d.assessment = sample().assessment
    d.change.previousBasisSha256 = ref.basisSha256
    d.change.reason = blank
    expect((await inspectKit(d)).ok).toBe(false)
  })
  it('excludes declared certifications, release fields and invalid input before replay', async () => {
    for (const malformed of [
      bytes({ ...example, tcl: 'TCL2' }),
      bytes({ ...example, approval: true }),
      bytes({ ...example, independentReview: 'allowed' }),
      bytes({ ...example, ok: true }),
      Buffer.from('{"a":1,"a":2}'),
      Buffer.from([255]),
      Buffer.alloc(maxBytes + 1),
      Buffer.from(
        JSON.stringify(example).replace('"orderVersion":3', '"orderVersion":3.0000000000000001'),
      ),
    ]) {
      const r = await readKit(malformed)
      expect(r).toMatchObject({ ok: false, issue: { code: 'INPUT' } })
      expect(r).not.toHaveProperty('rows')
    }
  })
  it('reports an invalid CLI invocation and malformed files as input errors', () => {
    for (const args of [[], [file('template'), file('kit')], ['package.json']]) {
      const run = cli(...args)
      expect(run.status).toBe(1)
      expect(JSON.parse(run.stdout).ok).toBe(false)
    }
  }, 15000)
})

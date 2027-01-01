import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import { checkReadbackCorpus, corpusSchema, type CorpusPlan } from '../contracts/e7/readback-corpus'

const root = 'examples/e7/readback-corpus'
const dir = root + '/files'
const digest = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex')
const bytes = (name: string) => readFileSync(dir + '/' + name)
const manifest = () => corpusSchema.parse(JSON.parse(bytes('corpus.json').toString()))
const file = (name: string, body: string | Buffer = bytes(name)) =>
  new File([typeof body === 'string' ? body : Uint8Array.from(body)], name)
const pin = () => file('frozen.sha256', readFileSync(root + '/corpus.sha256'))
const files = () => readdirSync(dir).map((name) => file(name))
function replace(input: File[], name: string, data: string | Buffer) {
  return input.map((f) => (f.name === name ? file(name, data) : f))
}
function run(c: CorpusPlan, input = files()) {
  const data = JSON.stringify(c)
  return checkReadbackCorpus(
    file('ref.txt', digest(data) + '\r\n'),
    replace(input, 'corpus.json', data),
  )
}

describe('E7.1c · frozen readback corpus for one target release', () => {
  it('replays all originals in plan order, regardless of file order, without exporting identifiers', async () => {
    const r = await checkReadbackCorpus(pin(), files().reverse())
    expect(r).toMatchObject({
      profile: 'E7.1c/1',
      fieldAcceptance: 'open',
      ok: true,
      required: 3,
      passed: 3,
      total: 31,
      checked: 31,
    })
    expect(r.runs.map((x) => [x.position, x.profile, x.total, x.checked, x.ok])).toEqual([
      [1, 'E7.1a/1', 11, 11, true],
      [2, 'E7.1a/1', 6, 6, true],
      [3, 'E7.1b/1', 14, 14, true],
    ])
    expect(JSON.stringify(r)).not.toMatch(
      /RB-17|IR-42|Torque|Boreal|Orion|LAB|\.a2l|\.json|[a-f0-9]{64}/,
    )
    expect(r.issue).toBeUndefined()
  })

  it('keeps the failed comparison even if 30 out of 31 cells match', async () => {
    let input = files()
    for (const n of ['03.receipt.json', '03.capture.json'])
      input = replace(input, n, readFileSync(root + '/shift/' + n))
    const r = await checkReadbackCorpus(pin(), input)
    expect(r).toMatchObject({
      ok: false,
      fieldAcceptance: 'open',
      passed: 2,
      checked: 30,
      total: 31,
      issue: { code: 'READBACK', position: 3 },
    })
    expect(r.runs[2]).toMatchObject({
      checked: 13,
      ok: false,
      issue: { code: 'READBACK', reason: 'DIFFERENCE', field: 'axes' },
    })
    expect(JSON.stringify(r)).not.toMatch(/Torque|1500|2000|0x00|ORION|[a-f0-9]{64}/i)
  })

  it('checks parameter receipts and CDFX bytes, even with an otherwise valid aggregate', async () => {
    const r = await checkReadbackCorpus(pin(), replace(files(), '02.cdfx', bytes('01.cdfx')))
    expect(r).toMatchObject({
      ok: false,
      passed: 2,
      checked: 25,
      total: 31,
      issue: { code: 'READBACK', position: 2, reason: 'ORIGINAL' },
    })
    expect(
      (
        await checkReadbackCorpus(
          pin(),
          replace(files(), '01.receipt.json', bytes('02.receipt.json')),
        )
      ).ok,
    ).toBe(false)
  })

  it('rejects replacement of the frozen corpus, duplicate properties, rounded numbers and appended results', async () => {
    const txt = bytes('corpus.json').toString()
    expect(
      (await checkReadbackCorpus(pin(), replace(files(), 'corpus.json', txt + ' '))).issue?.code,
    ).toBe('PIN')
    for (const data of [
      txt.replace('{', '{"total":31,'),
      txt.replace('"total": 31', '"total": 31.00000000000000001'),
      txt.replace('{', '{"ok":true,'),
    ]) {
      expect(
        (
          await checkReadbackCorpus(
            file('pin', digest(data)),
            replace(files(), 'corpus.json', data),
          )
        ).issue?.code,
      ).toBe('INPUT')
    }
    const c = manifest()
    c.runs.pop()
    c.total = 17
    expect(
      (
        await run(
          c,
          files().filter((f) => !f.name.startsWith('03.')),
        )
      ).ok,
    ).toBe(false)
  })

  it.each(['a2lSha256', 'planSha256', 'run'] as const)(
    'rejects duplicate %s even when file names differ',
    async (field) => {
      const c = manifest()
      c.runs[1]![field] = c.runs[0]![field]
      expect((await run(c)).issue?.code).toBe(field === 'a2lSha256' ? 'SOURCE' : 'DUPLICATE')
    },
  )

  it('rejects renamed copies and never trusts a claimed source digest', async () => {
    const copied = replace(files(), '02.a2l', bytes('01.a2l'))
    expect(await checkReadbackCorpus(pin(), copied)).toMatchObject({
      ok: false,
      issue: { position: 2, code: 'SOURCE' },
    })
    const c = manifest()
    c.runs[0]!.a2lSha256 = 'a'.repeat(64)
    expect((await run(c)).issue?.code).toBe('SOURCE')
  })

  it('detects an absent mandatory run, an additional run, duplicate roles and a report masquerading as input', async () => {
    const input = files()
    const missing = await checkReadbackCorpus(
      pin(),
      input.filter((f) => !f.name.startsWith('02.')),
    )
    expect(missing).toMatchObject({
      ok: false,
      required: 3,
      passed: 2,
      checked: 25,
      total: 31,
      issue: { code: 'MISSING', position: 2 },
    })
    for (const [extra, code] of [
      ['04.plan.json', 'EXTRA'],
      ['03.A2L', 'DUPLICATE'],
      ['03.hex', 'EXTRA'],
      ['results.json', 'EXTRA'],
    ] as const)
      expect((await checkReadbackCorpus(pin(), [...input, file(extra, '{}')])).issue?.code).toBe(
        code,
      )
    const fake = JSON.stringify({ ok: true, checked: 14, total: 14 })
    expect((await checkReadbackCorpus(pin(), replace(input, '03.capture.json', fake))).ok).toBe(
      false,
    )
  })

  it('reconciles the denominator with every plan, including compensating count errors', async () => {
    const c = manifest()
    c.total++
    expect((await run(c)).issue?.code).toBe('COUNT')
    c.total--
    c.runs[0]!.cells++
    c.runs[1]!.cells--
    const r = await run(c)
    expect(r).toMatchObject({ ok: false, checked: 14, total: 31, passed: 1 })
    expect(r.runs.map((x) => x.issue?.code)).toEqual(['COUNT', 'COUNT', undefined])
  })

  it.each(['name', 'version', 'configuration'] as const)(
    'rejects a different tool %s with correctly renewed plan and receipt',
    async (k) => {
      const c = manifest()
      const plan = JSON.parse(bytes('02.plan.json').toString())
      plan.tool[k] = { name: 'CANape', version: '2.0.1', configuration: 'Other' }[k]
      const planSha256 = digest(JSON.stringify(plan))
      c.runs[1]!.planSha256 = planSha256
      let input = replace(files(), '02.plan.json', JSON.stringify(plan))
      const capture = JSON.stringify({
        ...JSON.parse(bytes('02.capture.json').toString()),
        planSha256,
      })
      input = replace(input, '02.capture.json', capture)
      const receipt = {
        ...JSON.parse(bytes('02.receipt.json').toString()),
        tool: plan.tool,
        planSha256,
        captureSha256: digest(capture),
      }
      expect(
        await run(c, replace(input, '02.receipt.json', JSON.stringify(receipt))),
      ).toMatchObject({ ok: false, passed: 2, issue: { code: 'TOOL', position: 2 } })
    },
  )

  it('requires a frozen plan before each individual observation and binds each run and profile', async () => {
    for (const frozenAt of [
      '2020-01-01T00:00:00Z',
      JSON.parse(bytes('01.receipt.json').toString()).readAt,
    ]) {
      expect((await run({ ...manifest(), frozenAt })).issue?.code).toBe('TIME')
    }
    const c = manifest()
    c.runs[0]!.run = 'unrelated'
    expect((await run(c)).issue?.code).toBe('PLAN')
    const edited = replace(files(), '03.plan.json', bytes('03.plan.json') + ' ')
    expect((await checkReadbackCorpus(pin(), edited)).issue?.code).toBe('PLAN')
    c.runs[2]!.profile = 'E7.1a/1'
    expect((await run(c)).runs[2]?.ok).not.toBe(true)
  })

  it('snapshots the selection and bounds reads before allocating', async () => {
    const input = files()
    const before = checkReadbackCorpus(pin(), input)
    input.length = 0
    expect((await before).ok).toBe(true)
    const tooBig = file('corpus.json', ' '.repeat(256 * 1024 + 1))
    tooBig.arrayBuffer = () => {
      throw Error('must not read')
    }
    expect((await checkReadbackCorpus(pin(), [tooBig])).issue?.code).toBe('INPUT')
  })

  it('keeps the published schema in sync with the strict input contract', () => {
    expect(z.toJSONSchema(corpusSchema)).toEqual(
      JSON.parse(readFileSync('contracts/e7/readback-corpus.schema.json', 'utf8')),
    )
  })
})

describe('E7.1c · local command', () => {
  function cli(...args: string[]) {
    const child = spawnSync(process.execPath, ['scripts/check-readback-corpus.mjs', ...args], {
      encoding: 'utf8',
    })
    expect(child.stderr).toBe('')
    expect(child.stdout.trim().split('\n')).toHaveLength(1)
    return { status: child.status, report: JSON.parse(child.stdout) }
  }
  it('returns a portable report with exit codes for agreement, mismatch and invalid input', async () => {
    expect(cli(root + '/corpus.sha256', dir)).toEqual({
      status: 0,
      report: { version: 1, ...(await checkReadbackCorpus(pin(), files())) },
    })
    expect(cli('examples/e7/image-readback/plan.sha256', dir)).toMatchObject({
      status: 2,
      report: { ok: false, issue: { code: 'PIN' } },
    })
    expect(cli(root + '/corpus.sha256', root)).toEqual({
      status: 1,
      report: { version: 1, ok: false, error: 'FILE' },
    })
    expect(cli()).toEqual({ status: 1, report: { version: 1, ok: false, error: 'USAGE' } })
  }, 15000)

  it('agrees with a second implementation for both synthetic observations', () => {
    const child = spawnSync('python3', ['scripts/check-readback-corpus.py'], { encoding: 'utf8' })
    expect(child.status, child.stderr).toBe(0)
    expect(child.stdout).toContain('31/31, 30/31')
  })
})

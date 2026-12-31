import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { z } from 'zod'
import { canonical, sha } from '../src/digest'
import { createEvidencePackage, type EvidencePackage } from '../contracts/e7/evidence-package'
import {
  readIndependentReview,
  referenceSchema,
  readingSchema,
  type Reading,
  type Reference,
} from '../contracts/e7/independent-review'

const folder = 'examples/e7/review/boreal/'
const source = 'examples/e7/packages/boreal/'
const current = 'examples/e7/plans/boreal/'
const read = (file: string) => readFileSync(file)
const encode = (obj: unknown) => Buffer.from(JSON.stringify(obj))
const parse = <T>(data: Uint8Array): T => JSON.parse(Buffer.from(data).toString())
const pin = async (data: Uint8Array) => Buffer.from((await sha(data)) + '\n')
async function fixture() {
  const agreement = read(source + 'agreement.json')
  const packet = await createEvidencePackage(
    agreement,
    [
      source + 'previous.plan.json',
      source + 'previous.sources.json',
      current + 'plan.json',
      current + 'sources.json',
      source + 'decisions.json',
    ].map(read),
  )
  const ref = read(folder + 'reference.json'),
    obs = read(folder + 'reading.json')
  const files = [
    read(folder + 'reference.sha256'),
    ref,
    agreement,
    packet,
    read(source + 'revocation.json'),
    read(folder + 'previous.revocation.json'),
    read(folder + 'reading.sha256'),
    obs,
  ]
  return { files, ref: parse<Reference>(ref), obs: parse<Reading>(obs) }
}
async function revise(files: Uint8Array[], index: 1 | 7, doc: unknown) {
  files[index] = encode(doc)
  files[index - 1] = await pin(files[index]!)
}
const check = readIndependentReview
describe('E7.2c · compare against a separately frozen reference', () => {
  it('stops at a two-byte offset even when all three displays still show 300 Nm', async () => {
    const { files, obs } = await fixture()
    const cell = obs.findings.plans[1]!.cells.find((c) => c.key === 'Torque[4]')!
    expect(cell.physical).toBe('300')
    cell.address += 2
    await revise(files, 7, obs)
    const result = await check(...files)
    expect(result).toMatchObject({
      ok: false,
      fieldAcceptance: 'open',
      issue: { code: 'MISMATCH' },
      differences: [
        {
          section: 'cells',
          subject: 'ColdTorque@2 / Torque[4]',
          field: 'address',
          expected: 65544,
          primary: 65544,
          independent: 65546,
        },
      ],
    })
    expect(result).not.toHaveProperty('findings')
  })
  it('covers both counterfactual revocations and the complete unchanged history', async () => {
    const { files, ref } = await fixture()
    const result = await check(...files)
    expect(result).toMatchObject({
      ok: true,
      profile: 'E7.2c/1',
      fieldAcceptance: 'open',
      cells: 22,
      differences: [],
      historySha256: 'b49dc6551d21a4a9da97df58619bcb0e368377df66b72c5e704cb39bc441d9d7',
    })
    expect(result.findings).toEqual(ref.expected)
    expect(result.findings?.impacts.map((i) => [i.affected.vehicles, i.excluded.vehicles])).toEqual(
      [
        [['V-17A', 'V-17B'], ['V-16']],
        [['V-16'], ['V-17A', 'V-17B']],
      ],
    )
    expect(result.findings?.history).toHaveLength(3)
  })
})
describe('E7.2c · stop conditions', () => {
  it('identifies every differing field in one run and never promotes either reading', async () => {
    const { files, obs } = await fixture()
    const { plans, impacts, history } = obs.findings
    const c = plans[0]!.cells.at(-2)!
    c.before = '259'
    c.raw = '279'
    c.axes.reverse()
    c.indices = [2, 1]
    c.unit = 'rpm'
    c.physical = '279'
    history[1]!.authority = 'TA-X'
    impacts[0]!.affected.vehicles.pop()
    impacts[1]!.excluded.releases.push('REL-16')
    await revise(files, 7, obs)
    const result = await check(...files)
    expect(result.issue?.code).toBe('MISMATCH')
    expect(result.differences.map((x) => x.field).sort()).toEqual(
      [
        'before',
        'raw',
        'physical',
        'axes',
        'indices',
        'unit',
        'authority',
        'affected.vehicles',
        'excluded.releases',
      ].sort(),
    )
    expect(result).not.toHaveProperty('findings')
  })
  it('requires all expected keys and exposes a contradictory pre-registered value even when both implementations agree', async () => {
    const { files, ref } = await fixture()
    ref.expected.plans[0]!.cells.pop()
    ref.expected.plans[1]!.cells[0]!.raw = '101'
    await revise(files, 1, ref)
    const result = await check(...files)
    expect(result.issue?.code).toBe('MISMATCH')
    expect(result.differences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          subject: 'ColdTorque@1 / Torque[5]',
          field: 'presence',
          expected: false,
        }),
        expect.objectContaining({ expected: '101', primary: '100', independent: '100' }),
      ]),
    )
    expect(result).not.toHaveProperty('findings')
  })
  it.each([0, 1, 2, 3, 4, 5, 6, 7])('binds exact bytes of input %i', async (i) => {
    const { files } = await fixture()
    files[i] = Buffer.concat([files[i]!, Buffer.from(' ')])
    const result = await check(...files)
    expect(result.ok).toBe(false)
    expect(result).not.toHaveProperty('findings')
  })
  it.each(['SPEC-C', 'lab-a', 'LAB-B', 'qa-a', 'ta-B', 'QA-South'])(
    'rejects review by %s including differences in case',
    async (person) => {
      const { files, ref, obs } = await fixture()
      ref.reviewer = obs.reviewer = person
      await revise(files, 1, ref)
      await revise(files, 7, obs)
      expect((await check(...files)).issue?.code).toBe('INDEPENDENCE')
    },
  )
  it('requires a distinct method, assigned reviewer and a prior freeze', async () => {
    const { files, obs, ref } = await fixture()
    for (const patch of [
      { readerSha256: '0'.repeat(64) },
      { reviewer: 'SomeoneElse' },
      { observedAt: ref.frozenAt },
      { observedAt: '2026-12-29T02:00:00Z' },
      { method: 'typescript' },
    ]) {
      await revise(files, 7, { ...obs, ...patch })
      expect((await check(...files)).ok).toBe(false)
    }
    await revise(files, 7, obs)
    for (const patch of [{ author: 'lab-b' }, { frozenAt: '2026-12-30T12:00:00Z' }]) {
      await revise(files, 1, { ...ref, ...patch })
      expect((await check(...files)).ok).toBe(false)
    }
  })
  it('refuses missing, duplicate, malformed and oversized inputs without a partial result', async () => {
    const { files, ref, obs } = await fixture()
    for (const data of [
      Buffer.from('{"a":1,"\\u0061":2}'),
      Buffer.alloc(262145),
      Buffer.from([0xff]),
      encode({ ...ref, extra: true }),
    ]) {
      files[1] = data
      files[0] = await pin(data)
      expect((await check(...files)).ok).toBe(false)
    }
    await revise(files, 1, ref)
    expect((await check(...files.slice(1))).ok).toBe(false)
    const first = obs.findings.plans[0]!.cells[0]!
    obs.findings.plans[0]!.cells.push(first)
    await revise(files, 7, obs)
    expect((await check(...files)).issue?.code).toBe('DUPLICATE')
  })
  it('rejects a repeated notice even with pins refreshed on both sides', async () => {
    const { files, ref, obs } = await fixture()
    files[5] = files[4]!
    ref.noticeSha256[1] = obs.noticeSha256[1] = ref.noticeSha256[0]!
    await revise(files, 1, ref)
    await revise(files, 7, obs)
    expect((await check(...files)).issue?.code).toBe('NOTICE')
  })
  it('checks time, plan and history again when handed a separately re-pinned package or reading', async () => {
    const { files, obs } = await fixture()
    obs.historySha256 = 'f'.repeat(64)
    await revise(files, 7, obs)
    expect((await check(...files)).issue?.code).toBe('HISTORY')
    const doc = parse<EvidencePackage>(files[3]!)
    doc.files[1]!.text += ' '
    files[3] = encode(doc)
    obs.packageSha256 = await sha(files[3]!)
    await revise(files, 7, obs)
    expect((await check(...files)).issue?.code).toBe('PACKAGE')
  })
  it('treats sets as unordered while keeping axis and grid positions ordered', async () => {
    const { files, obs } = await fixture()
    obs.findings.plans.reverse()
    obs.findings.plans[0]!.cells.reverse()
    obs.findings.history.reverse()
    obs.findings.impacts.reverse()
    obs.findings.impacts[0]!.excluded.vehicles.reverse()
    await revise(files, 7, obs)
    expect((await check(...files)).ok).toBe(true)
  })
})
function sandbox<T>(body: (dir: string) => T) {
  const dir = mkdtempSync(join(tmpdir(), 'sec-ir-'))
  try {
    return body(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
const reader = resolve('scripts/read-independent.py')
function python(packet: Uint8Array) {
  return sandbox((dir) => {
    writeFileSync(join(dir, 'packet'), packet)
    return spawnSync(
      'python3',
      [
        '-I',
        '-O',
        reader,
        'LAB-D',
        '2026-12-30T16:00:00Z',
        'packet',
        resolve(source + 'revocation.json'),
        resolve(folder + 'previous.revocation.json'),
      ],
      { cwd: dir, encoding: 'utf8' },
    )
  })
}
describe('E7.2c · separate reader, no workspace or expected answer', () => {
  it('follows a relocated map across the next HEX bank independently of private CDFX metadata', () => {
    const { originals } = JSON.parse(read(current + 'sources.json').toString())
    const run = () =>
      spawnSync(
        'python3',
        [
          '-I',
          '-O',
          '-c',
          "import json,sys,runpy; measure=runpy.run_path(sys.argv[1])['measure']; print(json.dumps(measure(json.load(sys.stdin))))",
          reader,
        ],
        { encoding: 'utf8', input: JSON.stringify(originals) },
      )
    originals.a2l = originals.a2l.replace('0xFFF8', '0x1FFF8')
    for (const key of ['baseline', 'image'])
      originals[key] =
        ':020000040001F9\n' + originals[key].replace(':020000040001F9', ':020000040002F8')
    // Old capture still says 300 Nm. With stale addresses it cannot be accepted.
    const rejected = run()
    expect(rejected.status).not.toBe(0)
    expect(rejected.stderr).toContain('CAPTURE')
    const capture = JSON.parse(originals.capture)
    for (const cell of capture.values) cell.address += 0x10000
    originals.capture = JSON.stringify(capture)
    const moved = run()
    expect(moved.status, moved.stderr).toBe(0)
    const cells = JSON.parse(moved.stdout)
    expect(cells).toHaveLength(11)
    expect(cells[9]).toMatchObject({
      key: 'Torque[4]',
      address: 0x20008,
      physical: '300',
      raw: '300',
      before: '280',
    })
  })
  it('separates invalid JSON and a missing raw reading from a contradictory observation', async () => {
    const { files, obs } = await fixture()
    Reflect.deleteProperty(obs.findings.plans[0]!.cells[0]!, 'raw')
    await revise(files, 7, obs)
    expect((await check(...files)).issue).toEqual({ code: 'INPUT', field: 'reading' })
    const duplicate = Buffer.from(
      read(folder + 'reading.json')
        .toString()
        .replace('"raw": "100"', '"raw":"99", "\\u0072aw":"100"'),
    )
    files[7] = duplicate
    files[6] = await pin(duplicate)
    expect((await check(...files)).issue).toEqual({ code: 'INPUT', field: 'reading' })
  })
  it('regenerates the independent reading from three inputs under Python -I -O', async () => {
    const { files, obs } = await fixture()
    const run = python(files[3]!)
    expect(run.status, run.stderr + run.stdout.slice(0, 200)).toBe(0)
    expect(run.stdout).toEqual(read(folder + 'reading.json').toString())
    expect(obs.readerSha256).toBe(await sha(read(reader)))
  })
  it.each(['checksum', 'address', 'axes', 'cdfx', 'layout', 'history'])(
    'rejects a reindexed %s fault before issuing an observation',
    async (fault) => {
      const { files } = await fixture()
      const doc = parse<EvidencePackage>(files[3]!)
      const i = fault === 'history' ? 4 : 3,
        entry = doc.files[i]!
      const body = JSON.parse(entry.text)
      if (fault === 'history') body.releases[1].checkSha256 = body.releases[0].checkSha256
      else {
        const o = body.originals,
          cap = JSON.parse(o.capture)
        if (fault === 'address') cap.values[1].address += 2
        if (fault === 'axes') cap.values[1].axes[0].value = '1501'
        if (fault === 'address' || fault === 'axes') o.capture = JSON.stringify(cap)
        if (fault === 'checksum') o.image = o.image.replace('003C27', '003C28')
        if (fault === 'cdfx') o.handoff = o.handoff.replace('<V>300</V>', '<V>301</V>')
        if (fault === 'layout') o.a2l = o.a2l.replace('ROW_DIR', 'COLUMN_DIR')
      }
      entry.text = JSON.stringify(body)
      const m = doc.manifest[i]!
      m.size = Buffer.byteLength(entry.text)
      m.sha256 = await sha(entry.text)
      doc.manifestSha256 = await sha(
        canonical({ scope: doc.scope, format: doc.format, manifest: doc.manifest }),
      )
      const run = python(encode(doc))
      expect(run.status).toBe(2)
      expect(run.stdout).not.toContain('findings')
      expect(JSON.parse(run.stdout).issue).toBe(
        (
          {
            history: 'HISTORY',
            checksum: 'HEX',
            address: 'CAPTURE',
            axes: 'CAPTURE',
            cdfx: 'CDFX',
            layout: 'A2L',
          } as Record<string, string>
        )[fault],
      )
    },
  )
  it('keeps strict, versioned schemas synchronised', async () => {
    const { ref, obs } = await fixture()
    for (const [name, schema, data] of [
      ['reference', referenceSchema, ref],
      ['reading', readingSchema, obs],
    ] as const) {
      expect(schema.parse(data)).toEqual(data)
      expect(parse(read('contracts/e7/review-' + name + '.schema.json'))).toEqual(
        z.toJSONSchema(schema),
      )
    }
  })
  it('uses the same bounded files and findings in the CLI with distinct exit codes', async () => {
    const { files, obs } = await fixture()
    const result = await check(...files)
    sandbox((dir) => {
      const names = files.map((data, i) => {
        writeFileSync(join(dir, String(i)), data)
        return String(i)
      })
      const run = (args: string[]) =>
        spawnSync(process.execPath, [resolve('scripts/check-independent-review.mjs'), ...args], {
          cwd: dir,
          encoding: 'utf8',
        })
      const ok = run(names)
      expect(ok.status, ok.stderr + ok.stdout.slice(0, 200)).toBe(0)
      expect(JSON.parse(ok.stdout)).toEqual({ version: 1, ...result })
      writeFileSync(join(dir, '7'), encode({ ...obs, reviewer: 'Other' }))
      const stop = run(names)
      expect(stop.status).toBe(2)
      expect(JSON.parse(stop.stdout).issue.code).toBe('PIN')
      expect(run(names.slice(1)).status).toBe(1)
    })
  }, 15000)
})

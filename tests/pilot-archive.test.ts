import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { canonical } from '../src/digest'
import { readHandoff } from '../contracts/e8/pilot-handoff'
import {
  archiveSchema,
  createPilotArchive,
  readPilotArchive,
  maxBytes,
  type PilotArchive,
} from '../contracts/e8/pilot-archive'
import plan from '../contracts/e8/archive-plan.json'

const read = (path: string) => readFileSync(path)
const form = read('examples/e8/pilot-handoff.json')
const reference = 'examples/e8/pilot-archive.json'
const sample = (): PilotArchive => JSON.parse(read(reference).toString())
const bytes = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n')
const digest = (input: string | Uint8Array) => createHash('sha256').update(input).digest('hex')
const boundary = {
  purpose: 'rehearsal-only',
  operatingApproval: null,
  license: null,
  independentSignature: null,
}
const sources = [
  'examples/e7/cold/trace.json',
  'examples/e7/cold/controller.txt',
  'examples/e7/cold/engine.a2l',
  'examples/e7/cold/winter.cdfx',
  'examples/e7/cold/return.cdfx',
  'contracts/e7/change-plan.json',
  'examples/e7/qualification-kit.json',
  'contracts/e7/qualification-plan.json',
  'contracts/e8/handoff-plan.json',
  'examples/e8/handoff-records.json',
  'examples/e8/pilot-handoff.json',
]
function reindex(doc: PilotArchive) {
  doc.manifest = doc.files.map(({ name, text }) => ({
    name,
    size: Buffer.byteLength(text),
    sha256: digest(text),
  }))
  doc.manifestSha256 = digest(canonical(doc.manifest))
}
async function reject(change: (d: PilotArchive) => void, code: string, refresh = false) {
  const d = sample()
  change(d)
  if (refresh) reindex(d)
  const r = await readPilotArchive(bytes(d))
  expect(r).toMatchObject({ ...boundary, ok: false, issue: { code } })
  expect(r).not.toHaveProperty('handoff')
  return r
}
describe('P4.33 · a second session receives the pilot archive', () => {
  it('rebuilds the same archive with all twelve original files and the exact E8 report', async () => {
    const exported = await createPilotArchive(form)
    expect(Buffer.from(exported).equals(read(reference))).toBe(true)
    const doc = archiveSchema.parse(sample())
    const expected = sources.map((p) => ({ name: p.split('/').pop()!, text: read(p).toString() }))
    const handoff = { version: 1, ...(await readHandoff(form)) }
    expected.push({ name: 'pilot-handoff-report.json', text: bytes(handoff).toString() })
    expect(doc.files).toEqual(expected)
    expect(doc.planSha256).toBe(digest(canonical(plan)))
    const check = sample()
    reindex(check)
    expect(doc).toEqual(check)
    expect(await readPilotArchive(exported)).toMatchObject({
      ...boundary,
      ok: true,
      required: 12,
      complete: 12,
      inputSha256: digest(exported),
      handoff,
    })
  })
  it('keeps the downloadable schema aligned', () => {
    expect(z.toJSONSchema(archiveSchema)).toEqual(
      JSON.parse(read('contracts/e8/pilot-archive.schema.json').toString()),
    )
    expect(archiveSchema.parse(sample())).toEqual(sample())
  })
})

describe('E8 · a manifest is not a trusted source', () => {
  it.each(['manifest', 'files'] as const)(
    'checks the exact %s inventory, including order and duplicates',
    async (key) => {
      for (let i = 0; i < 12; i++) {
        await reject((d) => d[key].splice(i, 1), 'MISSING')
        await reject((d) => {
          const entries: { name: string }[] = d[key]
          entries.splice(i, 0, entries[i]!)
        }, 'DUPLICATE')
      }
      await reject((d) => d[key].reverse(), 'ORDER')
      await reject((d) => {
        const entries: { name: string }[] = d[key]
        entries.push({ ...entries[0]!, name: 'extra.txt' })
      }, 'EXTRA')
    },
  )
  it('stops alias names, paths and unexpected files without returning their names or contents', async () => {
    for (const name of [
      '../trace.json',
      './trace.json',
      'TRACE.json',
      'trace.json ',
      'other/trace.json',
      '__proto__',
      'unlisted.txt',
    ]) {
      const r = await reject(
        (d) => {
          d.files[0]!.name = name
          d.files[0]!.text = 'private placeholder'
        },
        'EXTRA',
        true,
      )
      expect(JSON.stringify(r)).not.toContain('private placeholder')
      expect(JSON.stringify(r)).not.toContain(name)
    }
  })
  it('checks original bytes and independently pinned digests of all ten fixed files after reindexing', async () => {
    for (let i = 0; i < 10; i++) {
      const change = (d: PilotArchive) => {
        d.files[i]!.text += ' '
      }
      await reject(change, 'SIZE')
      const r = await reject(change, 'SOURCE', true)
      expect(r.issue?.file).toBe(sample().files[i]!.name)
    }
  })
  it('blocks a different project even if the file, the whole inventory and its digest agree', async () => {
    await reject(
      (d) => {
        d.files[0]!.text = d.files[0]!.text.replace('OrionCold', 'OrionElse')
      },
      'SOURCE',
      true,
    )
  })
  it('does not silently replace the archived A2L or the CDFX return by the bundled copy', async () => {
    await reject(
      (d) => {
        d.files[2]!.text = d.files[2]!.text.replaceAll('\n', '\r\n')
      },
      'SOURCE',
      true,
    )
    await reject(
      (d) => {
        d.files[4]!.text = d.files[3]!.text
      },
      'SOURCE',
      true,
    )
  })
  it('cannot attach a new digest to a historical report or a new handoff', async () => {
    for (const alter of [
      (s: string) => s.replace('"ok": true', '"ok": false'),
      (s: string) => s.replace('"rtoSeconds": 1080', '"rtoSeconds": 1081'),
      (s: string) => s.replace('"operatingApproval": null', '"operatingApproval": true'),
      (s: string) => s.trimEnd(),
    ]) {
      const r = await reject(
        (d) => {
          d.files[11]!.text = alter(d.files[11]!.text)
        },
        'REPORT',
        true,
      )
      expect(r.issue?.file).toBe('pilot-handoff-report.json')
    }
    await reject(
      (d) => {
        d.files[10]!.text += ' '
      },
      'REPORT',
      true,
    )
  })
  it('checks each declaration separately, including byte length rather than character count', async () => {
    const r = sample().files[6]!.text
    expect(Buffer.byteLength(r)).toBeGreaterThan(r.length)
    await reject((d) => {
      d.files[0]!.text = '!' + d.files[0]!.text.slice(1)
    }, 'DIGEST')
    await reject((d) => {
      d.manifest[6]!.size = r.length
      d.manifestSha256 = digest(canonical(d.manifest))
    }, 'SIZE')
    await reject((d) => {
      d.manifest[4]!.sha256 = '0'.repeat(64)
      d.manifestSha256 = digest(canonical(d.manifest))
    }, 'DIGEST')
    await reject((d) => {
      d.manifestSha256 = '0'.repeat(64)
    }, 'MANIFEST')
  })
  it.each(['projectId', 'tenantId', 'orderId', 'build', 'target', 'mode'] as const)(
    'rejects a foreign %s on the archive and on its handoff',
    async (field) => {
      await reject(
        (d) => {
          d.context[field] += '-other'
        },
        'CONTEXT',
        true,
      )
      await reject(
        (d) => {
          const f = JSON.parse(d.files[10]!.text)
          f.context[field] += '-other'
          d.files[10]!.text = JSON.stringify(f)
        },
        'FORM',
        true,
      )
    },
  )
  it('rejects a false plan even if the enclosed handoff plan has been reindexed', async () => {
    await reject(
      (d) => {
        d.planSha256 = 'a'.repeat(64)
      },
      'PLAN',
      true,
    )
    await reject(
      (d) => {
        d.files[8]!.text = d.files[8]!.text.replace('1800', '9900')
      },
      'SOURCE',
      true,
    )
  })
  it('does not echo unknowns or return a prior success after malformed input', async () => {
    const pristine = read(reference)
    expect((await readPilotArchive(pristine)).ok).toBe(true)
    for (const raw of [
      Buffer.alloc(0),
      Buffer.from([255]),
      Buffer.alloc(maxBytes + 1),
      Buffer.from('{"profi\\u006ce":"x",' + pristine.toString().slice(1)),
      bytes({ ...sample(), license: 'do not echo' }),
      bytes({ ...sample(), files: [...sample().files, { name: 'x', text: '\ud800' }] }),
    ]) {
      expect(await readPilotArchive(raw)).toEqual({
        ...boundary,
        ok: false,
        issue: { code: 'INPUT' },
      })
    }
  })
  it('fails closed on duplicate keys, additional fields and unknown content in the nested form', async () => {
    for (const s of [
      '{"profile":"x",' + form.toString().slice(1),
      form.toString().replace('CAL', 'unknown owner'),
      form.toString().replace('"license": null', '"license": "no"'),
    ]) {
      await expect(createPilotArchive(Buffer.from(s))).rejects.toThrow()
      await reject(
        (d) => {
          d.files[10]!.text = s
        },
        'FORM',
        true,
      )
    }
  })
})

describe('E8 · replay in isolation', () => {
  it('preserves the input bytes of a different valid exercise and recomputes its specific report', async () => {
    const doc = JSON.parse(form.toString())
    doc.drillId = 'DR-02'
    doc.items[4].evidence = JSON.parse(
      read('contracts/e8/handoff-plan.json').toString(),
    ).proofs.find((p: { id: string }) => p.id === 'DR-02')
    const custom = Buffer.from(JSON.stringify(doc))
    const archive = await createPilotArchive(custom)
    expect(JSON.parse(Buffer.from(archive).toString()).files[10].text).toBe(custom.toString())
    const result = await readPilotArchive(archive)
    expect(result).toMatchObject({
      ok: true,
      handoff: {
        ...(await readHandoff(custom)),
        recovery: { drillId: 'DR-02', rtoSeconds: 1800, rpoSeconds: 300 },
      },
    })
  })
  it('recognises a consistent blocked return even at six of six and refuses to replace its report', async () => {
    const d = JSON.parse(form.toString())
    d.deviations[0].state = 'open'
    d.deviations[0].resolution = null
    const archived = await createPilotArchive(bytes(d))
    const r = await readPilotArchive(archived)
    expect(r).toMatchObject({
      ...boundary,
      ok: false,
      complete: 12,
      issue: { code: 'BLOCKED' },
      handoff: { ...boundary, ok: false, complete: 6, issue: { code: 'DEVIATION' } },
    })
    const changed = archiveSchema.parse(JSON.parse(Buffer.from(archived).toString()))
    changed.files[11] = sample().files[11]!
    reindex(changed)
    const result = await readPilotArchive(bytes(changed))
    expect(result.issue?.code).toBe('REPORT')
    expect(result).not.toHaveProperty('handoff')
  })
  it('never promotes an open draft and never leaks references between repeated checks', async () => {
    const raw = await createPilotArchive(read('examples/e8/pilot-handoff-template.json'))
    expect(await readPilotArchive(raw)).toMatchObject({
      ok: false,
      issue: { code: 'BLOCKED' },
      handoff: { complete: 0 },
    })
    const first = await readPilotArchive(read(reference))
    if (!('handoff' in first)) throw Error()
    first.handoff.targets.rtoSeconds = 1
    expect(await readPilotArchive(read(reference))).toMatchObject({
      ok: true,
      handoff: { targets: { rtoSeconds: 1800 } },
    })
  })
})
describe('E8 · CLI interoperability', () => {
  const cli = (name: string, ...args: string[]) =>
    spawnSync(process.execPath, ['scripts/' + name + '-archive.mjs', ...args], { encoding: 'utf8' })
  it('produces the same deterministic example from the CLI', () => {
    const r = cli('export', 'examples/e8/pilot-handoff.json')
    expect(r.status, r.stderr).toBe(0)
    expect(r.stdout).toBe(read(reference).toString())
  })
  it('emits the exact shared verdict', async () => {
    const r = cli('check', reference)
    expect(r.status, r.stderr).toBe(0)
    expect(JSON.parse(r.stdout)).toEqual({
      version: 1,
      ...(await readPilotArchive(read(reference))),
    })
  })
  it('reports input errors without a path or a partial export', () => {
    const r = cli('export', 'examples/e7/cold/trace.json')
    expect(r.status).toBe(1)
    expect(r.stdout).toBe('')
    expect(r.stderr).not.toContain('trace.json')
  })
})

describe('E8 · separate comparison of the exact delivery', () => {
  it('distinguishes a byte-different but internally valid archive for the same project', async () => {
    const data = read(reference)
    const receipt = Buffer.from(digest(data) + '\n')
    const alt = await createPilotArchive(Buffer.from(form.toString().trimEnd()))
    expect(await readPilotArchive(data, receipt)).toMatchObject({ ok: true, receiptMatched: true })
    expect(await readPilotArchive(alt)).toMatchObject({ ok: true, receiptMatched: null })
    const result = await readPilotArchive(alt, receipt)
    expect(result).toEqual({ ...boundary, ok: false, issue: { code: 'RECEIPT' } })
  })
  it('rejects blank, malformed and ambiguous receipts with no prior findings', async () => {
    for (const raw of [
      '',
      'G'.repeat(64),
      digest(form) + '\n' + digest(form),
      '0'.repeat(64) + '\n\n',
    ]) {
      expect(await readPilotArchive(read(reference), Buffer.from(raw))).toEqual({
        ...boundary,
        ok: false,
        issue: { code: 'INPUT', file: 'pilot-archive.sha256' },
      })
    }
  })
  it('checks a separately supplied receipt with the CLI', () => {
    const proof = 'examples/e8/pilot-archive.sha256'
    expect(read(proof).toString()).toBe(digest(read(reference)) + '\n')
    const run = spawnSync(process.execPath, ['scripts/check-archive.mjs', reference, proof], {
      encoding: 'utf8',
    })
    expect(run.status, run.stderr).toBe(0)
    expect(JSON.parse(run.stdout)).toMatchObject({ ok: true, receiptMatched: true })
  })
  it('verifies a snapshot of the bytes received even if the caller reuses its buffer', async () => {
    const raw = read(reference),
      expected = digest(raw)
    const result = readPilotArchive(raw)
    raw.fill(0)
    expect(await result).toMatchObject({ ok: true, inputSha256: expected })
  })
})

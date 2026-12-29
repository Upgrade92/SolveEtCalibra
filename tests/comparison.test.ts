import { describe, it, expect } from 'vitest'
import { demo } from '../src/reports'
import { head, tip, sha, type Project } from '../src/core'
import { toJSON } from '../src/database'
import { harness } from './readonly'
import { create, seed, send, source, write } from './fixture'

function compare(p: Project, first: string, second = first) {
  return {
    op: 'compare',
    v: first,
    expected: tip(p),
    a: { variant: first },
    b: { variant: second },
  } as const
}
describe('read-only comparison', () => {
  it('separates value, metadata and homologation changes without altering the project', async () => {
    const p = await demo(),
      before = toJSON(p),
      run = harness(p),
      q = compare(p, 'Basis', 'Winter')
    const result = await run(q)
    expect(result.counts).toEqual({
      all: 32,
      changed: 3,
      values: 2,
      metadata: 1,
      schema: 0,
      regulated: 1,
    })
    expect(result.items.map((x) => x.key)).toEqual(['EgrLimit', 'IdleSpeed', 'StartSpeed'])
    expect(result.items[1]).toMatchObject({
      a: { raw: 800, value: 800, unit: 'rpm' },
      b: { raw: 900, value: 900 },
      delta: 100,
    })
    expect(result.items[0]?.metadata.map((c) => c.name)).toEqual([
      'Label',
      'RXSWIN',
      'Regulation Number',
    ])
    expect(
      (await run({ ...q, a: q.b, b: q.a, filter: 'values', search: 'iDle' })).items[0]?.delta,
    ).toBe(-100)
    expect((await run({ ...q, filter: 'regulated' })).total).toBe(1)
    expect((await run({ ...q, b: q.a })).total).toBe(0)
    expect(JSON.stringify(result)).not.toMatch(/ASAP2_VERSION|"patch"|"history"/)
    expect(toJSON(p)).toEqual(before)
  })
  it('limits historical picks to the specified lineage and xCU and rejects stale reads', async () => {
    const p = await demo(),
      run = harness(p),
      q = compare(p, 'Basis', 'Winter')
    const list = await run({
      op: 'revisions',
      v: q.v,
      expected: q.expected,
      variant: 'Winter',
      offset: 0,
    })
    expect(list.items.map((x) => x.variant)).toEqual(['Winter', 'Basis', 'Basis', 'Basis', 'Basis'])
    const base = list.items[1]!.hash
    expect(base).toBe(p.variants.Winter!.base)
    expect(
      (await run({ ...q, a: { ...q.a, hash: base }, search: 'IdleSpeed' })).items[0]?.delta,
    ).toBe(120)
    await expect(run({ ...q, a: { ...q.a, hash: head(p, 'Winter').hash } })).rejects.toThrow(
      'REVISION',
    )
    await expect(run({ ...q, b: { variant: 'Getriebe' } })).rejects.toThrow('XCU')
    await expect(run({ ...q, expected: 'obsolete' })).rejects.toThrow('STALE')
    await expect(run({ ...q, offset: -1 })).rejects.toThrow('VALIDATION')
  })
  it('preserves zero and missing values and never subtracts across incompatible units', async () => {
    let p = await create()
    const start = head(p, 'Base').hash
    p = await write(p, { X: 0, Y: 2 })
    const mid = head(p, 'Base').hash
    p = await send(p, {
      kind: 'migrate',
      v: 'Base',
      source: source('X', 'Z', 30).replace('0 250 /end', '0 250 PHYS_UNIT "ms" /end'),
    })
    p = await write(p, { X: 10 })
    const run = harness(p),
      q = compare(p, 'Base')
    const filled = await run({ ...q, a: { ...q.a, hash: start }, b: { ...q.b, hash: mid } })
    expect(filled.items[0]?.a?.raw).toBeUndefined()
    expect(filled.items[0]?.b?.value).toBe(0)
    expect(filled.items[0]?.delta).toBeUndefined()
    const result = await run({ ...q, a: { ...q.a, hash: mid }, filter: 'schema' })
    expect(result.items.map((x) => [x.key, x.schema])).toEqual([
      ['X', 'TYPE_CHANGED'],
      ['Y', 'REMOVED'],
      ['Z', 'ADDED'],
    ])
    expect(result.items[0]?.delta).toBeUndefined()
    expect(result.items[2]?.a).toBeUndefined()
    expect(result.items[2]?.b?.raw).toBeUndefined()
  })
  it('can compare across a pure relocation while keeping physical deltas meaningful', async () => {
    let p = await seed()
    const hash = head(p, 'Base').hash
    p = await send(p, { kind: 'migrate', v: 'Base', source: source('X', 'Y', 30) })
    p = await write(p, { X: 8 })
    const q = compare(p, 'Base'),
      result = await harness(p)({ ...q, a: { ...q.a, hash } })
    expect(result.items[0]).toMatchObject({
      schema: 'MODIFIED',
      delta: 7,
      a: { addr: 16 },
      b: { addr: 30 },
    })
    expect(result.counts).toMatchObject({ values: 1, schema: 2, changed: 2 })
  })
  it('paginates revisions and rows and hashes the entire filtered CSV with both revision IDs', async () => {
    const template = source(),
      line = template.split('\n').find((x) => x.includes(' X "Speed"'))!
    const extra = Array.from({ length: 35 }, (_, i) =>
      line.replace(' X ', ' K' + i + ' ').replace('VALUE 16', 'VALUE ' + (30 + i)),
    )
    let p = await send(await seed(), {
      kind: 'migrate',
      v: 'Base',
      source: template.replace(line, [line, ...extra].join('\n')),
    })
    const hash = head(p, 'Base').hash
    for (let i = 0; i < 35; i++) p = await write(p, { ['K' + i]: i })
    const run = harness(p),
      request = compare(p, 'Base'),
      q = { ...request, a: { ...request.a, hash }, search: 'K' }
    const result = await run(q)
    expect(result.total).toBe(35)
    expect(result.items).toHaveLength(20)
    expect((await run({ ...q, offset: 20 })).items).toHaveLength(15)
    expect(
      (await run({ op: 'revisions', v: q.v, expected: q.expected, variant: 'Base', offset: 30 }))
        .items,
    ).toHaveLength(8)
    const output = await run({ ...q, op: 'compareExport' })
    const csv = new TextDecoder().decode(output.bytes)
    expect(csv.split('\r\n')).toHaveLength(36)
    expect(csv).toContain(hash)
    expect(csv).toContain(head(p, 'Base').hash)
    expect(csv).not.toContain('"X"')
    expect(output.hash).toEqual(await sha(output.bytes))
  })
})

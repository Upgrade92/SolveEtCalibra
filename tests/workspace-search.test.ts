import { describe, expect, it, vi } from 'vitest'
import { tip, head, sha, type Project } from '../src/core'
import { demo } from '../src/reports'
import { createSession } from '../src/session'
import { primary } from '../src/projects'
import { searchExamples } from '../src/search-examples'
import { searchPageSize, type SearchGroup, type SearchQuery } from '../src/workspace-search'
import { seed, send, source } from './fixture'

const other = { id: 'aaaabbbb-cccc-4eee-8fff-123456789abc', label: 'Orion GT' }
function reader(p: Project, exampleOnly = false) {
  const deny = vi.fn(async (): Promise<never> => {
    throw Error('unexpected project access')
  })
  const list = vi.fn(async () => [primary, other])
  const session = createSession(p, {
    exampleOnly,
    storage: 'test',
    save: deny,
    load: deny,
    encode: () => {
      throw Error('no export')
    },
    projects: { entry: primary, list, create: deny },
  })
  const v = Object.keys(p.variants)[0]!
  const find = (term: string, options: Partial<SearchQuery> = {}, expected = tip(p), variant = v) =>
    session({
      op: 'workspaceSearch',
      v: variant,
      expected,
      term,
      ...options,
    }) as Promise<SearchGroup[]>
  return { find, deny, list, session, v }
}
describe('UX.02 · workspace search', () => {
  it('resolves an exact active parameter by ID, both example labels and its address', async () => {
    const p = await demo(),
      { find } = reader(p)
    for (const q of [' IdleSpeed ', 'idle speed', 'LEERLAUFDREHZAHL']) {
      const group = (await find(q)).find((g) => g.kind === 'parameter')!
      expect(group.items[0]).toMatchObject({
        kind: 'parameter',
        id: 'IdleSpeed',
        title: 'Leerlaufdrehzahl',
        offset: 0,
      })
    }
    const hit = (await find('idlespeed', { group: 'parameter' }))[0]!.items[0]!
    if (hit.kind !== 'parameter') throw Error('parameter')
    expect((await find(hit.address, { group: 'parameter' }))[0]!.items[0]).toEqual(hit)
    expect(await find('ShiftUp', { group: 'parameter' })).toEqual([])
  })
  it('keeps duplicate names distinct by source and reads only catalogue metadata of other projects', async () => {
    const p = await demo(),
      before = JSON.stringify(p),
      { find, list, deny } = reader(p)
    const result = await find('Orion GT', { group: 'project' })
    expect(result[0]!.items).toEqual(
      expect.arrayContaining([
        { kind: 'project', id: 'default', label: 'Stammprojekt', active: true },
        { kind: 'project', ...other, active: false },
      ]),
    )
    expect(await find(other.id, { group: 'project' })).toMatchObject([
      { total: 1, items: [{ id: other.id }] },
    ])
    expect(list).toHaveBeenCalledTimes(2)
    expect(deny).not.toHaveBeenCalled()
    expect(JSON.stringify(p)).toEqual(before)
    expect(JSON.stringify(result)).not.toMatch(/CHARACTERISTIC|patch|"log"|"source"/)
  })
  it('keeps real tasks, journal evidence and the CR-291 example separate, including another variant', async () => {
    let p = await send(await seed(), { kind: 'branch', v: 'Base', id: 'Fork' })
    p = await send(p, {
      kind: 'createTask',
      id: 'CR-291',
      title: 'Drehzahl prüfen',
      group: 'Drive',
      v: 'Fork',
      owner: 'pilot',
    })
    const { find, session, deny, v } = reader(p)
    const result = await find('CR-291')
    expect(result.find((g) => g.kind === 'task')?.items).toMatchObject([
      { id: 'CR-291', title: 'Drehzahl prüfen', v: 'Fork', status: 'open' },
    ])
    expect(result.find((g) => g.kind === 'evidence')?.items).toMatchObject([
      { id: tip(p), v: 'Fork' },
    ])
    expect((await find('DREHZAHL PRÜFEN', { group: 'task' }))[0]?.total).toBe(1)
    expect((await find(tip(p).slice(0, 16)))[0]?.items[0]).toMatchObject({
      kind: 'evidence',
      id: tip(p),
    })
    for (const text of ['Task created', 'Aufgabe angelegt'])
      expect((await find(text, { group: 'evidence' }))[0]?.items[0]?.id).toBe(tip(p))
    expect(searchExamples('cr-291')).toContain('Ein Auftrag, zwei Fahrzeugstände')
    expect(searchExamples('cr-291')).toContain('Geführte Änderung')
    expect(searchExamples('IMP-291')).toEqual(['Geführte Änderung'])
    expect(searchExamples('Pilotarchiv')).toEqual(searchExamples('Pilot archive'))
    expect(searchExamples('Pilot archive')).toContain('Pilotarchiv')
    for (const q of ['INC-291', 'DR-01', 'Runbook', 'Rücknahme', 'rollback', 'P4.34'])
      expect(searchExamples(q)).toContain('Störung und Rücknahme')
    for (const q of ['E7.2c', 'Gegenprüfung', 'Independent review', 'Sollbefund', 'RV-16'])
      expect(searchExamples(q)).toContain('Unabhängige Gegenprüfung')
    for (const q of ['Nachweispaket', 'Widerruf', 'RV-17', 'revocation'])
      expect(searchExamples(q)).toContain('Nachweispaket & Widerruf')
    for (const q of ['Boreal', 'Solstice', 'Prüfplan', 'evidence plan'])
      expect(searchExamples(q)).toContain('Nachweiskette prüfen')
    for (const q of ['Rücklesung', 'readback', 'INCA', 'CANape'])
      expect(searchExamples(q)).toContain('Gegenimport prüfen')
    for (const q of ['IR-42', 'E7.1b', 'Full image readback', 'Vollabbild'])
      expect(searchExamples(q)).toContain('Vollabbild abgleichen')
    for (const q of ['RC-31', 'E7.1c', 'Readback corpus', 'Prüfkorpus'])
      expect(searchExamples(q)).toContain('Rücklesungen bündeln')
    expect(await session({ op: 'open' })).toMatchObject({ v, tip: tip(p) })
    expect(deny).not.toHaveBeenCalled()
  })
  it('ranks an exact ID beyond the first page first and locates the actual catalogue page', async () => {
    const p = await demo(),
      { find } = reader(p)
    const groups = await find('0x', { group: 'parameter' })
    const first = groups[0]!
    expect(first.total).toBeGreaterThan(searchPageSize)
    expect(first.items.length).toBe(searchPageSize)
    const next = await find('0x', { group: 'parameter', offset: searchPageSize })
    expect(next[0]!.items[0]?.id).not.toBe(first.items[0]?.id)
    const later = (await find('StartSpeed', { group: 'parameter' }))[0]!.items[0]!
    expect(later).toMatchObject({ id: 'StartSpeed', offset: 8 })
    let tasks = await seed()
    for (let i = 0; i < 12; i++)
      tasks = await send(tasks, {
        kind: 'createTask',
        id: i === 0 ? 'CR-1' : 'CR-1' + i,
        v: 'Base',
        group: 'Drive',
        owner: 'pilot',
        title: 'Planned',
      })
    expect((await reader(tasks).find('CR-1', { group: 'task' }))[0]!.items[0]?.id).toBe('CR-1')
  })
  it('never applies sample aliases to imported A2L or user labels', async () => {
    const p = await send(await seed(), {
      kind: 'create',
      v: 'New',
      xcu: 'Other',
      source: source('IdleSpeed', 'ABC').replace('"Speed"', '"Leerlaufdrehzahl"'),
    })
    const { session, find } = reader(p)
    await session({ op: 'select', v: 'New' })
    expect(await find('Idle speed', {}, tip(p), 'New')).toEqual([])
    expect((await find('IdleSpeed', {}, tip(p), 'New'))[0]?.items[0]).toMatchObject({
      id: 'IdleSpeed',
    })
  })
  it('rejects stale reads, invalid pages and isolated example access before listing other projects', async () => {
    const p = await seed(),
      { find, list } = reader(p)
    await expect(find('Base', {}, 'stale')).rejects.toThrow('STALE')
    await expect(find('Base', {}, tip(p), 'other')).rejects.toThrow('STALE')
    for (const q of ['   ', 'x'.repeat(161)]) await expect(find(q)).rejects.toThrow('VALIDATION')
    await expect(find('x', { offset: -1 })).rejects.toThrow('VALIDATION')
    await expect(find('x', { group: '__proto__' } as unknown as SearchQuery)).rejects.toThrow(
      'VALIDATION',
    )
    expect(list).not.toHaveBeenCalled()
    const isolated = reader(p, true)
    await expect(isolated.find('X')).rejects.toThrow('FORBIDDEN')
    expect(isolated.list).not.toHaveBeenCalled()
  })
})

it('targets one exact event even if another note quotes its full hash, including print', async () => {
  const p = await seed()
  const key = tip(p)
  const later = await send(p, { kind: 'write', v: 'Base', patch: { X: 3 } }, 'pilot', 'See ' + key)
  const { session, v } = reader(later)
  const lookup = { v, expected: tip(later), search: key }
  const all = await session({ op: 'audit', ...lookup, offset: 0 })
  expect(all).toMatchObject({ total: 2 })
  const single = await session({ op: 'audit', ...lookup, offset: 0, exact: true })
  expect(single).toMatchObject({ total: 1, items: [{ hash: key }] })
  const paper = await session({ op: 'print', ...lookup, exact: true })
  expect(paper).toMatchObject([{ hash: key }])
})
it('can resolve a report by its ID or digest, keeping the later withdrawal distinct', async () => {
  const v = 'Base'
  let p = await send(
    await seed(),
    { kind: 'benchPolicy', v, bench: 'Dyno7', setup: 'Cold2', version: 1 },
    'authority',
  )
  const text = JSON.stringify({
    format: 'solve-et-calibra/bench/1',
    id: 'Run01',
    xcu: 'ECM',
    revision: head(p, v).hash,
    policy: p.bench!.policies.ECM!.hash,
    bench: 'Dyno7',
    setup: 'Cold2',
    date: '2026-01-01',
    until: '2099-12-31',
    result: 'pass',
    summary: 'Hidden raw report',
  })
  const digest = await sha(text)
  p = await send(p, { kind: 'benchReport', v, text, digest }, 'authority')
  const linked = tip(p)
  p = await send(p, { kind: 'revokeBench', id: 'Run01', v }, 'authority')
  const { find } = reader(p)
  const hits = await find('RUN01', { group: 'evidence' })
  expect(hits[0]!.items).toMatchObject([
    { id: tip(p), event: 'revokeBench' },
    { id: linked, event: 'benchReport' },
  ])
  expect(JSON.stringify(hits)).not.toContain('Hidden raw report')
  expect((await find(digest))[0]!.items).toMatchObject([{ id: linked, reference: 'Run01' }])
})

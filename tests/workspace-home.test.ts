import { describe, expect, it } from 'vitest'
import { startsAtHome, resumePage, openTasks, destinations, areas } from '../src/workspace-home'
import { seed, send } from './fixture'
import { taskList } from '../src/tasks'
import { translator } from '../src/i18n/locale'

describe('UX.01 · task-based workspace', () => {
  it('starts on the workspace and honours the explicit editor and existing project addresses', () => {
    for (const search of ['', '?lang=en', '?view=unknown'])
      expect(startsAtHome(search, '')).toBe(true)
    expect(startsAtHome('?view=editor&lang=en', '')).toBe(false)
    expect(startsAtHome('?lang=de', '#project=default')).toBe(false)
    expect(startsAtHome('?demo=winter', '')).toBe(false)
  })
  it('resumes only a local work area from this project, never a supplied link or command', () => {
    const seen: string[] = []
    expect(
      resumePage('default', (key) => {
        seen.push(key)
        return 'Vergleich'
      }),
    ).toBe('Vergleich')
    expect(
      resumePage('copy', (key) => {
        seen.push(key)
        return null
      }),
    ).toBe('Kalibrierdaten')
    expect(seen[0]).not.toBe(seen[1])
    for (const text of ['?contract=e8', 'Import', '__proto__', 'https://invalid', ''])
      expect(resumePage('default', () => text)).toBe('Kalibrierdaten')
    expect(
      resumePage('default', () => {
        throw Error('disabled')
      }),
    ).toBe('Kalibrierdaten')
  })
  it('includes review, escalated and active tasks once, leaving completed and cancelled tasks out', () => {
    expect(
      openTasks({ all: 28, open: 2, doing: 3, review: 4, escalated: 5, done: 6, cancelled: 8 }),
    ).toBe(14)
    expect(
      openTasks({ all: 3, open: 0, doing: 0, review: 0, escalated: 0, done: 2, cancelled: 1 }),
    ).toBe(0)
  })
  it('filters the entire task list before paging when opening active work from the dashboard', async () => {
    const initial = await seed()
    const task = {
      kind: 'createTask',
      v: 'Base',
      id: 'A-001',
      title: 'Kaltstart',
      group: 'Drive',
      owner: 'pilot',
    } as const
    const assigned = await send(initial, task)
    const closed = await send(assigned, {
      kind: 'taskAction',
      id: task.id,
      v: task.v,
      action: 'cancel',
      task: assigned.tasks[task.id]!.hash,
    })
    const ready = await send(closed, { ...task, id: 'A-002' })
    const rows = taskList(ready, task.v, {
      user: 'pilot',
      offset: 0,
      project: true,
      status: 'active',
    })
    expect(rows.items.map((x) => x.id)).toEqual(['A-002'])
    expect(rows.counts.all).toBe(2)
    expect(rows.total).toBe(openTasks(rows.counts))
  })
  it('provides six primary destinations and all eighteen independent E6 to E8 sessions with localised URLs', () => {
    expect(areas).toHaveLength(6)
    expect(new Set(areas).size).toBe(6)
    const paths = Object.values(destinations).filter((d) => d.startsWith('./?contract='))
    expect(new Set(paths).size).toBe(18)
    expect(destinations['Störung und Rücknahme']).toBe('./?contract=e8&runbook=1')
    expect(destinations['Unabhängige Gegenprüfung']).toBe('./?contract=e7&review=1')
    expect(destinations['Nachweispaket & Widerruf']).toBe('./?contract=e7&package=1')
    expect(destinations['Nachweiskette prüfen']).toBe('./?contract=e7&plan=1')
    expect(destinations['Gegenimport prüfen']).toBe('./?contract=e7&readback=1')
    expect(destinations['Vollabbild abgleichen']).toBe('./?contract=e7&imageReadback=1')
    expect(destinations['Rücklesungen bündeln']).toBe('./?contract=e7&corpus=1')
    expect(destinations.Pilotarchiv).toBe('./?contract=e8&archive=1')
    expect(destinations['Ein Auftrag, zwei Fahrzeugstände']).toBe('./?contract=e7&trace=1')
    for (const name of [
      ...areas,
      ...(Object.keys(destinations) as (keyof typeof destinations)[]),
    ]) {
      expect(translator('de').tr(name)).toBe(name)
      expect(translator('en').tr(name)).toBeTruthy()
    }
    for (const path of paths) expect(path).not.toMatch(/project|lang|^https/)
  })
})

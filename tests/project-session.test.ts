import { expect, it, vi } from 'vitest'
import { createSession } from '../src/session'
import { primary } from '../src/projects'
import { tip, type Project } from '../src/core'
import { fromJSON, toJSON } from '../src/database'
import type { Request, Replies } from '../src/protocol'
import { seed, source, write } from './fixture'

async function harness(exampleOnly = false) {
  const p = await seed()
  const save = vi.fn(async () => {})
  const create = vi.fn(async (label: string, _next: Project) => ({
    id: crypto.randomUUID(),
    label,
  }))
  const list = vi.fn(async () => [primary])
  const session = createSession(p, {
    storage: 'test',
    exampleOnly,
    save,
    projects: { entry: primary, list, create },
    encode: () => new Uint8Array(),
    load: async (file) => fromJSON(await file.text()),
  })
  const run = <R extends Request>(r: R) => session(r) as Promise<Replies[R['op']]>
  const ctx = { v: 'Base', expected: tip(p) }
  const copy = { op: 'createProject', source: 'copy', label: 'Winter', ...ctx } as const
  return { p, save, create, list, run, ctx, copy }
}

it('binds the project to the worker and returns only a directory entry when copying the saved state', async () => {
  const { p, ctx, run, save, create, copy } = await harness()
  const before = await run({ op: 'open', projectId: primary.id })
  expect(before.project).toEqual(primary)
  await expect(run({ op: 'open', projectId: crypto.randomUUID() })).rejects.toThrow('STALE')
  expect(await run({ op: 'projects', ...ctx })).toEqual([primary])
  await expect(run({ ...copy, expected: 'old' })).rejects.toThrow('STALE')
  const result = await run(copy)
  expect(Object.keys(result).sort()).toEqual(['id', 'label'])
  expect(create).toHaveBeenCalledExactlyOnceWith('Winter', p)
  expect(await run({ op: 'open' })).toEqual(before)
  expect(save).not.toHaveBeenCalled()
})

it('restores a validated snapshot to a new ID only once and keeps a failed preview retryable', async () => {
  const { p, run, ctx, create, save } = await harness()
  const file = toJSON(await write(p, { X: 99 }))
  const stage = (s: string) => run({ op: 'import', ...ctx, file: new File([s], 'saved.json') })
  const { ticket } = await stage(file)
  const restore = {
    op: 'createProject',
    source: 'snapshot',
    ...ctx,
    ticket,
    label: 'Rückspiel',
  } as const
  create.mockRejectedValueOnce(Error('QUOTA'))
  await expect(run(restore)).rejects.toThrow('QUOTA')
  expect((await run({ op: 'open' })).tip).toBe(ctx.expected)
  expect((await run(restore)).label).toBe('Rückspiel')
  expect(toJSON(create.mock.calls[1]![1])).toBe(file)
  await expect(run(restore)).rejects.toThrow('STALE')
  const abandoned = await stage(file)
  await run({ op: 'discard', ticket: abandoned.ticket })
  await expect(run({ ...restore, ticket: abandoned.ticket })).rejects.toThrow('STALE')
  await expect(stage(file.replace('"head":"', '"head":"x'))).rejects.toThrow('HASH')
  expect(create).toHaveBeenCalledTimes(2)
  expect(save).not.toHaveBeenCalled()
})
it('only administrators can start a separate A2L project and the selected module stays isolated', async () => {
  const { run, ctx, create, save } = await harness()
  const { ticket } = await run({
    op: 'import',
    ...ctx,
    file: new File([source('Point')], 'module.a2l'),
  })
  const schema = {
    op: 'createProject',
    ...ctx,
    source: 'schema',
    ticket,
    label: 'Prüfstand',
    id: 'Base',
    xcu: 'Unit',
    user: 'pilot',
    note: 'Ausgangsstand',
  } as const
  await expect(run({ ...schema, source: 'snapshot' })).rejects.toThrow('VALIDATION')
  await expect(run(schema)).rejects.toThrow('FORBIDDEN')
  await expect(run({ ...schema, user: 'admin', note: '' })).rejects.toThrow('COMMENT')
  await run({ ...schema, user: 'admin' })
  const result = create.mock.calls[0]![1]
  expect(result.name).toBe('Prüfstand')
  expect(result.log.map((e) => e.cmd.kind)).toEqual(['rename', 'create'])
  expect(result.variants.Base!.xcu).toBe('Unit')
  expect((await run({ op: 'open' })).first.detail?.key).toBe('X')
  expect(save).not.toHaveBeenCalled()
})
it('the standalone trial cannot list, address or create local projects even with injected services', async () => {
  const { run, ctx, list, create, copy } = await harness(true)
  expect((await run({ op: 'open', example: true })).project).toBeUndefined()
  await expect(run({ op: 'projects', ...ctx })).rejects.toThrow('FORBIDDEN')
  await expect(run(copy)).rejects.toThrow('FORBIDDEN')
  expect(list).not.toHaveBeenCalled()
  expect(create).not.toHaveBeenCalled()
})

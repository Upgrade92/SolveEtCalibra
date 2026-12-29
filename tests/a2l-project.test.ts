import { it, expect } from 'vitest'
import init from 'sql.js'
import { readFileSync } from 'node:fs'
import { seed, send } from './fixture'
import { apply, head, schema, tip, replay, sha, canonical, type Project } from '../src/core'
import { createSession } from '../src/session'
import { fromDB, fromJSON, toDB, toJSON } from '../src/database'
import type { Request, Replies } from '../src/protocol'
import { parseA2L } from '../src/formats'
import { grid } from './exchange-fixture'
import { checkProject } from '../src/checkProject'

const root = 'workshop.a2l'
const files = [root, 'module.inc', 'scales.inc', 'parameters.inc'].map((path) => {
  const text = readFileSync('examples/a2l/' + path, 'utf8')
  return {
    path,
    file: new File(
      [path === 'parameters.inc' ? '\ufeff' + text.replaceAll('\n', '\r\n') : text],
      path,
    ),
  }
})
const base = { v: 'Base', user: 'pilot', note: 'Mehrdateienimport' } as const
function open(p: Project) {
  const exec = createSession(p, {
    storage: 'test',
    save: async (q) => {
      p = q
    },
    encode: () => new Uint8Array(),
    load: async () => p,
  })
  return {
    run: <R extends Request>(r: R) => exec(r) as Promise<Replies[R['op']]>,
    project: () => p,
    context: () => ({ ...base, expected: tip(p) }),
  }
}
it('stages the complete set atomically, enforces roles, discards old tickets and never sends input text in the preview', async () => {
  const initial = await seed()
  const { run, context, project } = open(initial)
  const set = { op: 'importSet', ...context(), root, files } as const
  const first = await run(set)
  expect(first).toMatchObject({ kind: 'schema', count: 11, provenance: { module: 'ECU' } })
  expect(JSON.stringify(first)).not.toContain('ASAP2_VERSION')
  await expect(run({ ...set, files: files.slice(0, 3) })).rejects.toThrow('A2L_MISSING')
  const confirm = { op: 'confirm', action: 'migrate', ...context(), ticket: first.ticket } as const
  await expect(run(confirm)).rejects.toThrow('STALE')
  const second = await run(set)
  await expect(run({ ...confirm, ticket: second.ticket, user: 'engineer' })).rejects.toThrow(
    'FORBIDDEN',
  )
  expect(project()).toBe(initial)
  const result = await run({ ...confirm, ticket: second.ticket })
  expect(result.software.provenance?.files).toHaveLength(4)
  expect(result.first.detail?.origin).toEqual({ path: 'parameters.inc', line: 1, column: 1 })
  expect(schema(project(), head(project(), 'Base')).params).toEqual(parseA2L(grid).params)
  const next = await run({ ...set, ...context(), files: [...files].reverse() })
  await expect(run({ ...confirm, ...context(), ticket: next.ticket })).rejects.toThrow('NO_CHANGE')
})
it('reconstructs from original UTF-8 bytes for replay, CLI, JSON and SQLite, and separates originals from the selected A2L', async () => {
  const { run, context, project } = open(await seed())
  const { ticket } = await run({ op: 'importSet', ...context(), root, files })
  const view = await run({
    op: 'confirm',
    ...context(),
    action: 'add',
    ticket,
    id: 'Set',
    xcu: 'ECU',
  })
  const p = project(),
    sql = await init()
  for (const copy of [
    await replay(p.log),
    await fromJSON(toJSON(p)),
    await fromDB(sql, toDB(sql, p)),
  ]) {
    expect(copy).toEqual(p)
    const { run } = open(copy)
    await run({ op: 'select', v: 'Set' })
    const current = { expected: tip(copy), v: 'Set' }
    const result = await run({ op: 'export', format: 'a2l', ...current })
    expect(result.hash).toBe(view.software.provenance?.expandedSha256)
    expect(parseA2L(new TextDecoder().decode(result.bytes)).params).toEqual(parseA2L(grid).params)
    for (const [index, { path, file }] of files.entries()) {
      const original = await run({ op: 'original', index, ...current })
      expect(original.name).toBe(path)
      expect(original.bytes).toEqual(new Uint8Array(await file.arrayBuffer()))
      expect(original.hash).toBe(await sha(original.bytes))
    }
    await expect(run({ op: 'original', ...current, index: -1 })).rejects.toThrow('UNKNOWN')
    const evidence = await run({ op: 'evidence', ...current, hash: view.hash })
    expect(JSON.parse(evidence).provenance.files).toHaveLength(4)
    expect(evidence).not.toContain('/begin MODULE')
  }
  expect((await checkProject(toJSON(p), 'Set', false)).variants).toHaveLength(1)
  const last = structuredClone(p.log.at(-1)!)
  if (last.cmd.kind !== 'create' || typeof last.cmd.source === 'string')
    throw Error('Missing source set')
  const { source } = last.cmd
  source.files[1]!.text += ' // unexpected'
  const { hash, ...body } = last
  expect(hash).toBe(tip(p))
  // Even a freshly recomputed event hash cannot make the stored file digest valid.
  await expect(
    replay([...p.log.slice(0, -1), { ...body, hash: await sha(canonical(body)) }]),
  ).rejects.toThrow('HASH')
  source.files[1]!.text = source.files[1]!.text.replace(' // unexpected', '')
  source.files.splice(2, 2, source.files[3]!, source.files[2]!)
  await expect(apply(await seed(), last.cmd, 'pilot', 'Order', last.at)).rejects.toThrow('HASH')
  const clean = await send(await seed(), { kind: 'migrate', v: 'Base', source: grid })
  expect(schema(clean, head(clean, 'Base')).provenance).toBeUndefined()
})

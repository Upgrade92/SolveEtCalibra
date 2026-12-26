import init from 'sql.js'
import { expect, it, vi } from 'vitest'
import { openProject, primary, type ProjectEntry, type ProjectStore } from '../src/projects'
import { fromDB, toDB } from '../src/database'
import { tip } from '../src/core'
import { seed, write } from './fixture'

function fixture(initial?: Uint8Array) {
  const images = new Map<string, Uint8Array>()
  if (initial) images.set(primary.id, initial)
  const entries: ProjectEntry[] = []
  const store: ProjectStore = {
    lock: (work) => work(),
    entries: async () => structuredClone(entries),
    read: async (id) => images.get(id)?.slice(),
    update: async (id, data) => {
      images.set(id, data.slice())
    },
    insert: async (entry, data) => {
      if (images.has(entry.id)) throw Error('DUPLICATE')
      entries.push(structuredClone(entry))
      images.set(entry.id, data.slice())
    },
  }
  const open = (id = primary.id) => openProject(store, id)
  return { entries, images, store, open }
}

it('keeps the existing SQLite file byte-for-byte, even after 100 switches with matching branch names', async () => {
  const SQL = await init(),
    a = await seed(),
    b = await write(a, { X: 97 })
  const original = toDB(SQL, a),
    changed = toDB(SQL, b)
  const { open, images, store } = fixture(original.slice())
  const update = vi.spyOn(store, 'update')
  const first = await open()
  const copy = await first.create('  Versuch 02  ', first.initial)
  expect(copy.label).toBe('Versuch 02')
  expect(copy.id).not.toBe(primary.id)
  expect(await first.list()).toEqual([primary, copy])
  expect(update).not.toHaveBeenCalled()
  const second = await open(copy.id)
  await second.save(changed)
  for (let i = 0; i < 100; i++) {
    const other = i % 2 !== 0
    const db = await open(other ? copy.id : primary.id)
    expect(db.entry).toEqual(other ? copy : primary)
    expect(Buffer.from(db.initial).equals(other ? changed : original)).toBe(true)
  }
  expect(tip(await fromDB(SQL, (await open(copy.id)).initial))).toBe(tip(b))
  expect(Buffer.from(images.get(primary.id)!).equals(original)).toBe(true)
  expect(update).toHaveBeenCalledTimes(1)
})
it('refuses stale writes and stale copies while another project with identical bytes remains writable', async () => {
  const { open, images } = fixture(Uint8Array.of(1))
  const a = await open(),
    stale = await open()
  const b = await open((await a.create('B', a.initial)).id)
  const staleB = await open(b.entry.id)
  await a.save(Uint8Array.of(2))
  await expect(stale.save(Uint8Array.of(3))).rejects.toThrow('STALE')
  await expect(stale.create('C', stale.initial)).rejects.toThrow('STALE')
  await b.save(Uint8Array.of(4))
  await expect(staleB.save(Uint8Array.of(5))).rejects.toThrow('STALE')
  expect([...images.values()]).toEqual([Uint8Array.of(2), Uint8Array.of(4)])
})
it('rejects invalid IDs, unknown projects and missing registered images without opening or seeding another project', async () => {
  const { open, images, store } = fixture(Uint8Array.of(1))
  const db = await open(),
    entry = await db.create('B', db.initial)
  const read = vi.spyOn(store, 'read')
  for (const id of ['', 'project', '../default', '__proto__', crypto.randomUUID()])
    await expect(open(id)).rejects.toThrow('PROJECT_MISSING')
  expect(read).not.toHaveBeenCalled()
  for (const id of [entry.id, primary.id]) {
    images.delete(id)
    await expect(open(id)).rejects.toThrow('PROJECT_MISSING')
  }
  expect(images.size).toBe(0)
})
it('rejects ambiguous local labels, malformed or duplicate directory records', async () => {
  const { open, entries, images } = fixture(Uint8Array.of(1))
  const db = await open()
  for (const label of ['  ', 'a'.repeat(81), 'A\nB', 'X\u202eY'])
    await expect(db.create(label, db.initial)).rejects.toThrow('PROJECT_LABEL')
  const entry = await db.create('Prüfung', db.initial)
  for (const label of [' PRÜFUNG ', 'Pru\u0308fung', primary.label])
    await expect(db.create(label, db.initial)).rejects.toThrow('DUPLICATE')
  for (const bad of [entry, { ...entry, id: 'project' }, { ...entry, id: crypto.randomUUID() }]) {
    entries.push(bad)
    await expect(open(entry.id)).rejects.toThrow('PROJECT_DIRECTORY')
    entries.pop()
  }
  expect(images.size).toBe(2)
})
it('does not publish an aborted creation or advance the write guard after a failed save', async () => {
  const { open, store, images } = fixture(Uint8Array.of(1))
  const db = await open()
  const copy = await db.create('B', db.initial)
  const b = await open(copy.id)
  vi.spyOn(store, 'insert').mockRejectedValueOnce(new DOMException('abort', 'AbortError'))
  vi.spyOn(store, 'update').mockRejectedValueOnce(new DOMException('quota', 'QuotaExceededError'))
  await expect(db.create('C', db.initial)).rejects.toThrow('abort')
  await expect(b.save(Uint8Array.of(9))).rejects.toThrow('quota')
  expect(await db.list()).toEqual([primary, copy])
  expect([...images.values()]).toEqual([Uint8Array.of(1), Uint8Array.of(1)])
  await b.save(Uint8Array.of(7))
  expect([...images.values()]).toEqual([Uint8Array.of(1), Uint8Array.of(7)])
})
it('blocks orphaned or relabelled handles even when the image itself has not changed', async () => {
  const { open, entries, images } = fixture(Uint8Array.of(1))
  const original = await open()
  const row = await original.create('B', original.initial)
  const b = await open(row.id)
  entries[0]!.label = 'Changed'
  await expect(b.save(Uint8Array.of(2))).rejects.toThrow('STALE')
  entries.pop()
  await expect(b.create('C', b.initial)).rejects.toThrow('STALE')
  expect([...images.values()]).toEqual([Uint8Array.of(1), Uint8Array.of(1)])
})

import { sha } from './core'
import { check } from './image'

export type ProjectEntry = { id: string; label: string }
export const primary: ProjectEntry = { id: 'default', label: 'Stammprojekt' }

// An entry is an immutable local address, independent of the name in the journal.
// insert must commit the address and the image together or neither.
export interface ProjectStore {
  lock<T>(work: () => Promise<T>): Promise<T>
  entries(): Promise<ProjectEntry[]>
  read(id: string): Promise<Uint8Array | undefined>
  update(id: string, data: Uint8Array): Promise<void>
  insert(entry: ProjectEntry, data: Uint8Array): Promise<void>
}

const validId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const validLabel = (label: string) =>
  typeof label === 'string' &&
  label.length > 0 &&
  label.length <= 80 &&
  !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(label) &&
  label === label.trim().normalize()
const key = (label: string) => label.toLowerCase()

export async function directory(store: Pick<ProjectStore, 'entries'>) {
  const entries = await store.entries()
  const labels = new Set([key(primary.label)]),
    ids = new Set<string>()
  for (const row of entries) {
    check(
      row &&
        typeof row.id === 'string' &&
        validId.test(row.id) &&
        !ids.has(row.id) &&
        validLabel(row.label) &&
        !labels.has(key(row.label)),
      'PROJECT_DIRECTORY',
    )
    labels.add(key(row.label))
    ids.add(row.id)
  }
  return [
    primary,
    ...entries.sort((a, b) => a.label.localeCompare(b.label, 'de', { numeric: true })),
  ]
}

export async function registerProject(
  store: Pick<ProjectStore, 'entries' | 'insert' | 'lock'>,
  name: string,
  data: Uint8Array,
  verifySource?: () => Promise<void>,
) {
  return store.lock(async () => {
    const label = name.trim().normalize()
    check(validLabel(label), 'PROJECT_LABEL')
    const rows = await directory(store)
    check(!rows.some((row) => key(row.label) === key(label)), 'DUPLICATE')
    await verifySource?.()
    const entry = { id: crypto.randomUUID(), label }
    await store.insert(entry, data)
    return entry
  })
}

export async function openProject(store: ProjectStore, id: string) {
  const list = () => directory(store)
  const { entry, initial } = await store.lock(async () => {
    const entry = id === primary.id ? primary : (await list()).find((row) => row.id === id)
    check(entry, 'PROJECT_MISSING')
    const initial = await store.read(id)
    check(initial instanceof Uint8Array && initial.length, 'PROJECT_MISSING')
    return { entry, initial }
  })
  let hash = await sha(initial)
  async function current() {
    if (id !== primary.id)
      check(
        (await list()).some((row) => row.id === id && row.label === entry.label),
        'STALE',
      )
    const last = await store.read(id)
    check(last instanceof Uint8Array && (await sha(last)) === hash, 'STALE')
  }
  function save(data: Uint8Array) {
    return store.lock(async () => {
      await current()
      const next = await sha(data)
      await store.update(id, data)
      hash = next
    })
  }
  function create(name: string, data: Uint8Array) {
    return registerProject(store, name, data, current)
  }
  return { entry, initial, list, create, save }
}

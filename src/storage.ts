import { check } from './image'
import {
  directory,
  registerProject,
  openProject,
  primary,
  type ProjectEntry,
  type ProjectStore,
} from './projects'

const key = 'SolveEtCalibra-v1'
const filename = 'solve-et-calibra-v1.sqlite'

async function indexStore() {
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open(key, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('state')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  db.onversionchange = () => db.close()
  function transaction<T>(
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    return new Promise((ok, fail) => {
      const tx = db.transaction('state', mode)
      tx.onabort = () => fail(tx.error ?? Error('ABORT'))
      try {
        const request = work(tx.objectStore('state'))
        tx.oncomplete = () => ok(request.result)
      } catch (e) {
        // A synchronous error on the second request must roll back the first.
        try {
          tx.abort()
        } catch {
          /* already aborted */
        }
        fail(e)
      }
    })
  }
  const get = <T>(name: string): Promise<T | undefined> =>
    transaction('readonly', (s) => s.get(name))
  async function entries(): Promise<ProjectEntry[]> {
    const range = IDBKeyRange.bound('entry:', 'entry;', false, true)
    let keys: IDBRequest<IDBValidKey[]>
    const records: ProjectEntry[] = await transaction('readonly', (s) => {
      keys = s.getAllKeys(range)
      return s.getAll(range)
    })
    return records.map((entry, i) => {
      check(entry && keys.result[i] === 'entry:' + entry.id, 'PROJECT_DIRECTORY')
      return { id: entry.id, label: entry.label }
    })
  }
  const lock: ProjectStore['lock'] = (work) => navigator.locks.request(key, work)
  const insert: ProjectStore['insert'] = async (entry, data) => {
    // Both keys become visible together. A terminated worker can never leave a partial entry.
    await transaction('readwrite', (s) => {
      s.add(entry, 'entry:' + entry.id)
      return s.add(data, 'project:' + entry.id)
    })
  }
  return { transaction, get, entries, lock, insert }
}

export async function restoreSeparate(label: string, data: Uint8Array) {
  return registerProject(await indexStore(), label, data)
}

export async function recoveryProjects() {
  const index = await indexStore()
  return directory(index)
}

async function readFile(dir: FileSystemDirectoryHandle) {
  try {
    const handle = await dir.getFileHandle(filename)
    return new Uint8Array(await (await handle.getFile()).arrayBuffer())
  } catch (e) {
    if (e instanceof DOMException && e.name === 'NotFoundError') return undefined
    throw e
  }
}
async function writeFile(dir: FileSystemDirectoryHandle, data: Uint8Array, create = false) {
  const file = await dir.getFileHandle(filename, { create })
  const out = await file.createWritable()
  try {
    await out.write(Uint8Array.from(data))
    await out.close()
  } catch (e) {
    await out.abort().catch(() => {})
    throw e
  }
}

// The original v1 address stays in place. Never seed on a read of a registered project.
async function openPrimary(
  db: Awaited<ReturnType<typeof indexStore>>,
  seed: () => Promise<Uint8Array>,
) {
  const mode = await db.get<string>('mode')
  check(mode === undefined || mode === 'IndexedDB' || mode === 'OPFS', 'PROJECT_DIRECTORY')
  let dir: FileSystemDirectoryHandle | undefined
  if (mode === 'OPFS') dir = await navigator.storage.getDirectory()
  if (mode !== undefined) return dir
  const previous = await db.get<Uint8Array>('project')
  if (previous === undefined) {
    try {
      dir = await navigator.storage.getDirectory()
      const probe = await dir.getFileHandle('solve-et-calibra-probe', { create: true })
      check(typeof probe.createWritable === 'function', 'OPFS')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') throw error
      dir = undefined
    }
  }
  const existing = dir ? await readFile(dir) : previous
  if (existing === undefined) {
    check(!(await db.entries()).length, 'PROJECT_MISSING')
    const data = await seed()
    if (dir) {
      try {
        await writeFile(dir, data, true)
      } catch (error) {
        // This was an absent file on first use, never a v1 user project.
        await dir.removeEntry(filename).catch(() => {})
        throw error
      }
    } else {
      await db.transaction('readwrite', (s) => {
        s.add(data, 'project')
        return s.add('IndexedDB', 'mode')
      })
      return undefined
    }
  }
  await db.transaction('readwrite', (s) => s.add(dir ? 'OPFS' : 'IndexedDB', 'mode'))
  return dir
}

export async function connect(seed: () => Promise<Uint8Array>, id = primary.id) {
  const db = await indexStore()
  let dir: FileSystemDirectoryHandle | undefined
  let initialized = false
  const store: ProjectStore = {
    lock: db.lock,
    insert: db.insert,
    entries: db.entries,
    async read(id) {
      if (id !== primary.id) return db.get<Uint8Array>('project:' + id)
      if (!initialized) {
        dir = await openPrimary(db, seed)
        initialized = true
      }
      return dir ? readFile(dir) : db.get<Uint8Array>('project')
    },
    async update(id, data) {
      if (id === primary.id && dir) return writeFile(dir, data)
      await db.transaction('readwrite', (s) =>
        s.put(data, id === primary.id ? 'project' : 'project:' + id),
      )
    },
  }
  const opened = await openProject(store, id)
  return { ...opened, storage: dir ? 'OPFS' : 'IndexedDB' }
}

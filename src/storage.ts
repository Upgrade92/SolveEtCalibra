import { check } from './image'
import { sha } from './core'

const key = 'SolveEtCalibra-v1'
async function indexStore() {
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open(key, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('state')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  function access<T>(name: string, value?: T): Promise<T | undefined> {
    return new Promise((ok, fail) => {
      const tx = db.transaction('state', value === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('state')
      const request = value === undefined ? store.get(name) : store.put(value, name)
      tx.oncomplete = () => ok(value ?? request.result)
      tx.onabort = () => fail(tx.error)
    })
  }
  return access
}
export function connect(seed: () => Promise<Uint8Array>) {
  // Choose the backend and create an initial project exactly once across all tabs.
  return navigator.locks.request(key, async () => {
    const access = await indexStore()
    const mode = await access<string>('mode')
    let dir: FileSystemDirectoryHandle | undefined
    if (mode !== 'IndexedDB') {
      try {
        dir = await navigator.storage.getDirectory()
        // Verify that the implementation supports writable, atomically replaced files.
        const probe = await dir.getFileHandle('solve-et-calibra-probe', { create: true })
        check(typeof probe.createWritable === 'function', 'OPFS')
      } catch (err) {
        if (mode === 'OPFS') throw err
        dir = undefined
      }
    }
    const storage = dir ? 'OPFS' : 'IndexedDB'
    if (!mode) await access('mode', storage)
    const filename = 'solve-et-calibra-v1.sqlite'
    const read = async () => {
      if (!dir) return access<Uint8Array>('project')
      try {
        return new Uint8Array(
          await (await (await dir.getFileHandle(filename)).getFile()).arrayBuffer(),
        )
      } catch (e) {
        if (e instanceof DOMException && e.name === 'NotFoundError') return undefined
        throw e
      }
    }
    async function write(data: Uint8Array) {
      if (dir) {
        const file = await dir.getFileHandle(filename, { create: true })
        const out = await file.createWritable()
        await out.write(Uint8Array.from(data))
        await out.close()
      } else await access('project', data)
    }
    let initial = await read()
    if (!initial) {
      initial = await seed()
      await write(initial)
    }
    let hash = await sha(initial)
    function save(data: Uint8Array) {
      return navigator.locks.request(key, async () => {
        const last = await read()
        check(last && (await sha(last)) === hash, 'STALE')
        const next = await sha(data)
        await write(data)
        hash = next
      })
    }
    return { initial, storage, save }
  })
}

import { sha } from '../digest'
import type { Recording } from './format'

// Separate from both project storage and the versioned app-shell caches.
// The service worker never downloads these files during installation.
export const moviePath = (file: string) =>
  (import.meta.env.DEV ? './docs/demos/' : './demos/') + file
const name = () => 'SolveEtCalibra.learn.v1:' + new URL('./', location.href).href
const key = (r: Recording) => new URL(moviePath(r.file), location.href).href

async function local(r: Recording) {
  try {
    return await caches.match(key(r), { cacheName: name() })
  } catch {
    // Private browsing can disable Cache Storage while still allowing playback.
    return undefined
  }
}

export async function saved(r: Recording) {
  return !!(await local(r))
}

export async function readMovie(r: Recording, signal: AbortSignal) {
  const cached = await local(r)
  const response = cached ?? (await fetch(key(r), { cache: 'no-store', signal }))
  if (!response.ok) throw Error('unavailable')
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes.length !== r.bytes || (await sha(bytes)) !== r.sha256) throw Error('mismatch')
  return new Blob([bytes], { type: 'video/webm' })
}

export async function storeMovie(r: Recording, blob: Blob) {
  const cache = await caches.open(name())
  await cache.put(key(r), new Response(blob))
}

export async function removeMovie(r: Recording) {
  const cache = await caches.open(name())
  await cache.delete(key(r))
}

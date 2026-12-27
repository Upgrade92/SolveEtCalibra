import { check } from './image'
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + canonical((value as Record<string, unknown>)[k]))
        .join(',') +
      '}'
    )
  check(value !== undefined && (typeof value !== 'number' || Number.isFinite(value)), 'VALIDATION')
  return JSON.stringify(value)
}
export async function sha(input: string | Uint8Array) {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : Uint8Array.from(input)
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}

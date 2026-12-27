export const maxBytes = 256 * 1024

// JSON.parse can turn a fractional version into an accepted integer. Count the
// digits after the decimal point in the original token, including its exponent.
function roundedInteger(token: string) {
  if (!/[.eE]/.test(token) || !Number.isSafeInteger(Number(token))) return false
  const [mantissa, exponent = '0'] = token.toLowerCase().split('e')
  const places = (mantissa!.split('.')[1]?.length ?? 0) - Number(exponent)
  return places > 0 && /[1-9]/.test(mantissa!.replace('.', '').slice(-places))
}

export function decodeDocument(bytes: Uint8Array) {
  if (!bytes.length || bytes.length > maxBytes) return { error: 'bytes' } as const
  let raw: unknown
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    raw = JSON.parse(text)
    // Each colon outside a JSON string denotes one property. A duplicate,
    // even with escaped spelling, would disappear from the decoded key count.
    let keys = 0
    for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|:|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) {
      if (token === ':') keys++
      else if (token[0] !== '"' && roundedInteger(token)) return { error: 'precision' } as const
    }
    function count(value: unknown, depth: number) {
      if (!value || typeof value !== 'object') return
      if (depth > 12) throw Error('depth')
      if (!Array.isArray(value)) {
        if (Object.hasOwn(value, '__proto__')) throw Error('field')
        keys -= Object.keys(value).length
      }
      for (const field of Object.values(value)) count(field, depth + 1)
    }
    count(raw, 0)
    if (keys !== 0) return { error: 'duplicate' } as const
  } catch {
    return { error: 'json' } as const
  }
  return { value: raw }
}

import { widths, type Kind, type Layout } from './direct-layout'
import { check, type ImageData } from './image'
import type { Schema } from './formats'

// Only the plan participates in cell compatibility. Original padding is private
// to this import and must never be copied over another patch target.
export type RecordPlan = {
  name: string
  base: number
  counts: number[]
  capacity: number[]
  staticLayout: boolean
  counters: { name: string; type: Kind; address: number }[]
  fields: { name: string; address: number; pointer?: number; width?: number }[]
}
type Kept = {
  address: number
  role: 'count' | 'pointer' | 'padding' | 'reserved' | 'unused'
  hex: string
}
export type ResolvedRecord = { plan: RecordPlan; kept: Kept[] }
const product = (n: number[]) => n.reduce((a, b) => a * b, 1)

// One address space per module. Refuse ambiguous segment maps and aliases,
// including aliases into other objects' padding, pointer slots or static tails.
export function recordReader(segments: Schema['info']['segments'], image?: ImageData) {
  const occupied = new Set<number>()
  const records: ResolvedRecord[] = []
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  function resolve(layout: Layout, name: string, base: number, little: boolean) {
    check(image, 'LAYOUT_IMAGE')
    const { bytes } = image
    const { capacity, staticLayout, points, values, ordered, align } = layout
    const counts = [...capacity],
      kept: Kept[] = []
    const plan: RecordPlan = {
      name,
      base,
      counts,
      capacity,
      staticLayout,
      counters: [],
      fields: [],
    }
    if (!records.length) {
      let end = 0
      for (const s of sorted) {
        check(s.start >= end && s.start + s.length <= 2 ** 32, 'LAYOUT_SEGMENT')
        end = s.start + s.length
      }
    }
    let lo = 0,
      hi = sorted.length
    while (lo < hi) {
      const m = (lo + hi) >>> 1
      if (sorted[m]!.start <= base) lo = m + 1
      else hi = m
    }
    const segment = sorted[lo - 1]
    check(segment && base < segment.start + segment.length, 'LAYOUT_SEGMENT')
    const start = segment.start,
      end = start + segment.length
    function claim(address: number, length: number) {
      check(address >= start && address + length <= end, 'LAYOUT_SEGMENT')
      for (let i = address; i < address + length; i++) {
        check(bytes.has(i), 'LAYOUT_INCOMPLETE')
        check(!occupied.has(i), 'ADDRESS')
        occupied.add(i)
      }
    }
    function keep(address: number, length: number, role: Kept['role']) {
      if (!length) return
      let hex = ''
      for (let i = address; i < address + length; i++)
        hex += bytes.get(i)!.toString(16).padStart(2, '0')
      kept.push({ address, role, hex })
    }
    function read(address: number, size: number) {
      let n = 0
      for (let i = 0; i < size; i++) n = n * 256 + bytes.get(address + (little ? size - i - 1 : i))!
      return n
    }
    function alignment(type: Kind) {
      const size = widths[type],
        n = align(type) ?? size
      check(size % n === 0, 'LAYOUT_ALIGNMENT')
      return n
    }
    let cursor = base
    // First bind all slots. Compact fields follow their own counters. A static
    // record uses maximum spans here, so its counts may also come last.
    for (const f of ordered) {
      const slotType = f.pointer ?? f.type,
        size = widths[slotType],
        boundary = alignment(slotType)
      const gap = (boundary - (cursor % boundary)) % boundary
      if (gap) {
        check(cursor !== base && align(slotType) !== undefined, 'LAYOUT_ALIGNMENT')
        claim(cursor, gap)
        keep(cursor, gap, 'padding')
        cursor += gap
      }
      const slot = cursor
      if (!f.direction) {
        claim(slot, size)
        if (f.name === 'RESERVED') keep(slot, size, 'reserved')
        else {
          const axis = f.name === 'NO_AXIS_PTS_X' ? 0 : 1
          const n = read(slot, size)
          check(n > 0 && n <= capacity[axis]!, 'LAYOUT_COUNT')
          counts[axis] = n
          plan.counters.push({ name: f.name, type: f.type, address: slot })
          keep(slot, size, 'count')
        }
        cursor += size
        continue
      }
      const spans = staticLayout ? capacity : counts
      const length = (f === values ? product(spans) : spans[points.indexOf(f)]!) * widths[f.type]
      if (f.pointer) {
        claim(slot, size)
        keep(slot, size, 'pointer')
        f.address = read(slot, size)
        check(f.address > 0 && f.address % alignment(f.type) === 0, 'LAYOUT_POINTER')
        cursor += size
      } else {
        f.address = slot
        cursor += length
      }
      claim(f.address, length)
      plan.fields.push({
        name: f.name,
        address: f.address,
        ...(f.pointer ? { pointer: slot, width: size } : {}),
      })
    }
    // Logical indices stay dense, even when a fixed-size matrix has holes
    // between rows (or columns). Unused cells are opaque bytes, never values.
    const fast = values.direction === 'COLUMN_DIR' && counts.length === 2 ? 1 : 0
    const active = counts[fast]!,
      stride = staticLayout ? capacity[fast]! : active
    const size = widths[values.type]
    if (staticLayout) {
      for (const [i, p] of points.entries())
        if (p) {
          const width = widths[p.type]
          keep(p.address + counts[i]! * width, (capacity[i]! - counts[i]!) * width, 'unused')
        }
      const rows = product(counts) / active
      if (active !== stride)
        for (let row = 0; row < rows; row++) {
          keep(values.address + (row * stride + active) * size, (stride - active) * size, 'unused')
        }
      keep(
        values.address + rows * stride * size,
        (product(capacity) - rows * stride) * size,
        'unused',
      )
    }
    records.push({ plan, kept })
    return {
      plan,
      points,
      values,
      address: (j: number) =>
        values.address + (Math.floor(j / active) * stride + (j % active)) * size,
    }
  }
  function finish(params: Schema['params']) {
    if (!records.length) return {}
    for (const p of Object.values(params)) {
      if (!p.grid?.plan)
        for (let i = 0; i < p.size; i++) check(!occupied.has(p.addr + i), 'ADDRESS')
    }
    return { records }
  }
  return { resolve, finish }
}

// A regular values import is bound to the complete original record. A patch
// may have its own filler bytes, but counts and pointer slots must still match.
export function checkRecords(s: Schema, bytes: ImageData['bytes'], patch = false) {
  if (!s.records) return 0
  let used = 0
  for (const record of s.records)
    for (const { address, role, hex } of record.kept) {
      for (let i = 0; i < hex.length; i += 2) {
        const value = bytes.get(address + i / 2)
        check(value !== undefined, 'LAYOUT_INCOMPLETE')
        if (!patch || role === 'count' || role === 'pointer') {
          check(value === parseInt(hex.slice(i, i + 2), 16), 'LAYOUT_MISMATCH')
        }
        used++
      }
    }
  for (const p of Object.values(s.params))
    if (p.grid?.plan) {
      for (let i = 0; i < p.size; i++) check(bytes.has(p.addr + i), 'LAYOUT_INCOMPLETE')
    }
  return used
}

export function restoreRecords(s: Schema, bytes: ImageData['bytes']) {
  if (!s.records) return
  for (const record of s.records)
    for (const { address, hex } of record.kept) {
      for (let i = 0; i < hex.length; i += 2)
        bytes.set(address + i / 2, parseInt(hex.slice(i, i + 2), 16))
    }
  checkRecords(s, bytes)
}

export function layoutSummary(s: Schema) {
  if (!s.records) return {}
  return {
    layout: {
      total: s.records.length,
      plans: s.records.slice(0, 8).map(({ plan, kept }) => ({
        ...plan,
        protectedBytes: kept.reduce((n, x) => n + x.hex.length / 2, 0),
      })),
    },
  }
}

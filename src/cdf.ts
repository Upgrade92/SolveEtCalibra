import { z } from 'zod'
import { canonical, sha } from './digest'
import { check } from './image'
import {
  invalidAxisPoints,
  axisValue,
  indices,
  packValue,
  physical,
  safe,
  verbalText,
  type Param,
  type Schema,
  type Raw,
} from './formats'

// SEC-CDFX/1 is deliberately closed. The XML carries physical values, the
// processing instruction the exact implementation values and per-cell provenance.
export const annotationSchema = z.strictObject({
  attributes: z.record(z.string().trim().min(1).max(64), z.string().max(250)),
  label: z.enum(['critical', 'checked', 'draft', '']),
})
type Annotations = Record<string, z.infer<typeof annotationSchema>>
const id = z.string().refine(safe)
const envelope = z.strictObject({
  profile: z.literal(1),
  xcu: id,
  schema: z.string().regex(/^[a-f0-9]{64}$/),
  cells: z.record(id, z.strictObject({ address: z.number().int().nonnegative(), raw: z.number() })),
  meta: z.record(id, annotationSchema),
})
const limit = 16_000_000
export function ensureMetadata(current: Annotations, next: Annotations) {
  for (const [key, old] of Object.entries(current)) {
    const entry = next[key]
    check(
      entry &&
        (!old.label || entry.label) &&
        Object.keys(old.attributes).every((k) => Object.hasOwn(entry.attributes, k)),
      'CDF_META',
    )
  }
}
function xml(s: string) {
  check(
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(s) && !/[\uD800-\uDFFF]/u.test(s),
    'CDF',
  )
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\r', '&#13;')
}
const unit = (s: string) => (s ? '<UNIT-DISPLAY-NAME>' + xml(s) + '</UNIT-DISPLAY-NAME>' : '')
const number = (n: number) => '<V>' + n + '</V>'
const values = (s: string) => '<SW-VALUES-PHYS>' + s + '</SW-VALUES-PHYS>'
function grouped(data: string[], dims: number[]) {
  if (dims.length <= 1) return data.join('')
  const width = dims[0]!,
    groups: string[] = []
  for (let i = 0; i < data.length; i += width)
    groups.push('<VG>' + data.slice(i, i + width).join('') + '</VG>')
  return grouped(groups, dims.slice(1))
}
function instance(p: Param, data: string[], raw: Raw) {
  const g = p.grid,
    dims = g?.dimensions ?? []
  const category =
    g?.kind === 'AXIS_PTS' ? 'COM_AXIS' : g?.kind === 'VALUE' ? 'VAL_BLK' : (g?.kind ?? 'VALUE')
  check(
    ['VALUE', 'VAL_BLK', 'CURVE', 'MAP', 'COM_AXIS'].includes(category) && dims.length <= 3,
    'CDF_SCOPE',
  )
  const size = dims.length ? '<SW-ARRAYSIZE>' + dims.map(number).join('') + '</SW-ARRAYSIZE>' : ''
  let axes = ''
  if (g?.axes.length)
    axes =
      '<SW-AXIS-CONTS>' +
      g.axes
        .map((a) => {
          if (a.kind === 'COM_AXIS')
            return (
              '<SW-AXIS-CONT><CATEGORY>COM_AXIS</CATEGORY><SW-INSTANCE-REF>' +
              a.ref +
              '</SW-INSTANCE-REF></SW-AXIS-CONT>'
            )
          return (
            '<SW-AXIS-CONT><CATEGORY>STD_AXIS</CATEGORY>' +
            unit(a.unit) +
            values(
              Array.from({ length: a.count }, (_, i) => number(axisValue(a, i, raw)!)).join(''),
            ) +
            '</SW-AXIS-CONT>'
          )
        })
        .join('') +
      '</SW-AXIS-CONTS>'
  return (
    '<SW-INSTANCE><SHORT-NAME>' +
    (g?.name ?? p.key) +
    '</SHORT-NAME><CATEGORY>' +
    category +
    '</CATEGORY><SW-VALUE-CONT>' +
    unit(p.unit) +
    size +
    values(grouped(data, dims)) +
    '</SW-VALUE-CONT>' +
    axes +
    '</SW-INSTANCE>'
  )
}
// A single A2L may describe different active dimensions or pointer targets.
function schemaDigest(s: Schema) {
  return sha(
    s.records ? canonical({ source: s.source, plans: s.records.map((r) => r.plan) }) : s.source,
  )
}
export async function cdfDocument(s: Schema, xcu: string, raw: Raw, metadata: Annotations) {
  check(!s.formulas?.blocked, 'FORMULA_READ_ONLY')
  const params = Object.values(s.params).sort((a, b) => a.addr - b.addr)
  check(params.length === Object.keys(raw).length, 'INCOMPLETE')
  const cells: Record<string, { address: number; raw: number }> = {},
    meta: Annotations = {}
  for (const [k, { label, attributes }] of Object.entries(metadata)) {
    check(Object.hasOwn(s.params, k), 'CDF_META')
    meta[k] = { label, attributes }
  }
  check(!invalidAxisPoints(s, raw).size, 'CDF_AXIS')
  const body: string[] = []
  let length = 0
  for (let i = 0; i < params.length;) {
    const first = params[i]!,
      grid = first.grid,
      dims = grid?.dimensions ?? [],
      count = dims.reduce((a, b) => a * b, 1)
    const data: string[] = []
    for (let j = 0; j < count; j++) {
      const p = params[i++]!,
        x = raw[p.key]
      check(x !== undefined, 'INCOMPLETE')
      packValue(p, x)
      const value = physical(p, x)
      check(value >= p.min && value <= p.max, 'OUTLIER')
      cells[p.key] = { address: p.addr, raw: x }
      // In the XML, X always varies fastest, regardless of record layout.
      const index = grid ? indices(grid, j).reduceRight((n, c, k) => n * dims[k]! + c, 0) : 0
      data[index] =
        p.table?.mode === 'TAB_VERB' ? '<VT>' + xml(verbalText(p, x)) + '</VT>' : number(value)
    }
    // Embedded axis cells live in the proof envelope, not in standalone
    // SW-INSTANCEs. Emit their physical values inline with the owning object.
    if (grid?.embedded) continue
    const part = instance(first, data, raw)
    check((length += part.length) <= limit, 'SIZE')
    body.push(part)
  }
  const detail = canonical({ profile: 1, schema: await schemaDigest(s), xcu, cells, meta })
    .replaceAll('>', '\\u003e')
    .replaceAll('<', '\\u003c')
    .replaceAll('&', '\\u0026')
  const doc = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?sec-data ' + detail + '?>',
    '<MSRSW><SHORT-NAME>' + s.name + '</SHORT-NAME><CATEGORY>CDF20</CATEGORY>',
    '<SW-SYSTEMS><SW-SYSTEM><SHORT-NAME>' +
      xcu +
      '</SHORT-NAME><SW-INSTANCE-SPEC><SW-INSTANCE-TREE><SHORT-NAME>' +
      s.name +
      '</SHORT-NAME><CATEGORY>NO_VCD</CATEGORY>',
    ...body,
    '</SW-INSTANCE-TREE></SW-INSTANCE-SPEC></SW-SYSTEM></SW-SYSTEMS></MSRSW>',
    '',
  ].join('\n')
  check(new TextEncoder().encode(doc).length <= limit, 'SIZE')
  return doc
}
export async function readCDF(text: string, s: Schema, xcu: string, current: Annotations) {
  // No entity, DTD, XInclude or stylesheet resolution. Accept only the exact
  // profile grammar by regenerating every element from the independently pinned A2L.
  check(text.length <= limit, 'SIZE')
  const line = text.split('\n', 2)[1]
  check(line && line.startsWith('<?sec-data ') && line.endsWith('?>'), 'CDF')
  let record: z.infer<typeof envelope>
  try {
    record = envelope.parse(JSON.parse(line.slice(11, -2)))
  } catch {
    throw Error('CDF')
  }
  check(record.xcu === xcu && record.schema === (await schemaDigest(s)), 'CDF_SCOPE')
  const patch: Raw = Object.fromEntries(Object.entries(record.cells).map(([k, c]) => [k, c.raw]))
  const annotations = record.meta
  ensureMetadata(current, annotations)
  check(text === (await cdfDocument(s, xcu, patch, annotations)), 'CDF')
  return { patch, annotations, fileSha256: await sha(text) }
}

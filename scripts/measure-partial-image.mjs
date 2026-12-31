// Synthetic stress cases. Generate large regions in a file, one block at a time.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  appendFileSync,
  mkdtempSync,
  openAsBlob,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runnerImport } from 'vite'

const {
  module: { partialImage },
} = await runnerImport('./src/partial-image.ts', {
  configFile: false,
  envFile: false,
  logLevel: 'silent',
})
const read = (ext) =>
  readFileSync(new URL('../examples/partial-image/orion.' + ext, import.meta.url), 'utf8')
const dir = mkdtempSync(join(tmpdir(), 'sec-image-'))
const binary = process.argv.includes('--bin')
const name = binary ? 'large.bin' : 'large.hex'
const path = join(dir, name)
const MiB = 1024 * 1024
const length = binary ? 32 * MiB - 64 - 48 : 31 * MiB
const digits = (n, width = 2) => n.toString(16).padStart(width, '0')

function writeHex() {
  const source = read('hex')
  const split = source.indexOf(':04000005')
  assert(split > 0)
  writeFileSync(path, source.slice(0, split))
  // Every bank has the same 512 records. Each data record carries 128 bytes.
  const records = Array.from({ length: 512 }, (_, i) => {
    const at = i * 128
    return (
      ':80' +
      digits(at, 4) +
      '00' +
      'a5'.repeat(128) +
      digits(-(0x80 + 128 * 0xa5 + (at >>> 8) + at) & 255) +
      '\n'
    )
  }).join('')
  for (let bank = 2; bank < 2 + length / 65536; bank++) {
    const upper = ':02000004' + digits(bank, 4) + digits((-6 - (bank >>> 8) - bank) & 255) + '\n'
    appendFileSync(path, upper + records)
  }
  appendFileSync(path, source.slice(split))
}

function writeBin(plan, extra) {
  const source = readFileSync(new URL('../examples/partial-image/orion.bin', import.meta.url))
  writeFileSync(path, source)
  for (let i = 0; i < extra.length; i += MiB) {
    const block = Buffer.alloc(Math.min(MiB, extra.length - i), i / MiB)
    appendFileSync(path, block)
    plan.ranges.push({
      offset: source.length + i,
      start: extra.start + i,
      length: block.length,
      sha256: createHash('sha256').update(block).digest('hex'),
    })
  }
}

try {
  const plan = JSON.parse(read(binary ? 'bin.map.json' : 'map.json'))
  const extra = { role: 'firmware', name: 'Code', start: 0x20000, length }
  plan.segments.push(extra)
  if (binary) writeBin(plan, extra)
  else writeHex()
  const image = new File([await openAsBlob(path)], name)
  function input() {
    const data = JSON.stringify(plan)
    return {
      image,
      a2l: new File([read('a2l')], 'orion.a2l'),
      map: new File([data], 'orion.map.json'),
      confirmation: {
        target: 'ORION-W2',
        base: '0xFF00',
        mapSha256: createHash('sha256').update(data).digest('hex'),
      },
    }
  }
  const start = performance.now()
  const report = await partialImage(input())
  const elapsedMs = Math.round(performance.now() - start)
  if (binary) assert.equal(report.fileRanges.length, 39)
  assert.equal(report.cells.length, 14)
  assert.equal(report.cells.find((c) => c.key === 'Torque[4]').value, 300)
  assert.deepEqual(report.segments[2], {
    ...extra,
    parameter: 0,
    foreign: length,
    gap: 0,
    ranges: [{ kind: 'foreign', start: extra.start, length }],
  })
  const reportBytes = Buffer.byteLength(JSON.stringify(report))
  assert(reportBytes < 5000)
  // Exactly one byte over the total mapping budget, with a matching map digest.
  extra.length = 32 * 1024 * 1024 - 64 - 48 + 1
  await assert.rejects(partialImage(input()), /IMAGE_BUDGET/)
  console.log(
    JSON.stringify({
      format: report.format,
      inputBytes: image.size,
      codeBytes: length,
      reportBytes,
      elapsedMs,
      maxRSSKiB: process.resourceUsage().maxRSS,
      overBudget: 'rejected',
    }),
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}

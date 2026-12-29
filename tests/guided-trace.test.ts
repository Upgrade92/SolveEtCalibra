import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import {
  openTour,
  readPosition,
  positionUrl,
  steps,
  evidenceNames,
  returnMatches,
} from '../src/guided-trace'

const read = (file: string) => readFileSync('examples/e8/' + file, 'utf8')
const source = read('pilot-archive.json'),
  receipt = read('pilot-archive.sha256')
const digest = (s: string) => createHash('sha256').update(s).digest('hex')

describe('UX.04 · one pinned pilot archive', () => {
  it('joins release, later impact and replay via the same trace and versioned order', async () => {
    const result = await openTour(source, receipt)
    if (!result.ok) throw Error(result.code)
    const { release, revoked, archive, files } = result
    expect(release.traceSha256).toBe(
      archive.handoff.rows.find((r) => r.id === 'ORDER')?.expected?.sha256,
    )
    expect(release.history).toEqual(revoked.history)
    expect(release.history).toMatchObject({
      orderId: 'CR-291',
      orderVersion: 3,
      reportId: 'BENCH-02',
      result: 'approve',
    })
    expect(release.forward.targets).toEqual(['B', 'C'])
    expect(revoked.recheck).toEqual(['B', 'C'])
    expect(revoked.paths.map((p) => [p.id, p.orderId, p.status])).toEqual([
      ['A', null, 'unaffected'],
      ['B', 'CR-291', 'recheck'],
      ['C', 'CR-291', 'recheck'],
    ])
    expect(archive).toMatchObject({
      receiptMatched: true,
      operatingApproval: null,
      independentSignature: null,
      license: null,
    })
    for (const step of steps) {
      expect(evidenceNames[step].length).toBeGreaterThan(0)
      for (const name of evidenceNames[step]) {
        expect(digest(files[name].text)).toBe(files[name].sha256)
      }
    }
    expect(returnMatches(result, 'return.cdfx')).toBe(true)
    expect(returnMatches(result, 'winter.cdfx')).toBe(false)
  })
  it('stops without evidence when the expected receipt or archive context differs', async () => {
    expect(await openTour(source, '0'.repeat(64))).toEqual({ ok: false, code: 'RECEIPT' })
    const alt = source.replace('"CR-291"', '"CR-292"')
    expect(await openTour(alt, digest(alt))).toEqual({ ok: false, code: 'CONTEXT' })
  })
  it('rejects a changed archive entry even with a matching outer receipt', async () => {
    const alt = source.replace('Engineer-12', 'Engineer-13')
    expect(await openTour(alt, digest(alt))).toEqual({ ok: false, code: 'DIGEST' })
  })
  it('round-trips each step and refuses ambiguous destinations or bypasses', () => {
    for (const step of steps) {
      const state = { step, vehicle: 'C', file: 'return.cdfx' as const }
      const url = new URL(positionUrl(state, 'en'), 'https://example.test/solve/')
      expect(readPosition(url)).toEqual(state)
    }
    for (const q of [
      'guide=CR-292',
      'guide=CR-291&step=order&step=archive',
      'guide=CR-291&step=archive&file=winter.cdfx',
      'guide=CR-291&vehicle=A&back=vehicles',
      'guide=CR-291&project=OrionGT',
      'guide=CR-291#project=default',
      'guide=CR-291&lang=de&lang=en',
    ]) {
      expect(readPosition(new URL('https://example.test/?' + q))).toBeNull()
    }
  })
})

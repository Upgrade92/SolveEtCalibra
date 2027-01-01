import { shorts } from '../src/learning/shorts'
import shortRecords from '../src/learning/short-recordings.json'
import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { episodes } from '../src/learning/episodes'
import records from '../src/learning/recordings.json'
import { clock, readLesson, recordingFor, webVtt } from '../src/learning/format'
import { fingerprint } from '../scripts/learning-proof'

const url = (query: string) => new URL('https://example.test/workshop/?' + query)
describe('UX.05 · reproducible learning episodes', () => {
  it('pins all six files, the examples and the two scripts for each timeline', () => {
    expect(episodes.map((e) => e.duration)).toEqual([90, 120, 90, 120, 150, 120])
    expect(episodes.flatMap((e) => e.chapters)).toHaveLength(69)
    expect(records.map((r) => r.id)).toEqual(episodes.map((e) => e.id))
    for (const ep of episodes) {
      const record = recordingFor(ep, records, fingerprint(ep))
      expect(record).not.toBeNull()
      const bytes = readFileSync('docs/demos/' + ep.file)
      expect(bytes.subarray(0, 4).toString('hex')).toBe('1a45dfa3')
      expect(bytes.length).toBe(record!.bytes)
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(record!.sha256)
      expect(ep.file).toMatch(/^learn-0[1-6]-[a-z-]+\.webm$/)
    }
  })
  it('starts each caption on time without overlapping the next one, including minute changes', () => {
    for (const ep of episodes) {
      const keys = ep.chapters.map((c) => c.key)
      expect(new Set(keys).size).toBe(keys.length)
      for (const lang of ['en', 'de'] as const) {
        const [header, ...cues] = webVtt(ep, lang).trim().split('\n\n')
        expect(header).toBe('WEBVTT')
        expect(cues).toHaveLength(keys.length)
        for (const [i, c] of ep.chapters.entries()) {
          const stamp = (sec: number) => '00:' + clock(sec).padStart(5, '0')
          const end =
            i === keys.length - 1 ? stamp(ep.duration) + '.000' : stamp(i * 10 + 9) + '.999'
          const line = c[lang]
          expect(line.label.trim()).not.toBe('')
          expect(line.instruction.trim().length).toBeGreaterThan(12)
          expect(line.instruction).not.toContain('-->')
          expect(c.start).toBe(i * 10)
          // Check escaped WebVTT markup as well as the actual text the user reads.
          expect(cues[i]).not.toMatch(/&(?!amp;|lt;)|</)
          expect(cues[i]!.replaceAll('&lt;', '<').replaceAll('&amp;', '&')).toBe(
            c.key + '\n' + stamp(i * 10) + '.000 --> ' + end + '\n' + line.instruction,
          )
          expect(c.de.instruction).not.toBe(c.en.instruction)
          expect(clock(c.start)).toBe(new Date(c.start * 1000).toISOString().slice(15, 19))
        }
      }
    }
  })
  it('rejects stale targets, changed evidence text, a different file and ambiguous records', () => {
    const ep = episodes[4]!
    const copy = structuredClone(ep)
    copy.chapters[2]!.key = 'unrelated'
    expect(recordingFor(copy, records, fingerprint(copy))).toBeNull()
    copy.chapters[2]!.key = ep.chapters[2]!.key
    copy.chapters[2]!.de.instruction = 'Erhöhe EgrLimit.'
    expect(recordingFor(copy, records, fingerprint(copy))).toBeNull()
    const record = records[4]!
    for (const altered of [
      { file: records[0]!.file },
      { bytes: 0 },
      { sha256: 'bad' },
      { proof: 'f'.repeat(64) },
    ]) {
      expect(recordingFor(ep, [{ ...record, ...altered }], fingerprint(ep))).toBeNull()
    }
    expect(recordingFor(ep, [record, record], fingerprint(ep))).toBeNull()
    expect(recordingFor(ep, [], fingerprint(ep))).toBeNull()
  })
  it('resolves every chapter in its episode without a project, alias or implicit default', () => {
    for (const ep of episodes) {
      for (const [i, c] of ep.chapters.entries()) {
        const p = readLesson(url('learn=' + ep.id + '&lang=en&chapter=' + c.key), episodes)
        expect(p?.episode).toBe(ep)
        expect(p?.chapter).toBe(i)
      }
    }
    for (const q of [
      '',
      'learn=',
      'learn=00',
      'learn=01&chapter=wrong',
      'learn=04&chapter=pilot&chapter=review',
      'learn=02&film=01',
      'learn=02#project=default',
      'learn=02&demo=winter',
      'learn=04&learn=04',
      'learn=01&lang=en&lang=de',
    ]) {
      expect(readLesson(url(q), episodes)).toBeNull()
    }
  })
})

describe('UX.07 · one player for both video series', () => {
  it('checks all short video files and both subtitle tracks against the same chapter clock', () => {
    expect(shorts).toHaveLength(4)
    expect(shorts.flatMap((s) => s.chapters)).toHaveLength(50)
    expect(new Set([...episodes, ...shorts].map((e) => e.file)).size).toBe(10)
    for (const ep of shorts) {
      const rec = recordingFor(ep, shortRecords, fingerprint(ep))
      const file = readFileSync('docs/demos/' + ep.file)
      expect(rec?.bytes).toBe(file.length)
      expect(rec?.sha256).toBe(createHash('sha256').update(file).digest('hex'))
      expect(recordingFor(ep, records, fingerprint(ep))).toBeNull()
      for (const lang of ['en', 'de'] as const) {
        const text = webVtt(ep, lang)
        for (const [index, c] of ep.chapters.entries()) {
          expect(
            readLesson(
              url('film=' + ep.id + '&lang=' + lang + '&chapter=' + c.key),
              shorts,
              'film',
            ),
          ).toEqual({ episode: ep, chapter: index })
          expect(text).toContain(c.key + '\n00:00:' + String(c.start).padStart(2, '0') + '.000')
          expect(text).toContain(
            c[lang].instruction.replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
          )
        }
      }
    }
  })
  it('rejects unknown, mixed and ambiguous short links instead of switching recordings', () => {
    for (const q of [
      'film=99',
      'film=01&learn=01',
      'film=01&film=02',
      'film=01&chapter=not-here',
      'film=01#project=default',
    ])
      expect(readLesson(url(q), shorts, 'film')).toBeNull()
  })
})

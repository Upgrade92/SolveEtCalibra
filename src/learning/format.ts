import type { Episode } from './episodes'

export type Recording = {
  id: string
  file: string
  proof: string
  sha256: string
  bytes: number
}
const digest = /^[a-f0-9]{64}$/

export function recordingFor(episode: Episode, records: Recording[], expected: string | undefined) {
  const found = records.filter((r) => r.id === episode.id)
  const r = found[0]
  if (
    !r ||
    found.length !== 1 ||
    r.file !== episode.file ||
    !expected ||
    r.proof !== expected ||
    !digest.test(r.sha256) ||
    !digest.test(r.proof) ||
    !Number.isSafeInteger(r.bytes) ||
    r.bytes <= 0
  )
    return null
  return r
}

export function readLesson(url: URL, series: Episode[], param: 'learn' | 'film' = 'learn') {
  if (url.hash) return null
  for (const k of url.searchParams.keys()) {
    if (![param, 'lang', 'chapter'].includes(k) || url.searchParams.getAll(k).length !== 1)
      return null
  }
  const episode = series.find((e) => e.id === url.searchParams.get(param))
  if (!episode) return null
  const key = url.searchParams.get('chapter')
  const chapter = key === null ? 0 : episode.chapters.findIndex((c) => c.key === key)
  return chapter < 0 ? null : { episode, chapter }
}

export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function timestamp(ms: number) {
  return new Date(ms).toISOString().slice(11, 23)
}
export function webVtt(episode: Episode, language: 'de' | 'en') {
  const cues = episode.chapters.map((chapter, i) => {
    // Chromium can show both cues when paused exactly at a shared boundary.
    // End the previous subtitle on the last millisecond of its chapter.
    const next = episode.chapters[i + 1]
    const end = next ? next.start * 1000 - 1 : episode.duration * 1000
    const text = chapter[language].instruction.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    return (
      chapter.key + '\n' + timestamp(chapter.start * 1000) + ' --> ' + timestamp(end) + '\n' + text
    )
  })
  return 'WEBVTT\n\n' + cues.join('\n\n') + '\n'
}

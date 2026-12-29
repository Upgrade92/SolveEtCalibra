import { chromium } from '@playwright/test'
import { build, preview } from 'vite'
import { existsSync } from 'node:fs'
import { render } from './demo-video.mjs'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import demos from '../src/demos.json' with { type: 'json' }
import { scenes } from './demo-scenes.mjs'
import { createHash } from 'node:crypto'
import previous from '../src/learning/recordings.json' with { type: 'json' }
import { playLesson } from './learning-scenes.mjs'
import { episodes } from '../src/learning/episodes.ts'
import { fingerprint } from './learning-proof.ts'
import { checkLearning } from './check-learning.mjs'

const learning = process.argv.includes('--learning')
const check = process.argv.includes('--check')
const options = process.argv.slice(2).filter((arg) => !['--learning', '--check'].includes(arg))
assert(options.length <= 1, 'Expected one episode or no selection')
const single = options[0]
const selected = single ? episodes.filter((e) => single === '--episode=' + e.id) : episodes
if (single) {
  assert(learning && !check && selected.length === 1, 'Expected record:learning -- --episode=01…06')
  // An individual recording may only replace one entry in an otherwise valid set.
  checkLearning({ replacing: selected[0].id })
  assert.equal(previous.filter((r) => r.id === selected[0].id).length, 1)
}
if (learning && check) checkLearning()
const proofs = learning ? episodes.map(fingerprint) : []
const films = learning
  ? selected.map((e) => ({
      ...e,
      english: true,
      chapters: e.chapters.map((c) => ({ ...c.en, start: c.start })),
    }))
  : demos

// Capture actual UI states on a fixed timeline. Worker, download and CI delays
// must never shorten reading time, hide controls or lengthen an individual clip.
const viewport = { width: 1280, height: 900 }
async function capture(browser, url, film, dir) {
  const context = await browser.newContext({
    viewport,
    locale: learning ? 'en-GB' : 'de-AT',
    timezoneId: 'Europe/Vienna',
    serviceWorkers: 'block',
  })
  const frames = [],
    targets = [],
    errors = []
  const page = await context.newPage()
  context.setDefaultTimeout(15000)
  context.on('weberror', (event) => errors.push(event.error().message))
  async function frame(tab, time) {
    await tab.evaluate(() => document.fonts.ready.then(() => true))
    const name = 'frame-' + frames.length + '.png'
    if (!check) await tab.screenshot({ path: join(dir, name), animations: 'disabled' })
    frames.push({ name, time })
  }
  async function take(locator, action) {
    const tab = locator.page()
    const index = targets.length
    const { start, label } = film.chapters[index]
    const end = film.chapters[index + 1]?.start ?? film.duration
    const change = start + (end - start) * 0.48
    console.log(film.id, index + 1, label)
    await locator.scrollIntoViewIfNeeded()
    const box = await locator.boundingBox()
    assert(box && box.width && box.height, 'Unsichtbares Ziel bei ' + label)
    const x = Math.round(box.x + box.width / 2)
    const y = Math.round(box.y + box.height / 2)
    assert(x > 0 && x < viewport.width && y > 0 && y < viewport.height, 'Ziel außerhalb des Bilds')
    targets.push({ x, y, box, start, end, change, click: !!action })
    await frame(tab, start)
    if (action) {
      const result = await action()
      await frame(result?.screenshot ? result : tab, change)
    }
  }
  try {
    if (learning) {
      const episode = episodes.find((e) => e.id === film.id)
      const route = new URL(episode.id === '06' ? './?contract=e7' : episode.practice, url)
      route.searchParams.set('lang', 'en')
      await page.goto(route.href)
      await playLesson(page, episode, take)
    } else {
      await page.goto(url + (film.id === '01' ? '?demo=winter' : '?view=editor'))
      await scenes[film.id](page, take)
    }
    assert.equal(targets.length, film.chapters.length)
    assert.deepEqual(errors, [])
    return { frames, targets }
  } finally {
    await context.close()
  }
}

const dir = await mkdtemp(join(tmpdir(), 'solve-demos-'))
try {
  const options = { build: { outDir: join(dir, 'app') }, logLevel: 'error' }
  await build(options)
  const server = await preview({ ...options, preview: { host: '127.0.0.1', port: 0, open: false } })
  const recordings = []
  try {
    const browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    })
    try {
      const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
      for (const film of films) {
        const path = join(dir, film.id)
        await mkdir(path)
        recordings.push(await capture(browser, url, film, path))
      }
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }

  if (!check) {
    const records = []
    for (const [i, film] of films.entries()) {
      await render(join(dir, film.id), film, recordings[i])
      if (learning) {
        const bytes = await readFile(join(dir, film.id, film.file))
        records.push({
          id: film.id,
          file: film.file,
          bytes: bytes.length,
          sha256: createHash('sha256').update(bytes).digest('hex'),
          proof: proofs[episodes.indexOf(selected[i])],
        })
      }
    }
    if (learning)
      assert.deepEqual(episodes.map(fingerprint), proofs, 'Examples changed during capture')
    // Publish only after every scenario and media check has passed.
    const destinations = ['docs/demos']
    if (!learning && existsSync('dist/index.html')) destinations.push('dist/demos')
    for (const destination of destinations) {
      await mkdir(destination, { recursive: true })
      for (const { id, file } of films) await cp(join(dir, id, file), join(destination, file))
    }
    if (learning) {
      const updated = single
        ? previous.map((r) => (r.id === records[0].id ? records[0] : r))
        : records
      await writeFile('src/learning/recordings.json', JSON.stringify(updated, null, 2) + '\n')
    }
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}

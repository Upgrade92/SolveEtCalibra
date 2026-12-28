import { chromium } from '@playwright/test'
import { build, preview } from 'vite'
import { existsSync } from 'node:fs'
import { render } from './demo-video.mjs'
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import demos from '../src/demos.json' with { type: 'json' }
import { scenes } from './demo-scenes.mjs'

// Capture actual UI states on a fixed timeline. Worker, download and CI delays
// must never shorten reading time, hide controls or lengthen an individual clip.
const viewport = { width: 1280, height: 900 }
async function capture(browser, url, film, dir) {
  const context = await browser.newContext({
    viewport,
    locale: 'de-AT',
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
    await tab.screenshot({ path: join(dir, name), animations: 'disabled' })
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
    await page.goto(url + (film.id === '01' ? '?demo=winter' : '?view=editor'))
    await scenes[film.id](page, take)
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
      for (const film of demos) {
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

  for (const [i, film] of demos.entries()) {
    await render(join(dir, film.id), film, recordings[i])
  }
  // Update published files only after all four paths and media checks passed.
  const destinations = ['docs/demos']
  if (existsSync('dist/index.html')) destinations.push('dist/demos')
  for (const destination of destinations) {
    await mkdir(destination, { recursive: true })
    for (const { id, file } of demos) await cp(join(dir, id, file), join(destination, file))
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}

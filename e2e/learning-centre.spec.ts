import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import axe from 'axe-core'
import { episodes } from '../src/learning/episodes'
import records from '../src/learning/recordings.json' with { type: 'json' }
import { webVtt } from '../src/learning/format'
import { playLesson } from '../scripts/learning-scenes.mjs'

const route = './?learn='
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
const step = (page: Page) => page.locator('[aria-current="step"]')
const time = (page: Page) => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)

test('UX.05 · open the series without a movie request and keep the original workspace draft', async ({
  page,
  context,
}) => {
  const movies: string[] = []
  context.on('request', (r) => {
    if (r.url().includes('.webm')) movies.push(r.url())
  })
  await page.goto('./?view=editor&lang=de')
  const field = page.getByRole('spinbutton', { name: 'Rohwert' })
  await field.fill('834')
  await button(page, 'Arbeitsplatz').click()
  await page.getByRole('link', { name: /^Lernzentrum öffnen.*6 Lernfolgen.*4 Kurzvideos/ }).click()
  const centre = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(centre).toHaveURL(/\?learn=01&lang=de$/)
  await expect(centre.getByRole('heading', { name: 'Lernzentrum' })).toBeVisible()
  await expect(centre.getByRole('navigation', { name: 'Folgen' }).getByRole('link')).toHaveCount(6)
  await expect(centre.locator('a[href*="film="]')).toHaveCount(4)
  await button(centre, 'Nächstes Kapitel').press('Enter')
  await expect(step(centre)).toContainText('0:10')
  await button(centre, 'EN').click()
  await expect(step(centre)).toContainText('0:10')
  await expect(centre.getByRole('heading', { name: 'Learning centre' })).toBeVisible()
  await expect(centre.locator('video')).toHaveCount(0)
  expect(centre.workers().filter((w) => w.url().includes('engine.worker-'))).toHaveLength(1)
  expect(movies).toEqual([])
  await centre.getByRole('link', { name: 'Back to workbench' }).click()
  await page.getByRole('button', { name: /Resume/ }).click()
  await expect(page.getByRole('spinbutton', { name: 'Raw value' })).toHaveValue('834')
})

for (const ep of episodes) {
  test(
    'UX.05 · ' + ep.id + ' replays every English target against the application',
    async ({ page }) => {
      test.setTimeout(60000)
      const path = ep.id === '06' ? './?contract=e7' : ep.practice
      await page.goto(path + (path.includes('?') ? '&' : '?') + 'lang=en')
      let count = 0
      await playLesson(page, ep, async (target, action) => {
        await target.scrollIntoViewIfNeeded()
        await expect(target).toBeInViewport()
        if (action) await action()
        // The next Tab must start on the editor heading after the search dialog closes.
        if (ep.id === '01' && ep.chapters[count]?.key === 'open')
          await expect(
            page.getByRole('heading', { level: 1, name: 'Calibration data' }),
          ).toBeFocused()
        count++
      })
      expect(count).toBe(ep.chapters.length)
    },
  )

  test(
    'UX.05 · ' + ep.id + ' can be read, saved, sought and removed offline',
    async ({ page, context }) => {
      const requests: string[] = []
      context.on('request', (req) => {
        if (req.url().includes('.webm')) requests.push(req.url())
      })
      await page.goto(route + ep.id + '&lang=en')
      await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
      const list = page.getByRole('list', { name: 'Chapters' })
      await expect(list.getByRole('button')).toHaveCount(ep.chapters.length)
      const last = ep.chapters.at(-1)!
      await list.getByRole('button').last().click()
      await expect(page.getByText(last.en.instruction)).toBeVisible()
      await expect(page).toHaveURL(new RegExp('chapter=' + last.key + '$'))
      expect(requests).toEqual([])
      await button(page, /^Save offline/).click()
      await expect(page.getByText('Available offline', { exact: true })).toBeVisible()
      expect(requests).toHaveLength(1)
      expect(requests[0]).toContain('/demos/' + ep.file)
      await context.setOffline(true)
      await page.reload()
      await expect(step(page)).toContainText(last.en.label)
      await expect(page.getByText('Available offline', { exact: true })).toBeVisible()
      await button(page, 'Play video').click()
      const video = page.locator('video')
      await expect(video).toBeVisible()
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.duration))
        .toBeCloseTo(ep.duration, 1)
      await expect.poll(() => time(page)).toBeGreaterThan(last.start)
      await video.evaluate((v: HTMLVideoElement) => v.pause())
      const captions = () =>
        video.evaluate((v: HTMLVideoElement) => {
          const track = Array.from(v.textTracks).find((t) => t.mode === 'showing')
          return [
            track?.language,
            track?.cues?.length,
            // Compare the browser's decoded caption. The download below checks the exact encoded WebVTT.
            ...Array.from(track?.activeCues ?? [], (c) => (c as VTTCue).getCueAsHTML().textContent),
          ]
        })
      await expect.poll(captions).toEqual(['en', ep.chapters.length, last.en.instruction])
      const position = await time(page)
      await button(page, 'DE').click()
      await expect.poll(captions).toEqual(['de', ep.chapters.length, last.de.instruction])
      expect(await time(page)).toBeCloseTo(position, 2)
      await expect(step(page)).toContainText(last.de.label)
      await button(page, 'Vorheriges Kapitel').press('Enter')
      await expect.poll(() => time(page)).toBe(last.start - 10)
      await video.evaluate((v: HTMLVideoElement) => {
        v.currentTime = 11
      })
      await expect(step(page)).toContainText(ep.chapters[1]!.de.label)
      await step(page).click()
      await expect.poll(() => time(page)).toBe(ep.chapters[1]!.start)
      await expect
        .poll(captions)
        .toEqual(['de', ep.chapters.length, ep.chapters[1]!.de.instruction])
      const file = page.waitForEvent('download')
      await button(page, /^Untertitel/).click()
      expect(await readFile(await (await file).path(), 'utf8')).toBe(webVtt(ep, 'de'))
      const download = page.waitForEvent('download')
      await button(page, 'Video herunterladen').click()
      const media = await download
      expect(media.suggestedFilename()).toBe(ep.file)
      expect(
        createHash('sha256')
          .update(await readFile(await media.path()))
          .digest('hex'),
      ).toBe(records.find((r) => r.id === ep.id)!.sha256)
      await button(page, 'Video schließen').click()
      await button(page, /^Offline-Kopie löschen/).click()
      await expect(page.getByText('Offline-Kopie gelöscht.')).toBeVisible()
      await page.reload()
      await expect(button(page, /^Offline speichern/)).toBeVisible()
      await expect(step(page)).toContainText(ep.chapters[1]!.de.label)
      expect(requests).toHaveLength(1)
      expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
    },
  )
}

test('UX.05 · foreign media, unknown chapters and mixed project links stop without fallback', async ({
  page,
}) => {
  for (const query of [
    '99',
    '01&chapter=missing',
    '01&learn=02',
    '01&guide=CR-291',
    '01#project=default',
  ]) {
    await page.goto(route + query)
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.locator('video')).toHaveCount(0)
    await expect(button(page, 'Video abspielen')).toHaveCount(0)
  }
  const altered = await readFile('docs/demos/' + episodes[1]!.file)
  altered[altered.length - 1] = altered[altered.length - 1]! ^ 1
  await page.route('**/*.webm', (r) => r.fulfill({ contentType: 'video/webm', body: altered }))
  await page.goto(route + '02&lang=en')
  await button(page, /^Save offline/).click()
  await expect(page.getByRole('alert')).toContainText('does not match')
  await expect(button(page, /^Remove offline copy/)).toHaveCount(0)
  await button(page, 'Play video').click()
  await expect(page.getByRole('alert')).toContainText('does not match')
  await expect(page.locator('video')).toHaveCount(0)
  await button(page, 'Next chapter').click()
  await expect(step(page)).toContainText('Read the delta')
})

test('UX.05 · the written guide survives denied storage and missing video at 320px', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'caches', {
      get: () => {
        throw new Error('denied')
      },
    })
  })
  await page.goto(route + '05&lang=de')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await button(page, /^Offline speichern/).click()
  await expect(page.getByRole('alert')).toContainText('Speicherplatz')
  await context.setOffline(true)
  await page.reload()
  await button(page, 'Video abspielen').click()
  await expect(page.getByRole('alert')).toContainText('nicht verfügbar')
  await button(page, 'Nächstes Kapitel').press('Enter')
  await expect(step(page)).toContainText('Build zuordnen')
  await expect(button(page, 'Nächstes Kapitel')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.evaluate(axe.source)
  const violations = await page.evaluate(async () => {
    await document.fonts.ready
    const a = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return a.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(violations).toEqual([])
})

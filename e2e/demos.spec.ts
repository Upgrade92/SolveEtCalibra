import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import demos from '../src/demos.json' with { type: 'json' }

test('the landing page and editor share a single learning centre without preloading video or replacing a draft', async ({
  page,
  context,
}) => {
  const media: string[] = []
  context.on('request', (req) => {
    if (req.url().includes('.webm')) media.push(req.url())
  })
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Lernzentrum', exact: true })).toHaveAttribute(
    'href',
    './?learn=01',
  )
  await expect(page.locator('a[href*="film="]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Kalibrierung öffnen' }).click()
  const draft = page.getByRole('textbox', { name: 'Kommentar', exact: true })
  await draft.fill('Laufender Versuch')
  await expect(page.getByRole('link', { name: 'Lernzentrum', exact: true })).toHaveAttribute(
    'href',
    './?learn=01',
  )
  await expect(page.locator('a[href*="film="]')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  expect(media).toEqual([])
  await page.getByRole('link', { name: 'Lernzentrum', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Schritt für Schritt' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Kurzvideos' }).getByRole('link')).toHaveCount(
    4,
  )
  expect(context.pages()).toHaveLength(1)
  await page.goBack()
  await expect(draft).toHaveValue('Laufender Versuch')
  await expect(page.getByRole('link', { name: 'Quellcode' })).toHaveAttribute(
    'href',
    /^https?:\/\//,
  )
  const license = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'AGPL-3.0' }).click()
  const text = await license
  await expect(text.locator('body')).toContainText('GNU AFFERO GENERAL PUBLIC LICENSE')
  expect(readFileSync('dist/LICENSE.txt')).toEqual(readFileSync('LICENSE'))
})

for (const film of demos) {
  test(
    'guide ' + film.id + ' plays and seeks to the final step without starting a project',
    async ({ page }) => {
      const requests: string[] = []
      page.on('request', (req) => requests.push(req.url()))
      await page.goto('./?film=' + film.id)
      const player = page.locator('video')
      await expect(page.getByRole('heading', { name: 'Lernzentrum' })).toBeVisible()
      expect(requests.some((url) => url.includes('.webm'))).toBe(false)
      await page.getByRole('button', { name: 'Video abspielen' }).click()
      await expect(player).toHaveAttribute('src', /^blob:/)
      expect(requests.some((url) => url.endsWith('/demos/' + film.file))).toBe(true)
      await expect
        .poll(() => player.evaluate((video: HTMLVideoElement) => video.duration))
        .toBeCloseTo(film.duration, 1)
      await player.evaluate((video: HTMLVideoElement) => video.play())
      await expect
        .poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime))
        .toBeGreaterThan(0)
      const last = film.chapters.at(-1)!
      await page.getByRole('list', { name: 'Kapitel' }).getByRole('button').last().click()
      await expect(player).toHaveJSProperty('paused', true)
      await expect
        .poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime))
        .toBeCloseTo(last.start, 1)
      await expect(page.getByText(last.instruction)).toBeVisible()
      await expect(page.getByRole('button', { name: 'Nächstes Kapitel' })).toBeDisabled()
      await page.getByRole('button', { name: 'Vorheriges Kapitel' }).press('Enter')
      await expect(page.getByText(film.chapters.at(-2)!.instruction)).toBeVisible()
      expect(requests.some((url) => url.includes('engine.worker-'))).toBe(false)
      expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(player).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    },
  )
}

test('cached text instructions work offline when the requested recording is unavailable', async ({
  page,
  context,
}) => {
  await page.goto('./?film=01')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: /Projektkopie und Wiederherstellung/ }).click()
  await page.getByRole('button', { name: 'Video abspielen' }).click()
  await expect(page.getByRole('alert')).toContainText('Video ist nicht verfügbar')
  await page.getByRole('button', { name: 'Nächstes Kapitel' }).click()
  await expect(page.getByText(demos[3]!.chapters[1]!.instruction)).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Projektkopie und Wiederherstellung/ }),
  ).toHaveAttribute('aria-current', 'page')
})

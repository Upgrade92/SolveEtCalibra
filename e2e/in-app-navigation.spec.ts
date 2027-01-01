import { test, expect, type Page } from '@playwright/test'
import { shorts } from '../src/learning/shorts'

const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
const engines = (page: Page) => page.workers().filter((w) => w.url().includes('engine.worker-'))

test('UX.07 · a project-bound edit survives history, a language switch and a separate winter engine', async ({
  page,
  context,
}) => {
  await page.goto('./?lang=de#project=default')
  const raw = page.getByLabel('Rohwert', { exact: true })
  await raw.fill('839')
  await page.getByLabel('Kommentar', { exact: true }).fill('Versuch 839')
  const original = engines(page)[0]
  await link(page, 'Lernzentrum').press('Enter')
  await expect(page.getByRole('heading', { name: 'Lernzentrum', level: 1 })).toBeFocused()
  await expect(page).toHaveURL(/\?learn=01&lang=de$/)
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Kurzvideos' }).getByRole('link').first().click()
  await button(page, 'Nächstes Kapitel').click()
  await expect(page).toHaveURL(/film=01&lang=de&chapter=step-02$/)
  await link(page, 'Beispiel öffnen').click()
  await expect(page.getByText('Fehlt · THM_01')).toBeVisible()
  expect(engines(page)).toHaveLength(2)
  await page.getByRole('checkbox', { name: /Thermik/ }).check()
  await button(page, 'Nachweis ansehen').click()
  await expect(page.getByText('2 von 5 xCUs geändert')).toBeVisible()
  await page.goBack()
  await expect(page.locator('[aria-current=step]')).toContainText('Thermik ergänzen')
  await expect.poll(() => engines(page).length).toBe(1)
  expect(engines(page)[0]).toBe(original)
  await button(page, 'EN').click()
  await link(page, 'Back to workbench').click()
  await expect(page).toHaveURL(/\?lang=en#project=default$/)
  await expect(link(page, 'Learning centre')).toBeFocused()
  await expect(page.getByLabel('Raw value', { exact: true })).toHaveValue('839')
  await expect(page.getByRole('textbox', { name: 'Comment', exact: true })).toHaveValue(
    'Versuch 839',
  )
  await button(page, 'DE').click()
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText('Versuch 839', { exact: true }).first()).toBeVisible()
  expect(context.pages()).toHaveLength(1)
})

test('UX.07 · global search, nested guides, back, forward and modified clicks', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=en')
  const raw = page.getByLabel('Raw value', { exact: true })
  await raw.fill('824')
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox').fill('RC-31')
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /Check readback corpus/ })
    .click()
  await expect(page.getByRole('status')).toContainText('31 / 31')
  await link(page, 'Compare full image').click()
  await expect(page.getByRole('status')).toContainText('14 / 14')
  await page.goBack()
  await expect(page.getByRole('status')).toContainText('31 / 31')
  await page.goForward()
  await expect(page.getByRole('status')).toContainText('14 / 14')
  await link(page, 'Back to workbench').click()
  await expect(raw).toHaveValue('824')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(context.pages()).toHaveLength(1)
  const opened = context.waitForEvent('page')
  await link(page, 'Learning centre').click({ modifiers: ['Control'] })
  const other = await opened
  await expect(other).toHaveURL(/\?learn=01&lang=en$/)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Learning centre')
  expect(engines(other)).toHaveLength(0)
  await other.close()
  await expect(raw).toHaveValue('824')
})

test('UX.07 · a handoff form survives the visit to the qualification kit', async ({
  page,
  context,
}) => {
  await page.goto('./?contract=e8&lang=en')
  await button(page, 'Fill in form').click()
  await page.getByRole('combobox', { name: 'Recovery run' }).selectOption('DR-04')
  await page.getByRole('article', { name: 'Restore' }).getByRole('checkbox').check()
  await link(page, 'Qualification kit').click()
  await expect(page.getByRole('status')).toContainText('7/7')
  await page.goBack()
  await expect(page.getByRole('combobox', { name: 'Recovery run' })).toHaveValue('DR-04')
  await expect(page.getByRole('article', { name: 'Restore' }).getByRole('checkbox')).toBeChecked()
  expect(context.pages()).toHaveLength(1)
})

test('UX.07 · mobile library and offline short video keep chapter and subtitles on one timeline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('./?learn=01&lang=en')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  const menu = page.getByRole('combobox', { name: 'Choose video' })
  await expect(menu.locator('optgroup')).toHaveCount(2)
  await expect(menu.locator('option')).toHaveCount(10)
  await menu.selectOption('./?film=01&lang=en')
  await button(page, 'Next chapter').click()
  await button(page, /^Save offline/).click()
  await expect(button(page, /^Remove offline copy/)).toBeEnabled()
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('[aria-current=step]')).toContainText(shorts[0]!.chapters[1]!.en.label)
  await button(page, 'Play video').click()
  const video = page.locator('video')
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThanOrEqual(5)
  await video.evaluate((v: HTMLVideoElement) => v.pause())
  await button(page, 'DE').click()
  await expect
    .poll(() =>
      video.evaluate(
        (v: HTMLVideoElement) =>
          Array.from(v.textTracks).find((t) => t.mode === 'showing')?.language,
      ),
    )
    .toBe('de')
  await button(page, /^Offline-Kopie löschen/).click()
  await expect(button(page, /^Offline speichern/)).toBeVisible()
  await page.getByRole('combobox', { name: 'Video wählen' }).selectOption('./?learn=01&lang=de')
  await expect(page.locator('video')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Einstieg', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(context.pages()).toHaveLength(1)
})

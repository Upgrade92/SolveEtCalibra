import { navigate } from './navigation'
import { test, expect, type Page, type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const button = (root: Page | Locator, name: string | RegExp) =>
  root.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return readFile(await (await event).path())
}

test('DE ↔ EN keeps an unsaved edit, variant, role, project hash and saved export intact', async ({
  page,
}) => {
  await page.goto('./?lang=de#project=default')
  await expect(page.getByRole('heading', { name: 'Kalibrierdaten' })).toBeVisible()
  await field(page, 'Rohwert').fill('826')
  const note = 'DE → EN · Änderung $&'
  await field(page, 'Kommentar').fill(note)
  await button(page, 'EN').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page).toHaveTitle('SolveEtCalibra · Calibration data')
  await expect(page).toHaveURL(/\?lang=en#project=default$/)
  await expect(field(page, 'Raw value')).toHaveValue('826')
  await expect(page.getByRole('textbox', { name: 'Comment', exact: true })).toHaveValue(note)
  await expect(field(page, 'Active variant')).toHaveValue('Basis')
  await expect(field(page, 'Role')).toHaveValue('pilot')
  await expect(page.getByRole('heading', { name: 'Idle speed', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Learning centre', exact: true })).toHaveAttribute(
    'href',
    './?learn=01&lang=en',
  )
  await button(page, 'DE').click()
  await expect(field(page, 'Rohwert')).toHaveValue('826')
  await expect(page.getByRole('textbox', { name: 'Kommentar', exact: true })).toHaveValue(note)
  await button(page, 'Änderung speichern').click()
  await expect(page.getByText(note).first()).toBeVisible()
  await button(page, 'Export').click()
  const german = await download(page, 'Projekt als JSON')
  const dialog = page.getByRole('dialog')
  await button(dialog, 'EN').click()
  const english = await download(page, 'Project as JSON')
  expect(english.equals(german)).toBe(true)
  await expect(
    dialog.getByText(createHash('sha256').update(english).digest('hex'), { exact: true }),
  ).toBeVisible()
  await button(dialog, 'Close').click()
  await page.goto('./?view=editor')
  await expect(field(page, 'Raw value')).toHaveValue('826')
  await expect(button(page, 'EN')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'History').click()
  await button(page, 'DE').click()
  await expect(button(page, 'Verlauf')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(note).first()).toBeVisible()
})

test('dialog edits and pending errors change language without closing or retrying', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  await button(page, /^Projects\b/).click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'Create copy').click()
  await field(page, 'Local project name').fill('Winter Nord')
  await button(dialog, 'DE').click()
  await expect(field(page, 'Lokaler Projektname')).toHaveValue('Winter Nord')
  await button(dialog, 'Schließen').click()
  await button(page, 'Import').click()
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'invalid.hex',
    mimeType: 'text/plain',
    buffer: Buffer.from(':0100100001EF\n:00000001FF'),
  })
  await expect(dialog.getByRole('alert')).toContainText('Die Prüfsumme ist falsch.')
  await button(dialog, 'EN').click()
  await expect(dialog.getByRole('alert')).toContainText('The checksum is incorrect. (CHECKSUM')
  await expect(page).toHaveURL(/\?lang=en$/)
})

test('the isolated Winter Trial preserves its selection and its manifest across language changes', async ({
  page,
}) => {
  await page.goto('./?demo=winter&lang=en')
  await expect(page.getByRole('heading', { name: 'Winter Trial' })).toBeVisible()
  await expect(page.getByText('Missing · THM_01')).toBeVisible()
  await field(page, 'Thermal management').check()
  await button(page, 'DE').click()
  await expect(field(page, 'Thermik')).toBeChecked()
  await button(page, 'Nachweis ansehen').click()
  await button(page, 'Details zu ECM_01').click()
  const before = await download(page, 'Manifest speichern')
  await button(page, 'EN').click()
  await expect(button(page, 'Details for ECM_01')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('EgrLimit', { exact: true }).first()).toBeVisible()
  expect((await download(page, 'Save manifest')).equals(before)).toBe(true)
  await expect(page).toHaveURL(/\?demo=winter&lang=en$/)
})

test('video steps switch in place on mobile, including with storage blocked', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new Error('disabled')
      },
    }),
  )
  await page.goto('./?film=01&lang=en')
  await button(page, 'Play video').click()
  await expect(page.locator('video')).toBeVisible()
  await expect
    .poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThan(0)
  await button(page, 'Next chapter').click()
  await expect(page.locator('.lc-note')).toContainText('Add thermal management')
  const player = page.locator('video')
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime)).toBe(5)
  await button(page, 'DE').click()
  await expect(page.locator('.lc-note')).toContainText('Thermik ergänzen')
  expect(await player.evaluate((video: HTMLVideoElement) => video.currentTime)).toBe(5)
  await expect(page).toHaveURL(/\?film=01&lang=de&chapter=step-02$/)
  await button(page, 'EN').click()
  await expect(page.getByRole('link', { name: 'Open example' })).toHaveAttribute(
    'href',
    './?demo=winter&lang=en',
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(page.workers()).toHaveLength(0)
})

test('English navigation, audit filtering and the print view retain the chosen role and query', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  await field(page, 'Role').selectOption('authority')
  for (const name of [
    'Project overview',
    'Comparison',
    'Variants',
    'Components',
    'Templates',
    'Vehicle',
    'Tasks',
    'Review',
    'Access rights',
    'Audit log',
  ] as const) {
    await navigate(page, name)
    await expect(page.locator('h1')).toHaveText(name)
  }
  await page.locator('.audit input[type=search]').fill('Values changed')
  await expect(page.locator('.audit details').first()).toContainText('Values changed')
  await button(page, 'DE').click()
  await expect(field(page, 'Rolle')).toHaveValue('authority')
  await expect(page.locator('.audit input[type=search]')).toHaveValue('Values changed')
  await expect(page.locator('.audit details').first()).toContainText('Werte geändert')
  await button(page, 'EN').click()
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.printed =
        document.querySelector('.audit details[open]')?.textContent ?? ''
    }
  })
  await button(page, 'Print / PDF').click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-printed',
    /Values changed.*SHA-256.*Predecessor/s,
  )
})

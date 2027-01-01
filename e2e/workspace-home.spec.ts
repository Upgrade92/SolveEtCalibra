import { test, expect, type Page } from '@playwright/test'

const action = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: true })
const link = (p: Page, name: string) => p.getByRole('link', { name, exact: true })
const heading = (p: Page, name: string) => p.getByRole('heading', { name, exact: true, level: 1 })

test('UX.01 · fresh workspace separates project data from the three guided paths', async ({
  page,
}) => {
  const movies: string[] = []
  page.on('request', (req) => {
    if (req.url().includes('.webm')) movies.push(req.url())
  })
  await page.goto('./?lang=de')
  await expect(heading(page, 'Arbeitsplatz')).toBeVisible()
  await expect(page).toHaveTitle('SolveEtCalibra · Arbeitsplatz')
  await expect(page.getByRole('heading', { name: 'Orion GT', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Arbeitsbereiche' })).toBeVisible()
  await expect(link(page, 'Änderung verfolgen')).toHaveAttribute('href', './?guide=CR-291&lang=de')
  await expect(link(page, 'Winterversuch starten')).toHaveAttribute(
    'href',
    './?demo=winter&lang=de',
  )
  await expect(link(page, 'Pilotarchiv prüfen')).toHaveAttribute(
    'href',
    './?contract=e8&archive=1&lang=de',
  )
  await expect(page.locator('.ws-learn')).toContainText('6 Lernfolgen · 4 Kurzvideos')
  await expect(page.locator('a[href*="film="]')).toHaveCount(0)
  expect(movies).toEqual([])
  await action(page, 'Projekte').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await action(page, 'Import').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await action(page, 'EN').click()
  await expect(heading(page, 'Workspace')).toBeVisible()
  await expect(page).toHaveTitle('SolveEtCalibra · Workspace')
  await link(page, 'Check pilot archive').click()
  const archive = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(archive.getByRole('status')).toContainText('Return verified')
  expect(archive.workers().filter((w) => w.url().includes('engine.worker-'))).toHaveLength(1)
  await archive.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(heading(page, 'Workspace')).toBeVisible()
})

test('UX.01 · project totals lead to the filtered variants, task scope and journal', async ({
  page,
}) => {
  await page.goto('./')
  await action(page, /^Gesperrte Varianten 1$/).click()
  await expect(page.getByLabel('Status filtern')).toHaveValue('blocked')
  await expect(page.getByText('1–1 von 1', { exact: true })).toBeVisible()
  await page.getByLabel('Status filtern').selectOption('all')
  await action(page, 'Arbeitsplatz').click()
  await action(page, /^Gesperrte Varianten 1$/).click()
  await expect(page.getByLabel('Status filtern')).toHaveValue('blocked')
  await action(page, 'Arbeitsplatz').click()
  await action(page, /^Offene Aufgaben \d+$/).click()
  await expect(action(page, 'Gesamtes Projekt')).toHaveAttribute('aria-pressed', 'true')
  await expect(action(page, /^Nicht abgeschlossen 3$/)).toHaveAttribute('aria-pressed', 'true')
  await action(page, 'Arbeitsplatz').click()
  await action(page, 'Audit-Log öffnen').click()
  await expect(heading(page, 'Audit-Log')).toBeVisible()
  await page.reload()
  await action(page, 'Fortsetzen · Audit-Log').click()
  await expect(heading(page, 'Audit-Log')).toBeVisible()
})

test('UX.01 · return to a live edit, including after switching languages and opening a reference case', async ({
  page,
}) => {
  await page.goto('./')
  await action(page, 'Kalibrierung öffnen').click()
  await expect(heading(page, 'Kalibrierdaten')).toBeFocused()
  await page.getByLabel('Rohwert', { exact: true }).fill('821')
  await page.getByLabel('Kommentar', { exact: true }).fill('offen 42')
  await action(page, 'Arbeitsplatz').click()
  await expect(heading(page, 'Arbeitsplatz')).toBeFocused()
  await action(page, 'EN').click()
  await link(page, 'Trace a change').click()
  const guide = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(guide).toHaveURL(/guide=CR-291&lang=en/)
  await guide.getByRole('link', { name: 'Back to workbench' }).click()
  await action(page, 'Resume · Calibration data').click()
  await expect(page.getByLabel('Raw value', { exact: true })).toHaveValue('821')
  await expect(page.getByRole('textbox', { name: 'Comment', exact: true })).toHaveValue('offen 42')
})

test('UX.01 · no hidden focus in the closed mobile drawer, Escape and navigation return focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./?lang=de')
  await expect(heading(page, 'Arbeitsplatz')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(link(page, 'Zum Inhalt')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(action(page, 'Kalibrierung öffnen')).toBeFocused()
  for (let n = 0; n < 12; n++) {
    const target = page.locator(':focus')
    await expect(target).toBeInViewport()
    if (await link(page, 'Pilotarchiv prüfen').evaluate((el) => document.activeElement === el))
      break
    await page.keyboard.press('Tab')
  }
  await expect(link(page, 'Pilotarchiv prüfen')).toBeFocused()
  await action(page, 'Menü').click()
  await expect(action(page, 'Menü einklappen')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(action(page, 'Daten & Datenschutz')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(action(page, 'Menü einklappen')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(action(page, 'Menü')).toBeFocused()
  await action(page, 'Menü').click()
  await action(page, 'Varianten').click()
  await action(page, 'Vergleich').click()
  await expect(heading(page, 'Vergleich')).toBeFocused()
  await expect(action(page, 'Menü')).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('complementary')).toHaveCount(0)
})

test('UX.01 · every independent guide is reachable through a named group without a project hash', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  const navigation = page.getByRole('navigation', { name: 'Workspace navigation' })
  for (const [group, paths] of [
    [
      'Pilot & evidence',
      [
        'e7&review=1',
        'e7&package=1',
        'e7&plan=1',
        'e7&evidence=1',
        'e7&trace=1',
        'e7&pilot=1',
        'e7&kit=1',
        'e8',
        'e8&archive=1',
        'e8&runbook=1',
      ],
    ],
    [
      'Integration & API',
      [
        'e6',
        'e6&trace=1',
        'e6&recovery=1',
        'e7',
        'e7&roundtrip=1',
        'e7&readback=1',
        'e7&imageReadback=1',
        'e7&corpus=1',
      ],
    ],
  ] as const) {
    await action(page, group).click()
    for (const path of paths) {
      const dest = navigation.locator('a[href="./?contract=' + path + '&lang=en"]')
      await expect(dest).toBeVisible()
      await expect(dest).not.toHaveAttribute('target', '_blank')
    }
  }
  await expect(navigation.getByRole('link', { name: 'Learning centre' })).toHaveAttribute(
    'href',
    './?learn=01&lang=en',
  )
  await expect(navigation.locator('a[href*="film="]')).toHaveCount(0)
})

test('UX.01 · inputs survive a detour through the project overview for the same variant', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await page.getByLabel('Kommentar', { exact: true }).fill('nicht gespeichert')
  await page.getByLabel('Rohwert', { exact: true }).fill('815')
  await action(page, 'Arbeitsplatz').click()
  await action(page, 'Projektübersicht').click()
  await expect(page.getByLabel('Status filtern')).toHaveValue('all')
  await action(page, 'Kalibrierdaten').click()
  const note = page.getByRole('textbox', { name: 'Kommentar', exact: true })
  await expect(note).toHaveValue('nicht gespeichert')
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('815')
  await page.getByLabel('Aktive Variante').selectOption('Winter')
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('900')
  await expect(note).toHaveValue('')
})

test('UX.01 · offline start at 320 px with unavailable preferences keeps direct editor links', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw Error('blocked')
      },
    }),
  )
  await page.goto('./?view=editor&lang=en')
  await expect(heading(page, 'Calibration data')).toBeVisible()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.goto('./?lang=en')
  await expect(heading(page, 'Workspace')).toBeVisible()
  await expect(link(page, 'Check pilot archive')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await action(page, 'Open calibration').click()
  await expect(page.getByLabel('Raw value', { exact: true })).toBeVisible()
})

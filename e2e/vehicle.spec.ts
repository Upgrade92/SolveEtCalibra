import { navigate } from './navigation'
import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const box = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await btn(page, name).click()
  return (await event).path()
}
async function project(page: Page) {
  await btn(page, 'Export').click()
  const data = await readFile(await download(page, 'Projekt als JSON'), 'utf8')
  await btn(page, 'Schließen').click()
  return data
}
test('isolated winter trial catches missing xCU, changed files and replays offline in CI', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor')
  const before = await project(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await navigate(page, 'Fahrzeug')
  await btn(page, 'Winterversuch').click()
  await expect(page.getByText('Fehlt · THM_01')).toBeVisible()
  const open = btn(page, 'Nachweis ansehen')
  await expect(open).toBeDisabled()
  await box(page, 'Thermik').check()
  await expect(open).toBeEnabled()
  await open.click()
  await expect(page.getByRole('heading', { name: 'Winter_02' })).toBeVisible()
  await expect(page.getByText('2 von 5 xCUs geändert')).toBeVisible()
  await btn(page, 'Details zu ECM_01').click()
  for (const text of ['28 %', '26 %', '-2 Prozentpunkte', 'SIM-001', 'SIM-002'])
    await expect(page.getByText(text, { exact: true }).filter({ visible: true })).toBeVisible()
  const file = await download(page, 'Manifest speichern')
  const data = await readFile(file)
  await expect(
    page.getByText(createHash('sha256').update(data).digest('hex'), { exact: true }),
  ).toBeVisible()
  const input = field(page, 'Manifest prüfen')
  await input.setInputFiles(file)
  await expect(page.getByText('Manifest stimmt überein')).toBeVisible()
  await input.setInputFiles({
    name: 'anders.json',
    mimeType: 'application/json',
    buffer: Buffer.concat([data, Buffer.from(' ')]),
  })
  await expect(page.getByText('Manifest weicht ab')).toBeVisible()
  const snapshot = await download(page, 'Beispielprojekt speichern')
  const check = spawnSync(
    process.execPath,
    [
      'scripts/check-project.mjs',
      snapshot,
      '--vehicle',
      'Winter_02',
      '--baseline',
      'Serie_01',
      '--manifest',
      file,
    ],
    { encoding: 'utf8', timeout: 15000 },
  )
  expect(check.status, check.stdout + check.stderr).toBe(0)
  expect(JSON.parse(check.stdout)).toMatchObject({ units: 5, ok: true })
  await page.setViewportSize({ width: 390, height: 900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.setViewportSize({ width: 1280, height: 900 })
  await btn(page, 'Neuer Stand').click()
  expect(await project(page)).toBe(before)
})
test('preflight keeps filtered blockers, enforces reference membership and persists the new vehicle proof', async ({
  page,
}) => {
  await page.goto('./?view=editor')
  await navigate(page, 'Fahrzeug')
  const save = btn(page, 'Fahrzeug bündeln')
  await box(page, 'Basis').check()
  await box(page, 'Winter').check()
  await box(page, 'Getriebe').check()
  await field(page, 'Varianten suchen').fill('getriebe')
  await expect(page.getByText('Doppelt · ECM_01')).toBeVisible()
  await expect(page.getByText(/Review offen/)).toBeVisible()
  await expect(save).toBeDisabled()
  await btn(page, 'Basis prüfen').click()
  await expect(page.getByRole('heading', { name: 'Prüfung', exact: true })).toBeVisible()
  await field(page, 'Rolle').selectOption('authority')
  await field(page, 'Kommentar').fill('Kontrolle')
  await btn(page, 'Review bestätigen').click()
  await expect(btn(page, 'Review bestätigen')).toHaveCount(0)
  await field(page, 'Rolle').selectOption('pilot')
  await field(page, 'Kommentar').fill('Geprüft')
  await btn(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await navigate(page, 'Fahrzeug')
  await box(page, 'Basis').check()
  await box(page, 'Getriebe').check()
  await field(page, 'Fahrzeug-ID').fill('R1')
  await field(page, 'Kommentar').fill('Erster Stand')
  await save.click()
  await expect(page.getByRole('heading', { name: 'R1', exact: true })).toBeVisible()
  await btn(page, 'Neuer Stand').click()
  await page.getByRole('combobox', { name: 'Referenzfahrzeug', exact: true }).selectOption('R1')
  await box(page, 'Getriebe').uncheck()
  await field(page, 'Fahrzeug-ID').fill('R2')
  await field(page, 'Kommentar').fill('Zweiter Stand')
  await expect(page.getByText('Fehlt · TCM_01')).toBeVisible()
  await expect(save).toBeDisabled()
  await box(page, 'Getriebe').check()
  await save.click()
  await expect(page.getByText('0 von 2 xCUs geändert')).toBeVisible()
  const first = await readFile(await download(page, 'Manifest speichern'), 'utf8')
  expect(JSON.parse(first).baseline.id).toBe('R1')
  await page.reload()
  await navigate(page, 'Fahrzeug')
  await btn(page, 'Nachweise').click()
  await expect(page.getByRole('heading', { name: 'R2', exact: true })).toBeVisible()
  expect(await readFile(await download(page, 'Manifest speichern'), 'utf8')).toBe(first)
})

test('direct demonstration never opens the workspace, including on an offline reload', async ({
  page,
  context,
}) => {
  await page.goto('./?demo=winter')
  const storeNames = () =>
    page.evaluate(async () => (await indexedDB.databases()).map((x) => x.name))
  await expect(page.getByRole('heading', { name: 'Winterversuch', exact: true })).toBeVisible()
  await expect(btn(page, 'Import')).toHaveCount(0)
  await expect(btn(page, 'Export')).toHaveCount(0)
  await expect(page.getByText('Orion GT')).toHaveCount(0)
  await expect(page.getByText('Fehlt · THM_01')).toBeVisible()
  expect(await storeNames()).not.toContain('SolveEtCalibra-v1')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await box(page, 'Thermik').check()
  await btn(page, 'Nachweis ansehen').click()
  await expect(page.getByText('2 von 5 xCUs geändert')).toBeVisible()
  await btn(page, 'Details zu TCM_01').click()
  await expect(page.getByText('3300 rpm', { exact: true })).toBeVisible()
  expect(await storeNames()).not.toContain('SolveEtCalibra-v1')
})

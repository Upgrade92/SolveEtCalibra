import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { demo } from '../src/reports'
import { apply, canonical, tip, type Project } from '../src/core'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const comment = (page: Page) => page.getByLabel('Kommentar', { exact: true })
async function open(page: Page) {
  await page.goto('./?view=editor')
  await button(page, 'Vorlagen').click({ timeout: 5000 })
  await expect(page.getByRole('heading', { name: 'Kaltstart · v1' })).toBeVisible()
}
test('preview respects role, xCU and filters, then tracks the confirmed values into a release', async ({
  page,
}) => {
  await open(page)
  const choose = page.getByLabel('Aktive Variante')
  const apply = button(page, 'Vorlage übernehmen')
  await expect(page.getByText('900 rpm', { exact: true })).toBeVisible()
  await expect(page.getByText('800 rpm', { exact: true })).toBeVisible()
  await expect(apply).toBeDisabled()
  await choose.selectOption('Getriebe')
  await expect(page.getByText(/andere xCU/)).toBeVisible()
  await expect(apply).toBeDisabled()
  await choose.selectOption('Basis')
  await page.getByLabel('Rolle').selectOption('authority')
  await expect(button(page, 'Neue Vorlage')).toBeDisabled()
  await expect(button(page, 'Gesperrt')).toContainText('2')
  await expect(apply).toBeDisabled()
  await page.getByLabel('Rolle').selectOption('pilot')
  await page.getByLabel('Vorlagenparameter suchen').fill('idle')
  await expect(page.getByText('1–1 von 1', { exact: true })).toBeVisible()
  await expect(page.getByText(/Alle 2 Änderungen/)).toBeVisible()
  await comment(page).fill('Versuch Winter in Basis')
  await apply.click()
  await expect(page.getByText(/Alle Werte stimmen/)).toBeVisible()
  await button(page, 'Verwendung').click()
  await expect(button(page, 'Übernahmen')).toContainText('1')
  await expect(button(page, 'Aktive Varianten')).toContainText('1')
  await button(page, 'Prüfung').click()
  await page.getByLabel('Rolle').selectOption('authority')
  await comment(page).fill('Freigabe prüfen')
  await button(page, 'Review bestätigen').click()
  await expect(button(page, 'Review bestätigen')).toHaveCount(0)
  await page.getByLabel('Rolle').selectOption('pilot')
  await comment(page).fill('OK')
  await button(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await button(page, 'Fahrzeug').click()
  await page.getByLabel('Fahrzeug-ID').fill('Nord')
  await page.getByRole('checkbox', { name: 'Basis' }).check()
  await page.getByRole('checkbox', { name: 'Getriebe' }).check()
  await comment(page).fill('Testfahrzeug')
  await button(page, 'Fahrzeug bündeln').click()
  await expect(page.getByRole('heading', { name: 'Nord' })).toBeVisible()
  await page.reload()
  await button(page, 'Vorlagen').click()
  await button(page, 'Verwendung').click()
  await button(page, 'Fahrzeugstände').click()
  await expect(page.getByText('Nord', { exact: true })).toBeVisible()
  const download = page.waitForEvent('download')
  await button(page, 'Nachweis als JSON').click()
  const file = await download
  const bytes = await readFile(await file.path())
  const data = JSON.parse(bytes.toString())
  expect(data.template).toMatchObject({ id: 'Kaltstart', version: 1, v: 'Winter' })
  expect(data.vehicles[0]).toMatchObject({ vehicle: 'Nord', v: 'Basis', count: 2 })
  expect(data.vehicles[0].origins[0].keys).toEqual(['IdleSpeed', 'StartSpeed'])
  await expect(
    page.getByText(createHash('sha256').update(bytes).digest('hex'), { exact: true }),
  ).toBeVisible()
})
test('creates two versions from different variants and reopens the older version offline on mobile', async ({
  page,
  context,
}) => {
  await open(page)
  await button(page, 'Neue Vorlage').click()
  await page.getByLabel('Vorlagenname').fill('Motor')
  await page.getByLabel('Gültigkeitsbereich').selectOption('schema')
  await page.getByRole('checkbox', { name: 'IdleSpeed', exact: true }).check()
  await comment(page).fill('Erster Stand')
  await button(page, 'Vorlage speichern').click()
  await expect(page.getByRole('heading', { name: 'Motor · v1' })).toBeVisible()
  await page.getByLabel('Aktive Variante').selectOption('Winter')
  await button(page, 'Neue Version').click()
  await comment(page).fill('Zweiter Stand')
  await button(page, 'Version speichern').click()
  await expect(page.getByRole('heading', { name: 'Motor · v2' })).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await button(page, 'Menü').click()
  await button(page, 'Vorlagen').click()
  await page.getByLabel('Vorlagen suchen').fill('Motor')
  await button(page, 'Motor · v1').click()
  await expect(page.getByRole('heading', { name: 'Motor · v1' })).toBeVisible()
  await expect(page.getByText('Erster Stand', { exact: true })).toBeVisible()
  await expect(page.getByText(/Alle Werte stimmen/)).toBeVisible()
  await button(page, 'Motor · v2').click()
  await expect(page.getByText('Zweiter Stand', { exact: true })).toBeVisible()
  await expect(page.getByText('900 rpm', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

async function restore(page: Page, project: Project) {
  const buffer = Buffer.from(canonical({ version: 1, events: project.log, head: tip(project) }))
  await button(page, 'Import').click()
  const modal = page.getByRole('dialog')
  await modal.locator('input[type=file]').setInputFiles({
    name: 'project.json',
    mimeType: 'application/json',
    buffer,
  })
  await modal.getByLabel('Wiederherstellungsziel').selectOption('replace')
  await modal.getByRole('checkbox').check()
  await button(page, 'Import übernehmen').click()
  await expect(modal).toHaveCount(0)
  await button(page, 'Vorlagen').click()
  return buffer
}
test('legacy snapshot opens with an empty library and a role change closes the draft', async ({
  page,
}) => {
  await open(page)
  const data = await restore(page, await demo(false))
  // Original pre-template Orion GT export. No seeding or journal rewrite on restore.
  expect(createHash('sha256').update(data).digest('hex')).toBe(
    '5ea21b3787ff7f079c298df9bdba1002a692d68fc78ef0d6088fd3b5f1e6acc2',
  )
  await expect(page.getByText('Noch keine Vorlagen.')).toBeVisible()
  await button(page, 'Neue Vorlage').click()
  await page.getByLabel('Vorlagenname').fill('Entwurf')
  await page.getByLabel('Rolle').selectOption('engineer')
  await expect(page.getByLabel('Vorlagen suchen')).toBeEnabled()
  await page.getByLabel('Rolle').selectOption('pilot')
  await expect(button(page, 'Neue Vorlage')).toBeEnabled()
  await button(page, 'Export').click()
  const download = page.waitForEvent('download')
  await button(page, 'Projekt als JSON').click()
  expect(await readFile(await (await download).path())).toEqual(data)
})
test('library keeps an older version on a later page when the target changes', async ({ page }) => {
  await open(page)
  let project = await demo()
  for (let i = 0; i < 13; i++) {
    project = await apply(
      project,
      { kind: 'template', id: 'Kaltstart', scope: 'schema', v: 'Winter', keys: ['IdleSpeed'] },
      'pilot',
      'Weitere Version ' + i,
      new Date(Date.UTC(2026, 1, i + 1)).toISOString(),
    )
  }
  await restore(page, project)
  await expect(page.getByRole('heading', { name: 'Kaltstart · v14' })).toBeVisible()
  const list = page.getByRole('region', { name: 'Bibliothek' })
  await list.getByRole('button', { name: 'Weiter' }).click()
  await button(page, 'Kaltstart · v1').click()
  await page.getByLabel('Aktive Variante').selectOption('Winter')
  await expect(page.getByText(/Alle Werte stimmen/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Kaltstart · v1', exact: true })).toBeVisible()
  await button(page, 'Neue Version').click()
  await expect(page.getByText(/Die 2 Parameter aus v1/)).toBeVisible()
  await page.getByLabel('Aktive Variante').selectOption('Basis')
  await expect(button(page, 'Neue Version')).toBeEnabled()
  await expect(page.getByText(/Alle 2 Änderungen/)).toBeVisible()
  await page.getByLabel('Vorlagen suchen').fill('Kaltstart')
  await expect(page.getByRole('heading', { name: 'Kaltstart · v14' })).toBeVisible()
})

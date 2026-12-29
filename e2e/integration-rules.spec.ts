import { navigate } from './navigation'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import model from '../examples/e3/orion-model.json' with { type: 'json' }

test('E3 · authority pins the model, pilot resolves a blocked pair and restores the same evidence offline', async ({
  page,
  context,
}) => {
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const field = (name: string) => page.getByLabel(name, { exact: true })
  await page.goto('./?view=editor&lang=de')
  await navigate(page, 'Prüfung')
  await field('Rolle').selectOption('authority')
  await field('Kommentar').fill('Basis geprüft')
  await btn('Review bestätigen').click()
  await expect(btn('Review bestätigen')).toHaveCount(0)
  await field('Rolle').selectOption('pilot')
  await field('Kommentar').fill('Versuch')
  await btn('Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await navigate(page, 'Fahrzeug')
  await page.locator('.integration-panel > summary').click()
  await expect(field('Modell laden')).toHaveCount(0)
  await field('Rolle').selectOption('authority')
  await page.locator('.integration-panel > summary').click()
  await field('Modell laden').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...model, sha256: '0'.repeat(64) })),
  })
  await expect(page.getByRole('alert')).toContainText('INTEGRATION_HASH')
  await expect(btn('Modell aktivieren')).toHaveCount(0)
  await field('Modell laden').setInputFiles('examples/e3/orion-model.json')
  await field('Modellwechsel begründen').fill('Orion GT · EU')
  await btn('Modell aktivieren').click()
  await expect(btn('Modell aktivieren')).toHaveCount(0)
  await field('Rolle').selectOption('pilot')
  await field('Basis').check()
  await field('Getriebe').check()
  await field('Fahrzeug-ID').fill('GT_EU')
  await field('Kommentar').fill('Synthetische Messung')
  await expect(btn('Fahrzeug bündeln')).toBeDisabled()
  await field('Istbeleg laden').setInputFiles('examples/e3/workshop-blocked.json')
  await expect(page.locator('.integration-result .vh-status')).toContainText('GT-01')
  await expect(btn('Fahrzeug bündeln')).toBeDisabled()
  await btn('EN').click()
  await expect(
    page.getByText('This combination is prohibited.', { exact: false }).first(),
  ).toBeVisible()
  await field('Load evidence').setInputFiles('examples/e3/workshop-pass.json')
  await expect(page.getByText('Integration checks passed')).toBeVisible()
  await field('Load evidence').setInputFiles({
    name: 'empty.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('alert')).toContainText('FORMAT')
  await expect(btn('Create vehicle configuration')).toBeDisabled()
  await field('Load evidence').setInputFiles('examples/e3/workshop-pass.json')
  await btn('Create vehicle configuration').click()
  await expect(page.getByRole('heading', { name: 'GT_EU' })).toBeVisible()
  const download = page.waitForEvent('download')
  await btn('Save manifest').click()
  const bytes = await readFile(await (await download).path())
  expect(JSON.parse(bytes.toString())).toMatchObject({
    format: 'solve-et-calibra/vehicle/2',
    integration: { modelSha256: model.sha256, passed: true },
  })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await navigate(page, 'Vehicle')
  await btn('Evidence').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.vh-proof .integration-result summary').click()
  await expect(page.locator('.vh-proof .integration-result')).toContainText(model.sha256)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  const restored = page.waitForEvent('download')
  await btn('Save manifest').click()
  expect(await readFile(await (await restored).path())).toEqual(bytes)
})

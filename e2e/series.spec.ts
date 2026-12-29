import { navigate } from './navigation'
import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await btn(page, name).click()
  return readFile(await (await event).path())
}
test('E5 · 200 variants, every preview page, atomic confirmation and offline replay', async ({
  page,
  context,
}) => {
  test.setTimeout(90000)
  await page.goto('./?view=editor&lang=de')
  await navigate(page, 'Variantenserien')
  const file = await download(page, 'Beispiel mit 200 Varianten')
  await btn(page, 'Import').click()
  await page
    .getByRole('dialog')
    .locator('input[type=file]')
    .setInputFiles({ name: 'GT-200.json', mimeType: 'application/json', buffer: file })
  await field(page, 'Lokaler Projektname').fill('Flotte')
  await btn(page, 'Import übernehmen').click()
  await btn(page, 'Hier wechseln').click()
  await expect(btn(page, /^Projekte\b/)).toContainText('Flotte')
  await navigate(page, 'Variantenserien')
  const submit = btn(page, 'Serie gemeinsam buchen · 200')
  await expect(submit).toBeDisabled()
  await expect(page.locator('.series-desk')).toContainText('Fehlalarme 1')
  await expect(page.locator('.series-desk')).toContainText('Übersehen 1')
  await page.locator('.series-entry summary').first().click()
  await expect(page.locator('.series-values').first()).toContainText('790 → 850')
  for (let i = 1; i <= 10; i++)
    await page.locator('.series-desk').getByRole('button', { name: 'Weiter', exact: true }).click()
  await field(page, 'Kommentar').fill('Freigabe der Serie')
  await expect(submit).toBeDisabled()
  await page.getByRole('checkbox', { name: /alle Ziele/ }).check()
  await submit.click()
  await expect(btn(page, 'Serie gemeinsam buchen · 0')).toBeDisabled()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await navigate(page, 'Variantenserien')
  await btn(page, 'EN').click()
  await expect(page.locator('.series-numbers')).toContainText('Unchanged200')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.series-entry summary').first().click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('E5 · authority sets the rule and binds an exact report, then revokes it', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  await field(page, 'Rolle').selectOption('authority')
  await navigate(page, 'Variantenserien')
  const selectedRule = page.getByRole('combobox', { name: 'Aktive Regel', exact: true })
  for (const id of ['Warm', 'Cold']) {
    if (id === 'Cold') await selectedRule.selectOption('')
    await field(page, 'Regel-ID').fill(id)
    await field(page, 'Verantwortlich').fill('Team')
    await field(page, 'Gültig bis (UTC)').fill('2099-12-31')
    await page.locator('.series-fields input[type=number]').nth(0).fill('60')
    await page.locator('.series-fields input[type=number]').nth(1).fill('110')
    await field(page, 'Kommentar').fill('Feldversuch')
    await btn(page, 'Regel aktivieren').click()
    await expect(page.locator('.series-numbers')).toBeVisible()
    await expect(selectedRule).toHaveValue(id)
  }
  await field(page, 'Rolle').selectOption('pilot')
  await expect(selectedRule).toHaveValue('Cold')
  await expect(page.locator('.series-desk')).toContainText('Regel-ID · Cold')
  await field(page, 'Rolle').selectOption('authority')
  await navigate(page, 'Prüfung')
  await field(page, 'Kommentar').fill('Review')
  await btn(page, 'Review bestätigen').click()
  await page.getByText('Berichtspflicht einrichten').click()
  await field(page, 'Prüfstand-ID').fill('Dyno')
  await field(page, 'Messkonfiguration').fill('Cold')
  await field(page, 'Begründung der Prüfstelle').fill('Pflicht')
  await btn(page, 'Prüfvorgabe aktivieren').click()
  const template = JSON.parse((await download(page, 'Berichtsvorlage speichern')).toString())
  const buffer = Buffer.from(
    JSON.stringify({
      ...template,
      id: 'Run42',
      date: '2026-01-01',
      until: '2099-12-31',
      result: 'pass',
      summary: 'Synthetic GT',
    }),
  )
  await page.getByText('Berichte und Vorgaben verwalten').click()
  await field(page, 'Prüfbericht laden').setInputFiles({
    name: 'run.json',
    mimeType: 'application/json',
    buffer,
  })
  await field(page, 'Begründung der Prüfstelle').fill('Lauf 42')
  await field(page, 'Sollprüfsumme (SHA-256)').fill('0'.repeat(64))
  await btn(page, 'Bericht binden').click()
  await expect(page.getByRole('alert')).toContainText('BENCH_HASH')
  await field(page, 'Sollprüfsumme (SHA-256)').fill(
    createHash('sha256').update(buffer).digest('hex'),
  )
  await btn(page, 'Bericht binden').click()
  await expect(page.getByText('Prüfbericht gültig')).toBeVisible()
  await field(page, 'Rolle').selectOption('pilot')
  await field(page, 'Kommentar').fill('OK')
  await btn(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await field(page, 'Rolle').selectOption('authority')
  await page.getByText('Berichte und Vorgaben verwalten').click()
  await field(page, 'Begründung der Prüfstelle').fill('Widerruf')
  await btn(page, 'Bericht widerrufen · Run42').click()
  await expect(page.locator('.bench-box .notice')).toHaveText('Prüfbericht widerrufen')
  await field(page, 'Rolle').selectOption('pilot')
  await field(page, 'Kommentar').fill('Check')
  await expect(btn(page, 'Stand freigeben')).toBeDisabled()
})

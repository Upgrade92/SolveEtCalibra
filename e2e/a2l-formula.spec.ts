import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode } from '../src/image'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function open(page: Page) {
  const dialog = page.getByRole('dialog')
  await button(page, 'Import').click()
  await dialog.getByText('Formelumrechnung · FORMULA').click()
  return dialog
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return readFile(await (await event).path(), 'utf8')
}
test('A2L.05 · offline setpoint, language change, raw review, restart and exports', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  // The initial worker may still be fetching SQLite when the cache is ready.
  // Finish the first launch, then start a fresh editor entirely offline.
  await expect(button(page, 'Import')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  const dialog = await open(page)
  await button(page, 'Mit Rückformel · pump.a2l').click()
  await expect(dialog).toContainText('PumpFlow · UBYTE · 120 → 144 l/h')
  await expect(dialog).toContainText('Coolant · UWORD · 320 → 40 °C')
  await expect(dialog).toContainText('Rückrechnung für alle Rohwerte geprüft')
  await expect(field(page, 'Variante')).toHaveValue('PumpBench')
  await dialog.getByLabel('Kommentar').fill('A2L.05')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
  await field(page, 'Parameter suchen').fill('PumpFlow')
  const raw = field(page, 'Rohwert'),
    physical = field(page, 'Physikalischer Sollwert · l/h')
  await expect(raw).toHaveValue('120')
  await field(page, 'Kommentar').fill('Fördermenge prüfen')
  await raw.fill('256')
  await expect(
    page.getByText('Rohwert außerhalb des gültigen Formelbereichs.', { exact: true }).first(),
  ).toBeVisible()
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await raw.fill('130')
  await physical.fill('1e-999')
  await expect(physical).toHaveAttribute('aria-invalid', 'true')
  await expect(button(page, 'Rohwert übernehmen · 0')).toHaveCount(0)
  await physical.fill('144,001')
  await expect(physical).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText(/Kein passender Rohwert/).first()).toBeVisible()
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await button(page, 'EN').click()
  await expect(field(page, 'Physical setpoint · l/h')).toHaveValue('144,001')
  await expect(page.getByText(/No matching raw value/).first()).toBeVisible()
  await field(page, 'Physical setpoint · l/h').fill('225.0')
  await expect(button(page, 'Use raw value · 150')).toBeVisible()
  await button(page, 'DE').click()
  await expect(raw).toHaveValue('130')
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await button(page, 'Rohwert übernehmen · 150').click()
  await expect(raw).toHaveValue('150')
  await expect(physical).toHaveValue('')
  await expect(page.getByRole('textbox', { name: 'Kommentar', exact: true })).toHaveValue(
    'Fördermenge prüfen',
  )
  await button(page, 'Änderung speichern').click()
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await page.reload()
  await field(page, 'Aktive Variante').selectOption('PumpBench')
  await field(page, 'Parameter suchen').fill('PumpFlow')
  await expect(raw).toHaveValue('150')
  await button(page, 'Export').click()
  expect(decode(await download(page, 'Intel HEX'), 'hex').bytes).toEqual(
    new Map([
      [0x3000, 150],
      [0x3001, 1],
      [0x3002, 64],
    ]),
  )
  expect(await download(page, 'CDFX · Profil 1')).toContain('<V>225</V>')
})
test('A2L.05 · missing inverse is preview-only and leaves an existing draft alone', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  await field(page, 'Rohwert').fill('811')
  const dialog = await open(page)
  await button(page, 'Ohne Rückformel · monitor.a2l').click()
  await expect(dialog).toContainText('PumpFlow · UBYTE · 120 → 144 l/h')
  await expect(dialog).toContainText('FORMULA_INV fehlt')
  await expect(dialog).toContainText('Nur Lesevorschau. Der gesamte Import bleibt gesperrt.')
  await expect(button(page, 'Import übernehmen')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(dialog).toContainText('Missing FORMULA_INV')
  await expect(dialog).toContainText('Preview only. The entire import is blocked.')
  await button(page, 'Close').click()
  await expect(field(page, 'Raw value')).toHaveValue('811')
})
test('A2L.05 · rejects a wrong inverse from an actual file before confirmation', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=en')
  await button(page, 'Import').click()
  const dialog = page.getByRole('dialog')
  const source = await readFile('examples/a2l-formula/pump.a2l', 'utf8')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'invalid.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from(source.replace('sqrt(X1 * 100)', 'X1 * 10')),
  })
  await expect(dialog).toContainText('The inverse is ambiguous')
  await dialog.getByRole('button', { name: 'DE', exact: true }).click()
  await expect(dialog).toContainText('Die Rückrechnung ist nicht eindeutig')
  await expect(button(page, 'Import übernehmen')).toHaveCount(0)
})

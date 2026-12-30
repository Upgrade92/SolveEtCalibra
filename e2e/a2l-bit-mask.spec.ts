import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { navigate } from './navigation'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function accept(page: Page) {
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('2 Parameter eingelesen')
  await dialog.getByLabel('Kommentar').fill('BIT_MASK')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return readFile(await (await event).path(), 'utf8')
}
async function loadSchema(page: Page) {
  await page.goto('./?view=editor&lang=de')
  await button(page, 'Import').click()
  await page.getByText('Gemeinsames Speicherwort · BIT_MASK').click()
  await button(page, '1 · Struktur prüfen · flags.a2l').click()
  await expect(field(page, 'Variante')).toHaveValue('BitFields')
  await accept(page)
}
test('A2L.03 · reserved bits, field edits and correct target after offline restart', async ({
  page,
  context,
}) => {
  await loadSchema(page)
  const dialog = page.getByRole('dialog')
  await button(page, 'Export').click()
  await expect(dialog).toContainText('Für HEX und S19 fehlen Originalbits')
  await expect(button(page, 'Intel HEX')).toBeDisabled()
  await button(page, 'Intel HEX').focus()
  await expect(page.getByRole('tooltip')).toContainText('Parameterabbild')
  await button(page, 'Schließen').click()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await button(page, 'Import').click()
  await button(page, '2 · Werte prüfen · flags.hex').click()
  await expect(dialog).toContainText('Speicherwörter mit unbelegten Bits · 1')
  await accept(page)
  const raw = field(page, 'Rohwert')
  await expect(page.locator('.detail')).toContainText('BIT_MASK 0x0038')
  await expect(raw).toHaveValue('3')
  await raw.fill('8')
  await field(page, 'Kommentar').fill('Fan duty')
  await expect(page.locator('.detail .warn').first()).toContainText('passt nicht in die Bitmaske')
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await raw.fill('5')
  await button(page, 'Änderung speichern').click()
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await page.reload()
  await field(page, 'Aktive Variante').selectOption('BitFields')
  await expect(raw).toHaveValue('5')
  await field(page, 'Parameter suchen').fill('HeatLevel')
  await expect(raw).toHaveValue('6')
  await expect(page.locator('.detail')).toContainText('BIT_MASK 0x0700')
  await button(page, 'Export').click()
  expect(await download(page, 'Intel HEX')).toContain('123400A66B')
  await button(page, 'Schließen').click()
  await navigate(page, 'Prüfung')
  await field(page, 'Kommentar').fill('Synthetic')
  await button(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await button(page, 'Export').click()
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(dialog).toContainText('unselected bits from the target file')
  await dialog.getByText('HEX / S-record · Patch an existing file').click()
  await dialog.locator('input[type=file]').setInputFiles('examples/a2l-mask/original.s19')
  await field(page, 'Parameter IDs, separated by commas').fill('FanDuty')
  await dialog.getByRole('checkbox').check()
  await button(page, 'Check changes').click()
  await expect(dialog.getByRole('status')).toContainText('1 byte changed · 1 record')
  expect(await download(page, 'Save verified copy')).toBe(
    'S00700004D41534BCC\nS1071233ABC66ACD0B\nS5030001FB\nS9030000FC\n',
  )
})
test('A2L.03 · rejects overlapping masks in both languages and keeps draft', async ({ page }) => {
  await loadSchema(page)
  await field(page, 'Rohwert').fill('4')
  await button(page, 'Import').click()
  const dialog = page.getByRole('dialog')
  const text = await readFile('examples/a2l-mask/flags.a2l', 'utf8')
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'invalid.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from(text.replace('0x0700', '0x0108')),
  })
  await expect(dialog.getByRole('alert')).toContainText('gemeinsame Bits')
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await page.setViewportSize({ width: 320, height: 780 })
  await expect(dialog.getByRole('alert')).toContainText('overlapping bits')
  await expect(dialog.getByRole('textbox', { name: 'Comment' })).toHaveCount(0)
  await button(page, 'Close').click()
  await expect(field(page, 'Raw value')).toHaveValue('4')
  await button(page, 'Export').click()
  await expect(dialog).toContainText('Original bits are missing')
  await expect(button(page, 'Motorola S19')).toBeDisabled()
  await expect(
    dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).resolves.toBeLessThanOrEqual(1)
})

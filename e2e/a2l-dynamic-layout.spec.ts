import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode, serializeImage } from '../src/image'
import { navigate } from './navigation'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function accept(page: Page) {
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Kommentar').fill('A2L.04')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return readFile(await (await event).path(), 'utf8')
}
const example = 'examples/a2l-dynamic/'
test('A2L.04 · one A2L, two lengths, atomic migration and independent addresses', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  const dialog = page.getByRole('dialog')
  await button(page, 'Import').click()
  await dialog.getByText('Dynamische Kennlinie · NO_AXIS_PTS_X').click()
  await button(page, '2 Punkte · DIRECT').click()
  await expect(dialog).toContainText('Stützstellen / Kapazität · 2 / 4')
  await expect(dialog).toContainText('FNC_VALUES · DIRECT · 0x00002008')
  await expect(dialog).toContainText('4 Parameter eingelesen')
  await accept(page)
  await button(page, 'Import').click()
  await dialog
    .locator('input[type=file]')
    .setInputFiles([example + 'long.s19', example + 'curve.a2l'])
  await expect(dialog).toContainText('Stützstellen / Kapazität · 3 / 4')
  await expect(dialog).toContainText('FNC_VALUES · DIRECT · 0x0000200A')
  await dialog.getByRole('combobox', { name: 'Schema verwenden' }).selectOption('migrate')
  await expect(dialog).toContainText('Auch bestehende Werte werden ersetzt')
  await expect(dialog).toContainText('ADDED · Torque[2]')
  await accept(page)
  await field(page, 'Parameter suchen').fill('Torque[2]')
  await expect(field(page, 'Rohwert')).toHaveValue('300')
  await button(page, 'Export').click()
  expect(decode(await download(page, 'Intel HEX'), 'hex').bytes).toEqual(
    decode(await readFile(example + 'long.hex', 'utf8'), 'hex').bytes,
  )
})
test('A2L.04 · indirect edit survives offline restart, pointer mismatch blocks release copy', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  const dialog = page.getByRole('dialog')
  // The initial worker may still be fetching SQLite when the cache is ready.
  // Finish the first launch, then start a fresh editor entirely offline.
  await expect(button(page, 'Import')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await button(page, 'Import').click()
  await dialog.getByText('Dynamische Kennlinie · NO_AXIS_PTS_X').click()
  await button(page, '3 Punkte · PWORD / PLONG').click()
  await expect(dialog).toContainText('AXIS_PTS_X · PWORD 0x00002002 → 0x00002040')
  await expect(dialog).toContainText('FNC_VALUES · PLONG 0x00002008 → 0x00002080')
  await expect(field(page, 'Variante')).toHaveValue('CurveIndirect')
  await accept(page)
  await field(page, 'Parameter suchen').fill('Torque[1]')
  const raw = field(page, 'Rohwert')
  await expect(raw).toHaveValue('200')
  await expect(page.locator('.detail .axis-info')).toContainText('3 / 4')
  await expect(page.locator('.detail .axis-info')).toContainText('0x00002082')
  await raw.fill('520')
  await field(page, 'Kommentar').fill('Winter')
  await button(page, 'Änderung speichern').click()
  await expect(button(page, 'Änderung speichern')).toBeDisabled()
  await page.reload()
  await field(page, 'Aktive Variante').selectOption('CurveIndirect')
  await field(page, 'Parameter suchen').fill('Torque[1]')
  await expect(raw).toHaveValue('520')
  await navigate(page, 'Prüfung')
  await field(page, 'Kommentar').fill('Synthetic')
  await button(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await button(page, 'Export').click()
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(dialog).toContainText('Points / capacity · 3 / 4')
  await expect(dialog).toContainText('Protected bytes · 12')
  await dialog.getByText('HEX / S-record · Patch an existing file').click()
  const picker = dialog.locator('input[type=file]')
  const target = decode(await readFile(example + 'indirect.hex', 'utf8'), 'hex')
  target.bytes.set(0x2008, 0x90)
  const check = async () => {
    await field(page, 'Parameter IDs, separated by commas').fill('Torque[1]')
    await dialog.getByRole('checkbox').check()
    await button(page, 'Check changes').click()
  }
  await picker.setInputFiles({
    name: 'moved.hex',
    mimeType: 'text/plain',
    buffer: Buffer.from(serializeImage(target, 'hex')),
  })
  await check()
  await expect(dialog).toContainText('Check counters, pointers and protected bytes')
  await expect(button(page, 'Save verified copy')).toHaveCount(0)
  await picker.setInputFiles(example + 'indirect.s19')
  await check()
  await expect(dialog.getByRole('status')).toContainText('2 bytes changed')
  const copy = decode(await download(page, 'Save verified copy'), 's19')
  expect(copy.bytes).toEqual(target.bytes.set(0x2008, 0x80).set(0x2082, 8).set(0x2083, 2))
})
test('A2L.04 · missing image and corrupt count keep draft across language switch', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  const dialog = page.getByRole('dialog')
  await field(page, 'Rohwert').fill('899')
  await button(page, 'Import').click()
  const picker = dialog.locator('input[type=file]')
  await picker.setInputFiles(example + 'curve.a2l')
  await expect(dialog.getByRole('alert')).toContainText('gemeinsam auswählen')
  const invalid = decode(await readFile(example + 'short.hex', 'utf8'), 'hex')
  invalid.bytes.set(0x2000, 5)
  await picker.setInputFiles([
    { name: 'curve.a2l', mimeType: 'text/plain', buffer: await readFile(example + 'curve.a2l') },
    {
      name: 'bad.hex',
      mimeType: 'text/plain',
      buffer: Buffer.from(serializeImage(invalid, 'hex')),
    },
  ])
  await expect(dialog.getByRole('alert')).toContainText('Kapazität')
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(dialog.getByRole('alert')).toContainText('Check the counter and byte order')
  await expect(dialog.getByRole('textbox', { name: 'Comment' })).toHaveCount(0)
  await button(page, 'Close').click()
  await expect(field(page, 'Raw value')).toHaveValue('899')
})

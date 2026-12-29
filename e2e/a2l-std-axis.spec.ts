import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode } from '../src/image'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function accept(page: Page) {
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('11 Parameter eingelesen')
  await dialog.getByLabel('Kommentar').fill('STD_AXIS')
  await button(page, 'Import übernehmen').click()
  await expect(dialog).toHaveCount(0)
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return readFile(await (await event).path(), 'utf8')
}
test('A2L.02 · two-step example, live point editing, inline CDFX and offline recovery', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  await button(page, 'Import').click()
  await page.getByText('Eingebettete Achsen · STD_AXIS').click()
  await button(page, '1 · Struktur prüfen · torque.a2l').click()
  await expect(field(page, 'Variante')).toHaveValue('DirectMap')
  await accept(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await button(page, 'Import').click()
  await button(page, '2 · Werte prüfen · torque.hex').click()
  await accept(page)
  const search = field(page, 'Parameter suchen')
  const description = page.locator('.detail .axis-info')
  const map = page.locator('.cell-preview')
  await expect(map).toContainText('1500')
  await map.getByRole('button', { name: 'Torque[4] · 300', exact: true }).click()
  await expect(description).toContainText('1500 rpm')
  await expect(description).toContainText('30 °C')
  await expect(description).toContainText('STD_AXIS')
  await search.fill('Torque.X[1]')
  await expect(description).toContainText('Eingebettete Achse')
  await expect(field(page, 'Rohwert')).toHaveValue('150')
  await field(page, 'Rohwert').fill('165')
  await field(page, 'Kommentar').fill('Betriebspunkt verschoben')
  await button(page, 'Änderung speichern').click()
  await search.fill('Torque[4]')
  await expect(description).toContainText('1650 rpm')
  await expect(field(page, 'Rohwert')).toHaveValue('300')
  await page.reload()
  await field(page, 'Aktive Variante').selectOption('DirectMap')
  await search.fill('Torque[4]')
  await expect(description).toContainText('1650 rpm')
  await button(page, 'Export').click()
  const xml = await download(page, 'CDFX · Profil 1')
  expect(xml).toContain('<V>1650</V>')
  expect(xml).not.toContain('SW-INSTANCE-REF')
  const hex = await download(page, 'Intel HEX')
  expect(decode(hex, 'hex').bytes.get(0xfffb)).toBe(165)
})
test('A2L.02 · missing axis bytes and ambiguous layouts keep the active project and draft intact', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  const dialog = page.getByRole('dialog'),
    picker = dialog.locator('input[type=file]')
  await button(page, 'Import').click()
  await picker.setInputFiles('examples/a2l-std/torque.a2l')
  await accept(page)
  await field(page, 'Rohwert').fill('41')
  await button(page, 'Import').click()
  const data = await readFile('examples/a2l-std/torque.hex', 'utf8')
  await picker.setInputFiles({
    name: 'gap.hex',
    mimeType: 'text/plain',
    buffer: Buffer.from(data.slice(data.indexOf('\n') + 1)),
  })
  await expect(dialog.getByRole('alert')).toContainText('STD_AXIS')
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(dialog.getByRole('alert')).toContainText('Embedded axes')
  const a2l = await readFile('examples/a2l-std/torque.a2l', 'utf8')
  await picker.setInputFiles({
    name: 'ambiguous.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from(a2l.replace('FIX_NO_AXIS_PTS_X 3', 'NO_AXIS_PTS_X 1 UBYTE')),
  })
  await expect(dialog.getByRole('alert')).toContainText('fixed point counts')
  await expect(dialog.getByRole('textbox', { name: 'Comment' })).toHaveCount(0)
  await button(page, 'Close').click()
  await expect(field(page, 'Raw value')).toHaveValue('41')
})

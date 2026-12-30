import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { CompatibilityReport } from '../src/a2l-compatibility'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const mixed = 'examples/a2l-compatibility/mixed.a2l'
async function open(page: Page) {
  await button(page, 'Import').click()
  await button(page, 'A2L-Kompatibilität prüfen').click()
  const dialog = page.getByRole('dialog', { name: 'A2L-Kompatibilität' })
  await expect(dialog).toBeVisible()
  return dialog
}
async function download(page: Page, label: string) {
  const event = page.waitForEvent('download')
  await button(page, label).click()
  return JSON.parse(await readFile(await (await event).path(), 'utf8')) as CompatibilityReport
}

test('A2L.06 · offline diagnosis keeps the draft and exports the same evidence after a language switch', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  // The service worker can become ready before first-time project creation.
  await expect(field(page, 'Rohwert')).toHaveValue('800')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await field(page, 'Rohwert').fill('832')
  await field(page, 'Kommentar').fill('Kalibrierentwurf')
  const d = await open(page)
  await button(page, 'Drei Einstufungen').click()
  await expect(d.getByRole('status')).toContainText('Sollbestand abgeglichen')
  await expect(d.getByRole('status')).toContainText(
    'Die Übernahme des gesamten Moduls bleibt gesperrt.',
  )
  await expect(d.getByRole('row', { name: 'Schreibbar 1 3' })).toBeVisible()
  await expect(d.getByRole('row', { name: 'Nur lesbar 1 2' })).toBeVisible()
  await expect(d.getByRole('row', { name: 'Abgewiesen 1 1' })).toBeVisible()
  await expect(d.getByRole('table')).toContainText('33,3 %')
  await expect(button(page, 'Import übernehmen')).toHaveCount(0)
  const de = await download(page, 'Bericht als JSON speichern')
  expect(de).toMatchObject({
    profile: 'A2L.06/1',
    coverage: 'matched',
    objects: { total: 3 },
    cells: { total: 6 },
  })
  expect(de).not.toHaveProperty('ticket')
  await field(page, 'Objekt oder Zelle suchen').fill('Flow[1]')
  await d.getByText('Zellen anzeigen · 1', { exact: true }).press('Enter')
  await expect(d.getByText('Flow[1] · 0x00000104')).toBeVisible()
  await d.getByRole('button', { name: 'EN', exact: true }).click()
  const en = page.getByRole('dialog', { name: 'A2L compatibility' })
  await expect(field(page, 'Find object or cell')).toHaveValue('Flow[1]')
  await expect(en).toContainText('Missing FORMULA_INV')
  await expect(en.getByRole('table')).toContainText('33.3 %')
  expect(await download(page, 'Save report as JSON')).toEqual(de)
  await button(page, 'Back to import').click()
  await button(page, 'Close').click()
  await expect(field(page, 'Raw value')).toHaveValue('832')
  await expect(page.getByRole('textbox', { name: 'Comment', exact: true })).toHaveValue(
    'Kalibrierentwurf',
  )
})
test('A2L.06 · independently counted axes, active indirect cells and source changes', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  const d = await open(page)
  await button(page, 'Kennfeld').click()
  await expect(d.getByRole('table')).toContainText('100 %')
  await d.getByText('Zellen anzeigen · 11').click()
  await d.getByRole('button', { name: 'Nächste Zellen', exact: true }).click()
  await expect(d.getByText('Torque.Y[1] · 0x0000FFFF')).toBeVisible()
  await button(page, 'Indirekte Kennlinie').click()
  await expect(d.getByRole('status')).toContainText('indirect.a2l')
  await d.getByText('Zellen anzeigen · 6').click()
  await expect(d.getByText('Torque[1] · 0x00002082')).toBeVisible()
  await d.getByText('Eigene Dateien prüfen').click()
  const picker = d.locator('input[type=file]')
  await picker.setInputFiles(mixed)
  await expect(d.getByRole('status')).toContainText('Unabhängiger Sollbestand fehlt.')
  await expect(d.getByRole('table')).not.toContainText('%')
  await picker.setInputFiles([mixed, 'examples/a2l-compatibility/torque.reference.json'])
  await expect(d.getByRole('status')).toContainText('Sollbestand weicht ab')
  await expect(d.getByRole('table')).not.toContainText('%')
  await picker.setInputFiles(['examples/a2l-compatibility/mixed.reference.json', mixed])
  await expect(d.getByRole('status')).toContainText('Sollbestand abgeglichen')
  await expect(d.getByRole('table')).toContainText('33,3 %')
  await picker.setInputFiles({
    name: 'invalid.a2l',
    mimeType: 'text/plain',
    buffer: Buffer.from('/begin PROJECT Broken'),
  })
  await expect(d.getByRole('status')).toContainText('Diagnose abgebrochen')
  await expect(d.getByRole('table')).not.toContainText('%')
  const stopped = await download(page, 'Bericht als JSON speichern')
  expect(stopped).toMatchObject({ coverage: 'open', stopped: true, rows: [] })
  expect(stopped).not.toHaveProperty('percentages')
})
test('A2L.06 · failed regular import can be inspected without relaxing the import gate', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  await button(page, 'Import').click()
  const d = page.getByRole('dialog')
  await d.locator('input[type=file]').setInputFiles(mixed)
  await expect(d).toContainText('FORMULA_INVERSE')
  await button(page, 'A2L-Kompatibilität prüfen').click()
  await expect(d.getByRole('status')).toContainText('Abdeckung offen')
  await expect(d).toContainText('mixed.a2l · Zeile 10')
  await expect(d).toContainText('Rückrechnung liefert einen falschen')
  await expect(button(page, 'Import übernehmen')).toHaveCount(0)
  await button(page, 'Zurück zum Import').click()
  await expect(button(page, 'Import übernehmen')).toHaveCount(0)
  await expect(d.locator('input[type=file]')).toHaveValue('')
})

test('A2L.06 · changing the module replaces all findings, including the second page on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?view=editor&lang=de')
  const d = await open(page)
  await d.getByText('Eigene Dateien prüfen').click()
  const src = await readFile(mixed, 'utf8')
  const objects = Array.from(
    { length: 9 },
    (_, i) =>
      '/begin CHARACTERISTIC Point' +
      i +
      ' "" VALUE ' +
      i +
      ' L 0 NO_COMPU_METHOD 0 255 /end CHARACTERISTIC',
  )
  const multi = src.replace(
    '/end PROJECT',
    [
      '/begin MODULE Other ""',
      '/begin RECORD_LAYOUT L FNC_VALUES 1 UBYTE ROW_DIR DIRECT /end RECORD_LAYOUT',
      ...objects,
      '/end MODULE',
      '/end PROJECT',
    ].join('\n'),
  )
  await d
    .locator('input[type=file]')
    .setInputFiles({ name: 'multi.a2l', mimeType: 'text/plain', buffer: Buffer.from(multi) })
  const modules = d.getByRole('combobox', { name: 'A2L-Modul', exact: true })
  await modules.selectOption('Other')
  await expect(d.getByRole('row', { name: 'Schreibbar 9 9' })).toBeVisible()
  await d.getByRole('button', { name: 'Nächste Objekte' }).click()
  await expect(d.getByText('Point8', { exact: true })).toBeVisible()
  await modules.selectOption('ECU')
  await expect(d.getByRole('row', { name: 'Schreibbar 1 3' })).toBeVisible()
  await expect(d.getByText('Point8', { exact: true })).toHaveCount(0)
  await expect(d.getByRole('table')).not.toContainText('%')
  expect(await d.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
})

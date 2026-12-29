import { navigate } from './navigation'
import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function load(page: Page, name: string | Buffer) {
  await btn(page, 'Import').click()
  const dlg = page.getByRole('dialog')
  await dlg
    .locator('input[type=file]')
    .setInputFiles(
      typeof name === 'string'
        ? 'examples/e4/' + name
        : { name: 'transfer.cdfx', mimeType: 'application/xml', buffer: name },
    )
  await dlg.getByLabel('Kommentar').fill('E4')
  await btn(page, 'Import übernehmen').click()
  await expect(dlg).toHaveCount(0)
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await btn(page, name).click()
  return readFile(await (await event).path())
}
test('E4 · axes, unambiguous verbal editing and a CDFX round trip', async ({ page }) => {
  await page.goto('./?view=editor&lang=de')
  await btn(page, 'Import').click()
  await page.getByText('E4 · Beispieldateien').click()
  const example = page.waitForEvent('download')
  await page.getByRole('link', { name: 'bench.a2l' }).click()
  expect(await readFile(await (await example).path())).toEqual(
    await readFile('examples/e4/bench.a2l'),
  )
  await btn(page, 'Schließen').click()
  await load(page, 'bench.a2l')
  await load(page, 'values.hex')
  const search = field(page, 'Parameter suchen')
  await search.fill('Torque[4]')
  await expect(page.locator('.detail .axis-info')).toContainText('rpm')
  await expect(page.locator('.detail .axis-info')).toContainText('30 °C')
  await btn(page, 'Export').click()
  const xml = await download(page, 'CDFX · Profil 1')
  expect(xml.toString()).toContain('<VT>Drive</VT>')
  // E7 must accept the unmodified export with the default xCU, including its exact bytes.
  expect(xml).toEqual(await readFile('examples/e7/bench.cdfx'))
  await btn(page, 'Schließen').click()
  await search.fill('Band')
  await field(page, 'Tabellentext').fill('Hot')
  await expect(page.getByText(/Kein eindeutiger Rohwert/)).toBeVisible()
  await field(page, 'Rohwert').fill('24')
  await expect(field(page, 'Tabellentext')).toHaveValue('')
  await expect(page.locator('.detail')).toContainText('Vorschau · Hot')
  await field(page, 'Kommentar').fill('Bereich')
  await expect(btn(page, 'Änderung speichern')).toBeEnabled()
  await search.fill('Mode')
  await expect(page.locator('.detail .value')).toContainText('Drive')
  await field(page, 'Tabellentext').fill('Off & idle')
  await btn(page, 'Rohwert übernehmen · 0').click()
  await expect(field(page, 'Rohwert')).toHaveValue('0')
  await field(page, 'Kommentar').fill('Leerlauf')
  await btn(page, 'Änderung speichern').click()
  await expect(page.locator('.detail .value')).toContainText('Off & idle')
  await load(page, xml)
  await search.fill('Mode')
  await expect(page.locator('.detail .value')).toContainText('Drive')
  await btn(page, 'Export').click()
  expect(await download(page, 'CDFX · Profil 1')).toEqual(xml)
})
test('E4 · released selection, original coverage and offline patch preview on a phone', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  await load(page, 'bench.a2l')
  await load(page, 'values.hex')
  await navigate(page, 'Prüfung')
  await field(page, 'Kommentar').fill('Synthetic')
  await btn(page, 'Stand freigeben').click()
  await expect(page.getByText('Stand freigegeben')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await btn(page, 'Export').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'EN', exact: true }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await dialog.getByText('HEX / S-record · Patch an existing file').click()
  await dialog.locator('input[type=file]').setInputFiles('examples/e4/bench.s19')
  await field(page, 'Parameter IDs, separated by commas').fill('Torque[0], Torque[1]')
  await expect(btn(page, 'Check changes')).toBeDisabled()
  await dialog.getByRole('checkbox').check()
  await btn(page, 'Check changes').click()
  await expect(dialog.getByRole('status')).toContainText('4 bytes changed')
  await expect(dialog.getByRole('status')).toContainText(
    createHash('sha256')
      .update(await readFile('examples/e4/bench.s19'))
      .digest('hex'),
  )
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  const copy = await download(page, 'Save verified copy')
  expect(copy.toString()).toBe(
    'S006000041424333\nS20700FFFDAB000A47\nS20501000000F9\nS20601000114CD16\nS5030003F9\nS804010002F8\n',
  )
})

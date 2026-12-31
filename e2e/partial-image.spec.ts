import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import axe from 'axe-core'
import type { ImageReport } from '../src/partial-image'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const example = 'examples/partial-image/orion.'
const pin = 'a710e633378794bb79b4f590b6cb298348dfc364250038afe69b24368920be77'

async function open(page: Page) {
  await button(page, 'Import').click()
  const entry = button(page, 'Vollabbild prüfen')
  await expect(entry).toBeVisible()
  await entry.press('Enter')
  const d = page.getByRole('dialog', { name: 'Vollabbild prüfen' })
  await expect(d).toBeVisible()
  return d
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return JSON.parse(await readFile(await (await event).path(), 'utf8')) as ImageReport
}

test('A2L.07 · inspect both formats offline, switch language and return to the same draft', async ({
  page,
  context,
}) => {
  await page.goto('./?view=editor&lang=de')
  await expect(field(page, 'Rohwert')).toHaveValue('800')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await field(page, 'Rohwert').fill('832')
  await field(page, 'Kommentar').fill('unveränderter Entwurf')
  const d = await open(page)
  await button(page, 'Beispiel HEX').click()
  await expect(d.getByRole('status')).toContainText('ORION-W2')
  await expect(d.getByRole('status')).toContainText('14 Zellen')
  await expect(d.getByRole('region', { name: 'Cal' })).toContainText('24 B')
  await expect(d.getByRole('region', { name: 'Boot' })).toContainText('48 B')
  await expect(button(page, 'Import übernehmen')).toHaveCount(0)
  const de = await download(page, 'Bericht als JSON speichern')
  expect(de).toMatchObject({ profile: 'A2L.07/1', format: 'hex', mapSha256: pin })
  expect(de.cells).toHaveLength(14)
  await button(page, 'Nächste Zellen').click()
  await expect(d.getByText('HeatLevel', { exact: true })).toBeVisible()
  await field(page, 'Zelle suchen').fill('Torque[4]')
  await expect(d.getByText('0x00010008', { exact: true })).toBeVisible()
  await d.getByRole('button', { name: 'EN', exact: true }).click()
  const en = page.getByRole('dialog', { name: 'Inspect full image' })
  await expect(field(page, 'Find cell')).toHaveValue('Torque[4]')
  await expect(en.getByText('300 Nm', { exact: true })).toBeVisible()
  expect(await download(page, 'Save report as JSON')).toEqual(de)
  await button(page, 'S19 example').click()
  await expect(en.getByRole('status')).toContainText('S19')
  expect(await download(page, 'Save report as JSON')).toEqual({ ...de, format: 's19' })
  await button(page, 'Back to import').click()
  await button(page, 'Close').click()
  await expect(field(page, 'Raw value')).toHaveValue('832')
  await expect(page.getByRole('textbox', { name: 'Comment', exact: true })).toHaveValue(
    'unveränderter Entwurf',
  )
})
test('A2L.07 · independent inputs and errors remove every previous finding', async ({ page }) => {
  await page.goto('./?view=editor&lang=de')
  const d = await open(page)
  await d.getByText('Eigene Dateien prüfen').click()
  const picker = d.locator('input[type=file]')
  const files = [example + 'map.json', example + 'a2l']
  await picker.setInputFiles([...files, example + 's19'])
  const submit = button(page, 'Dateisatz prüfen')
  await expect(submit).toBeDisabled()
  await field(page, 'Zielkennung').fill('ORION-W2')
  await field(page, 'Basisadresse').fill('0xFF00')
  await field(page, 'SHA-256 der Segmentkarte').fill(pin)
  await submit.click()
  await expect(d.getByRole('status')).toContainText('14 Zellen')
  await field(page, 'Basisadresse').fill('0xFF01')
  await expect(button(page, 'Bericht als JSON speichern')).toHaveCount(0)
  await submit.click()
  await expect(d.getByRole('alert')).toContainText('IMAGE_BASE')
  await field(page, 'Basisadresse').fill('65280')
  await field(page, 'Zielkennung').fill('ORION-W1')
  await submit.click()
  await expect(d.getByRole('alert')).toContainText('IMAGE_TARGET')
  await field(page, 'Zielkennung').fill('ORION-W2')
  const damaged = (await readFile(example + 'hex', 'utf8')).replace(
    ':09000000000A0014001E00280192',
    ':08000000000A0014001E002894',
  )
  await picker.setInputFiles([...files, example + 'hex'])
  await submit.click()
  await expect(d.getByRole('status')).toContainText('14 Zellen')
  await picker.setInputFiles(
    await Promise.all(
      files.map(async (name) => ({
        name: name.split('/').pop()!,
        mimeType: 'text/plain',
        buffer: await readFile(name),
      })),
    ).then((list) => [
      ...list,
      { name: 'damaged.hex', mimeType: 'text/plain', buffer: Buffer.from(damaged) },
    ]),
  )
  await expect(d.getByText('IdleSpeed', { exact: true })).toHaveCount(0)
  await submit.click()
  await expect(d.getByRole('alert')).toContainText('IMAGE_MISSING: Torque[4] @ 0x00010008')
  await expect(button(page, 'Bericht als JSON speichern')).toHaveCount(0)
  await d.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('missing parameter byte')
  await expect(field(page, 'Target identifier')).toHaveValue('ORION-W2')
})
test('A2L.07 · named ranges and accessible results at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('./?view=editor&lang=de')
  const d = await open(page)
  await button(page, 'Beispiel S19').click()
  const segment = d.getByRole('region', { name: 'Cal' })
  await segment.getByText('Adressbereiche').press('Enter')
  await expect(segment).toContainText('0x0000FFF8 – 0x0001000B')
  await expect(d.getByText('Beispiel S19', { exact: true })).toBeVisible()
  await expect(d.getByRole('status')).toContainText('Nur lesbar')
  expect(await d.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await page.evaluate(axe.source)
  const issues = await page.evaluate(async () => {
    const result = await (window as Window & { axe?: typeof axe }).axe!.run('dialog', {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(issues).toEqual([])
})

import { test, expect, type Page } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import axe from 'axe-core'

const route = './?contract=e7&imageReadback=1&lang='
const folder = 'examples/e7/image-readback/'
const file = 'examples/partial-image/orion.'
const set = (kind = '') => [
  folder + 'plan.json',
  file + 'a2l',
  file + 'bin.map.json',
  file + 'bin',
  folder + kind + 'receipt.json',
  folder + kind + 'capture.json',
]
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  const item = await event
  const path = await item.path()
  return { path, data: await readFile(path), name: item.suggestedFilename() }
}
async function accessible(page: Page) {
  await page.evaluate(axe.source)
  const check = await page.evaluate(async () => {
    const results = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      issues: results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    }
  })
  expect(check).toEqual({ overflow: 0, issues: [] })
}

// Each set has seven originals plus a finding. Keep the two downloads
// independent so that a single tab never requests 16 files in one burst.
for (const [label, prefix, matched, status] of [
  ['Referenzlauf', '', 14, 0],
  ['Falscher Betriebspunkt', 'shift.', 13, 2],
] as const) {
  test(`E7.1b · ${label} · public originals, CLI and read-only findings agree`, async ({
    page,
  }, info) => {
    await page.goto(route + 'de')
    await expect(page).toHaveTitle('SolveEtCalibra · Vollabbild abgleichen')
    await button(page, label).click()
    await expect(page.getByRole('status')).toContainText(matched + ' / 14')
    await expect(page.getByText('Feldabnahme offen', { exact: true })).toBeVisible()
    await expect(page.getByRole('table')).toContainText('1500 rpm · 30 °C')
    if (prefix) await expect(page.getByRole('table')).toContainText('2000 rpm · 30 °C')
    await page.locator('summary').click()
    const paths = []
    for (const source of [folder + 'plan.sha256', ...set(prefix)]) {
      const name = source
        .split('/')
        .pop()!
        .replace(/^shift\./, '')
      const saved = await download(page, name)
      expect(saved.name).toBe(name)
      expect(saved.data.equals(await readFile(source))).toBe(true)
      const path = info.outputPath(prefix + name)
      await writeFile(path, saved.data)
      paths.push(path)
    }
    const cli = spawnSync(process.execPath, ['scripts/check-image-readback.mjs', ...paths], {
      encoding: 'utf8',
    })
    expect(cli.status, cli.stderr).toBe(status)
    const report = await download(page, 'Befund als JSON speichern')
    expect(report.name).toBe('SolveEtCalibra-E7.1b.json')
    expect(JSON.parse(report.data.toString())).toEqual(JSON.parse(cli.stdout))
    expect(report.data.toString()).not.toMatch(/Torque|IR-42|ORION|300|1500|2000|0x00|[a-f0-9]{64}/)
    await accessible(page)
  })
}

test('E7.1b · all five counterexamples stop and switching languages preserves the current focus case', async ({
  page,
}) => {
  await page.goto(route + 'de')
  const status = page.getByRole('status')
  for (const [name, code, count] of [
    ['Adresse verschoben', 'DIFFERENCE · address', '13 / 14'],
    ['Falscher Betriebspunkt', 'DIFFERENCE · axes', '13 / 14'],
    ['Zelle fehlt', 'DIFFERENCE · missing', '13 / 14'],
    ['Anderer Softwarestand', 'BINDING · revision', 'Keine Zelle bestätigt'],
    ['Bericht zurückgegeben', 'ECHO · capture', 'Keine Zelle bestätigt'],
  ] as const) {
    await button(page, name).press('Enter')
    await expect(status).toContainText(code)
    await expect(status).toContainText(count)
  }
  const before = await download(page, 'Befund als JSON speichern')
  await button(page, 'EN').click()
  await expect(page).toHaveTitle('SolveEtCalibra · Compare full image')
  await expect(button(page, 'Returned report')).toHaveAttribute('aria-current', 'true')
  await expect(status).toContainText('Comparison stopped')
  expect((await download(page, 'Save findings as JSON')).data.equals(before.data)).toBe(true)
  await button(page, 'Reference run').click()
  await expect(status).toContainText('14 / 14')
  await expect(status).not.toContainText('ECHO')
})

test('E7.1b · offline local comparison at 320 px is private, bilingual and clears stale results', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.goto(route + 'en#project=missing')
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  const status = page.getByRole('status')
  await expect(status).toContainText('14 / 14')
  await accessible(page)
  const outbound: string[] = []
  page.on('request', (req) => {
    if (
      req.method() !== 'GET' ||
      (!req.url().startsWith('blob:') && !req.url().includes('/assets/'))
    )
      outbound.push(req.url())
  })
  await page.getByRole('combobox', { name: 'Select test case' }).selectOption('local')
  await expect(status).toContainText('Select the separate digest')
  await expect(button(page, 'Save findings as JSON')).toHaveCount(0)
  await page.getByLabel(/Separately stored/).setInputFiles(folder + 'plan.sha256')
  await page.getByLabel(/Select six files/).setInputFiles(set('shift.').reverse())
  await expect(status).toContainText('13 / 14')
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('Torque[4]')
  await expect(page.locator('summary')).toHaveCount(0)
  const before = await download(page, 'Save findings as JSON')
  await button(page, 'DE').click()
  await expect(status).toContainText('DIFFERENCE · axes')
  await expect(page.locator('body')).toContainText('Betriebspunkt und Achsen')
  expect((await download(page, 'Befund als JSON speichern')).data.equals(before.data)).toBe(true)
  await accessible(page)
  const picker = page.getByLabel(/Sechs Dateien auswählen/)
  await picker.setInputFiles(set())
  await expect(status).toContainText('14 / 14')
  await picker.setInputFiles([...set().slice(0, 5), folder + 'shift.receipt.json'])
  await expect(page.getByRole('alert')).toContainText('unvollständig')
  await expect(button(page, 'Befund als JSON speichern')).toHaveCount(0)
  await picker.setInputFiles(set())
  await page.getByLabel(/Getrennt gesicherte/).setInputFiles({
    name: 'wrong.sha256',
    mimeType: 'text/plain',
    buffer: Buffer.from('0'.repeat(64)),
  })
  await expect(status).toContainText('PIN')
  await expect(status).not.toContainText('14 / 14')
  expect(outbound).toEqual([])
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})

test('E7.1b · open the isolated comparison from an image report without transferring the active draft', async ({
  page,
}) => {
  await page.goto('./?view=editor&lang=de')
  await page.getByLabel('Rohwert', { exact: true }).fill('832')
  await button(page, 'Import').click()
  await button(page, 'Vollabbild prüfen').click()
  await button(page, 'Beispiel BIN').click()
  const link = page.getByRole('link', { name: /Vollabbild abgleichen/ })
  await expect(link).toHaveAttribute('href', route + 'de')
  await link.click()
  const other = page
  expect(page.context().pages()).toHaveLength(1)
  await expect(other.getByRole('status')).toContainText('14 / 14')
  await button(other, 'Eigene Dateien prüfen').click()
  await expect(other.getByRole('status')).toContainText('Bitte die Prüfsumme')
  await other.getByRole('link', { name: 'Zurück zur Werkstatt' }).click()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('14 Zellen')
  await button(page, 'Schließen').click()
  await expect(page.getByLabel('Rohwert', { exact: true })).toHaveValue('832')
})

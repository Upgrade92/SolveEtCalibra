import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import axe from 'axe-core'

const route = './?contract=e7&review=1&lang='
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, name: string) {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, name).click()])
  const path = await file.path()
  return { path, text: await readFile(path, 'utf8') }
}
async function accessible(page: Page) {
  const result = await page.evaluate(async () => {
    const r = await (window as Window & { axe?: typeof axe }).axe!.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      issues: r.violations.map((v) => [v.id, v.nodes[0]?.target]),
      overflow: document.documentElement.scrollWidth - innerWidth,
    }
  })
  expect(result).toEqual({ issues: [], overflow: 0 })
}
test('E7.2c · compare both plans and the opposite revocation sets in two languages', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await expect(page).toHaveTitle('SolveEtCalibra · Unabhängige Gegenprüfung')
  await expect(page.getByRole('status')).toContainText('22 Zellen')
  await expect(page.getByText('Feldabnahme offen', { exact: true })).toBeVisible()
  const view = page.locator('.ir-plans')
  await expect(view).toContainText(/0x10008.*260 → 280.*1500 rpm.*30 °C.*280 → 300/)
  const impacts = page.locator('.ir-impacts')
  await expect(impacts).toContainText(/RV-17.*V-17A · V-17B.*V-16.*RV-16.*V-16.*V-17A · V-17B/)
  await page.evaluate(axe.source)
  await accessible(page)
  const text = (await download(page, 'Befund als Text')).text
  expect(text).toContain('Zelle | Adresse | Rohwert vorher → nachher')
  expect(text).toContain('Torque[4] | 0x10008 | 280 → 300 | 300 Nm')
  expect(text).toContain('RV-16 · BENCH-01')
  expect(text).not.toContain('SYNTHETIC BUILD')
  const data = await download(page, 'Prüfbericht speichern')
  expect(JSON.parse(data.text)).toMatchObject({ ok: true, cells: 22, fieldAcceptance: 'open' })
  await page.getByLabel('Zelle auswählen').selectOption({ label: 'Torque.X[1]' })
  await button(page, 'EN').click()
  await expect(page).toHaveTitle('SolveEtCalibra · Independent review')
  await expect(view).toContainText(/0xFFFA.*150 → 150.*1500 rpm/)
  expect((await download(page, 'Save report')).text).toBe(data.text)
  await accessible(page)
})
test('E7.2c · wrong address, operating point, impact or identity blocks the result', async ({
  page,
}) => {
  await page.goto(route + 'de')
  await button(page, 'Adresse verschoben').press('Enter')
  await expect(page.getByRole('status')).toContainText('MISMATCH')
  await expect(page.locator('.ir-differences')).toContainText(
    /Torque\[4\].*0x10008.*0x10008.*0x1000A/,
  )
  await page.evaluate(axe.source)
  await accessible(page)
  const data = JSON.parse((await download(page, 'Prüfbericht speichern')).text)
  expect(data.differences[0]).toMatchObject({ independent: 65546, expected: 65544, primary: 65544 })
  expect(data.findings).toBeUndefined()
  const text = (await download(page, 'Befund als Text')).text
  expect(text).toContain('Zweitleser · 0x1000A')
  expect(text).not.toContain('REL-17B')
  await button(page, 'Betriebspunkt vertauscht').click()
  await expect(page.locator('.ir-differences')).toContainText(/1500 rpm.*30 °C.*30 °C.*1500 rpm/)
  await button(page, 'Fahrzeug fehlt').click()
  await expect(page.locator('.ir-differences')).toContainText(/RV-17.*V-17B/)
  await button(page, 'EN').click()
  await button(page, 'Same reviewer').click()
  await expect(page.getByRole('status')).toContainText('INDEPENDENCE')
  await expect(page.locator('.ir-impacts, .ir-plans, .ir-differences')).toHaveCount(0)
  await accessible(page)
})
test('E7.2c · separate pins, offline inputs and CLI match at 320px with stale results removed', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.goto('./?contract=e7&package=1&lang=en')
  const { path } = await download(page, 'Save package')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Independent review', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('22 cells')
  await page.evaluate(axe.source)
  await accessible(page)
  const picker = page.getByRole('combobox').first()
  await picker.selectOption({ label: 'Shifted address' })
  await expect(page.getByRole('status')).toContainText('MISMATCH')
  await accessible(page)
  await picker.selectOption({ label: 'Check local files' })
  const d = 'examples/e7/review/boreal/',
    p = 'examples/e7/packages/boreal/'
  const paths = [
    d + 'reference.sha256',
    d + 'reference.json',
    p + 'agreement.json',
    path,
    p + 'revocation.json',
    d + 'previous.revocation.json',
    d + 'reading.sha256',
    d + 'reading.json',
  ]
  const fields = page.locator('input[type=file]')
  await expect(fields).toHaveCount(paths.length)
  for (const [i, file] of paths.entries()) await fields.nth(i).setInputFiles(file)
  await expect(page.getByRole('status')).toContainText('22 cells')
  await accessible(page)
  const cli = spawnSync(process.execPath, ['scripts/check-independent-review.mjs', ...paths], {
    encoding: 'utf8',
  })
  expect(cli.status, cli.stderr).toBe(0)
  await button(page, 'DE').click()
  expect(JSON.parse((await download(page, 'Prüfbericht speichern')).text)).toEqual(
    JSON.parse(cli.stdout),
  )
  await fields.nth(6).setInputFiles(paths[0]!)
  await expect(page.getByRole('status')).toContainText('PIN')
  await expect(page.locator('.ir-plans')).toHaveCount(0)
  await fields.nth(6).setInputFiles([])
  await expect(button(page, 'Prüfbericht speichern')).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('7 / 8')
  await accessible(page)
})
